package com.reusehub.reusehub.service;

import com.reusehub.reusehub.dto.Dtos.MessageDto;
import com.reusehub.reusehub.dto.Dtos.RequestDto;
import com.reusehub.reusehub.exception.ApiException;
import com.reusehub.reusehub.model.ChatMessage;
import com.reusehub.reusehub.model.Item;
import com.reusehub.reusehub.model.ItemRequest;
import com.reusehub.reusehub.model.User;
import com.reusehub.reusehub.repository.ChatMessageRepository;
import com.reusehub.reusehub.repository.ItemRepository;
import com.reusehub.reusehub.repository.ItemRequestRepository;
import com.reusehub.reusehub.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@Transactional
public class RequestService {

    private final ItemRequestRepository requestRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final ChatMessageRepository chatRepository;
    private final NotificationService notifications;

    public RequestService(ItemRequestRepository requestRepository, ItemRepository itemRepository,
                          UserRepository userRepository, ChatMessageRepository chatRepository,
                          NotificationService notifications) {
        this.requestRepository = requestRepository;
        this.itemRepository = itemRepository;
        this.userRepository = userRepository;
        this.chatRepository = chatRepository;
        this.notifications = notifications;
    }

    // ------------------------------------------------------------------ requests

    public RequestDto create(Long userId, Long itemId, String message) {
        Item item = itemRepository.findWithUserById(itemId)
                .orElseThrow(() -> ApiException.notFound("Item not found"));
        User requester = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account not found"));

        if (item.getUser().getId().equals(userId)) {
            throw ApiException.badRequest("You cannot request your own item");
        }
        if (!Item.AVAILABLE.equalsIgnoreCase(item.getStatus())) {
            throw ApiException.badRequest("This item is no longer available");
        }
        if (requestRepository.existsByItem_IdAndRequester_Id(itemId, userId)) {
            throw ApiException.conflict("You have already requested this item");
        }

        ItemRequest request = new ItemRequest();
        request.setItem(item);
        request.setRequester(requester);
        request.setStatus(ItemRequest.PENDING);
        request.setMessage(message == null || message.isBlank() ? null : message.trim());
        request.setCreatedAt(Instant.now());
        request.setUpdatedAt(request.getCreatedAt());
        request = requestRepository.save(request);

        notifications.notify(item.getUser().getId(), "REQUEST_RECEIVED",
                requester.getName() + " requested \"" + item.getName() + "\"", "/requests?tab=received&open=" + request.getId());
        return toDto(request, userId);
    }

    @Transactional(readOnly = true)
    public List<RequestDto> sent(Long userId) {
        return requestRepository.findByRequester_IdOrderByIdDesc(userId).stream().map(r -> toDto(r, userId)).toList();
    }

    @Transactional(readOnly = true)
    public List<RequestDto> received(Long userId) {
        return requestRepository.findReceivedByOwner(userId).stream().map(r -> toDto(r, userId)).toList();
    }

    public RequestDto updateStatus(Long userId, Long requestId, String status) {
        ItemRequest request = load(requestId);
        Item item = request.getItem();
        String next = status == null ? "" : status.trim().toUpperCase();
        boolean isOwner = item.getUser().getId().equals(userId);
        boolean isRequester = request.getRequester().getId().equals(userId);
        if (!isOwner && !isRequester) {
            throw ApiException.forbidden("You are not part of this request");
        }

        switch (next) {
            case ItemRequest.ACCEPTED, ItemRequest.REJECTED -> {
                if (!isOwner) {
                    throw ApiException.forbidden("Only the item owner can accept or reject");
                }
                if (!ItemRequest.PENDING.equals(request.getStatus())) {
                    throw ApiException.badRequest("This request was already answered");
                }
                request.setStatus(next);
                if (ItemRequest.ACCEPTED.equals(next)) {
                    if (Item.AVAILABLE.equalsIgnoreCase(item.getStatus())) {
                        item.setStatus(Item.RESERVED);
                        itemRepository.save(item);
                    }
                    notifications.notify(request.getRequester().getId(), "REQUEST_ACCEPTED",
                            "Good news! Your request for \"" + item.getName() + "\" was accepted",
                            "/requests?tab=sent&open=" + request.getId());
                } else {
                    notifications.notify(request.getRequester().getId(), "REQUEST_REJECTED",
                            "Your request for \"" + item.getName() + "\" was declined",
                            "/requests?tab=sent&open=" + request.getId());
                }
            }
            case ItemRequest.CANCELLED -> {
                if (!isRequester) {
                    throw ApiException.forbidden("Only the requester can cancel");
                }
                if (!ItemRequest.PENDING.equals(request.getStatus()) && !ItemRequest.ACCEPTED.equals(request.getStatus())) {
                    throw ApiException.badRequest("This request can no longer be cancelled");
                }
                boolean wasAccepted = ItemRequest.ACCEPTED.equals(request.getStatus());
                request.setStatus(ItemRequest.CANCELLED);
                // free the item again if nobody else has been accepted
                if (wasAccepted && Item.RESERVED.equalsIgnoreCase(item.getStatus())
                        && !requestRepository.existsByItem_IdAndStatusAndIdNot(item.getId(), ItemRequest.ACCEPTED, request.getId())) {
                    item.setStatus(Item.AVAILABLE);
                    itemRepository.save(item);
                }
                notifications.notify(item.getUser().getId(), "REQUEST_CANCELLED",
                        request.getRequester().getName() + " cancelled the request for \"" + item.getName() + "\"",
                        "/requests?tab=received&open=" + request.getId());
            }
            default -> throw ApiException.badRequest("Status must be ACCEPTED, REJECTED or CANCELLED");
        }

        request.setUpdatedAt(Instant.now());
        return toDto(requestRepository.save(request), userId);
    }

    // ------------------------------------------------------------------ chat

    @Transactional(readOnly = true)
    public List<MessageDto> messages(Long userId, Long requestId, Long afterId) {
        ItemRequest request = load(requestId);
        assertParticipant(request, userId);
        return chatRepository
                .findTop200ByRequestIdAndIdGreaterThanOrderByIdAsc(requestId, afterId == null ? 0L : afterId)
                .stream()
                .map(m -> new MessageDto(m.getId(), m.getSenderId(), m.getBody(), m.getCreatedAt()))
                .toList();
    }

    public MessageDto send(Long userId, Long requestId, String body) {
        ItemRequest request = load(requestId);
        assertParticipant(request, userId);
        if (ItemRequest.REJECTED.equals(request.getStatus()) || ItemRequest.CANCELLED.equals(request.getStatus())) {
            throw ApiException.badRequest("This conversation is closed");
        }

        ChatMessage m = new ChatMessage();
        m.setRequestId(requestId);
        m.setSenderId(userId);
        m.setBody(body.trim());
        m.setCreatedAt(Instant.now());
        m = chatRepository.save(m);

        boolean senderIsOwner = request.getItem().getUser().getId().equals(userId);
        User other = senderIsOwner ? request.getRequester() : request.getItem().getUser();
        String senderName = senderIsOwner ? request.getItem().getUser().getName() : request.getRequester().getName();
        String tab = senderIsOwner ? "sent" : "received";
        notifications.notifyOnce(other.getId(), "NEW_MESSAGE",
                "New message from " + senderName + " about \"" + request.getItem().getName() + "\"",
                "/requests?tab=" + tab + "&open=" + requestId);

        return new MessageDto(m.getId(), m.getSenderId(), m.getBody(), m.getCreatedAt());
    }

    // ------------------------------------------------------------------ helpers

    private ItemRequest load(Long id) {
        return requestRepository.findWithDetailsById(id).orElseThrow(() -> ApiException.notFound("Request not found"));
    }

    private void assertParticipant(ItemRequest r, Long userId) {
        if (!r.getItem().getUser().getId().equals(userId) && !r.getRequester().getId().equals(userId)) {
            throw ApiException.forbidden("You are not part of this conversation");
        }
    }

    private RequestDto toDto(ItemRequest r, Long viewerId) {
        Item item = r.getItem();
        User owner = item.getUser();
        User requester = r.getRequester();
        boolean viewerIsOwner = owner.getId().equals(viewerId);
        // contact details are shared only once the owner has accepted
        String contact = ItemRequest.ACCEPTED.equals(r.getStatus())
                ? (viewerIsOwner ? requester.getEmail() : owner.getEmail())
                : null;
        return new RequestDto(
                r.getId(), r.getStatus(), r.getMessage(), r.getCreatedAt(),
                item.getId(), item.getName(), item.getStatus(), item.getType(), item.isHasImage(),
                ItemMapper.imageUrl(item, true),
                owner.getId(), owner.getName(),
                requester.getId(), requester.getName(), requester.getCollege(),
                contact);
    }
}
