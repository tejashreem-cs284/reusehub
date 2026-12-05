package com.reusehub.reusehub.service;

import com.reusehub.reusehub.dto.Dtos.ItemDto;
import com.reusehub.reusehub.dto.Dtos.ItemInput;
import com.reusehub.reusehub.dto.Dtos.PageDto;
import com.reusehub.reusehub.exception.ApiException;
import com.reusehub.reusehub.model.Item;
import com.reusehub.reusehub.model.ItemImage;
import com.reusehub.reusehub.model.ItemRequest;
import com.reusehub.reusehub.model.User;
import com.reusehub.reusehub.repository.*;
import com.reusehub.reusehub.util.Catalog;
import com.reusehub.reusehub.util.Geo;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.*;

@Service
@Transactional
public class ItemService {

    private static final int MAX_NEARBY_CANDIDATES = 300;

    private final ItemRepository itemRepository;
    private final ItemImageRepository imageRepository;
    private final UserRepository userRepository;
    private final ItemRequestRepository requestRepository;
    private final ChatMessageRepository chatRepository;
    private final FavoriteRepository favoriteRepository;
    private final ImageService imageService;
    private final NotificationService notifications;

    public ItemService(ItemRepository itemRepository, ItemImageRepository imageRepository,
                       UserRepository userRepository, ItemRequestRepository requestRepository,
                       ChatMessageRepository chatRepository, FavoriteRepository favoriteRepository,
                       ImageService imageService, NotificationService notifications) {
        this.itemRepository = itemRepository;
        this.imageRepository = imageRepository;
        this.userRepository = userRepository;
        this.requestRepository = requestRepository;
        this.chatRepository = chatRepository;
        this.favoriteRepository = favoriteRepository;
        this.imageService = imageService;
        this.notifications = notifications;
    }

    // ------------------------------------------------------------------ browse

    /** Search + filter + sort + paginate, all inside the database. */
    @Transactional(readOnly = true)
    public PageDto<ItemDto> search(String q, String category, String condition, String type, String location,
                                   String sort, Double lat, Double lng, Double radiusKm, int page, int size) {
        page = Math.max(page, 0);
        size = Math.min(Math.max(size, 1), 48);

        boolean nearby = "nearby".equalsIgnoreCase(sort) && lat != null && lng != null;
        double radius = radiusKm == null ? 25.0 : Math.min(Math.max(radiusKm, 1.0), 200.0);

        Specification<Item> spec = buildSpec(q, category, condition, type, location, nearby ? lat : null, nearby ? lng : null, radius);

        if (nearby) {
            // pull a bounded list from the DB, rank by real distance, then slice the requested page
            List<Item> candidates = itemRepository
                    .findAll(spec, PageRequest.of(0, MAX_NEARBY_CANDIDATES, Sort.by(Sort.Direction.DESC, "id")))
                    .getContent();

            List<Map.Entry<Item, Double>> ranked = new ArrayList<>();
            for (Item item : candidates) {
                double d = Geo.distanceKm(lat, lng, item.getLatitude(), item.getLongitude());
                if (d <= radius) {
                    ranked.add(Map.entry(item, d));
                }
            }
            ranked.sort((a, b) -> Double.compare(a.getValue(), b.getValue()));

            int from = Math.min(page * size, ranked.size());
            int to = Math.min(from + size, ranked.size());
            List<ItemDto> slice = ranked.subList(from, to).stream()
                    .map(e -> ItemMapper.toDto(e.getKey(), Math.round(e.getValue() * 10.0) / 10.0))
                    .toList();
            return new PageDto<>(slice, page, size, ranked.size(), to < ranked.size());
        }

        Sort order = switch (sort == null ? "" : sort.toLowerCase()) {
            case "oldest" -> Sort.by(Sort.Direction.ASC, "id");
            case "name" -> Sort.by(Sort.Direction.ASC, "name");
            default -> Sort.by(Sort.Direction.DESC, "id");
        };
        Page<Item> result = itemRepository.findAll(spec, PageRequest.of(page, size, order));
        List<ItemDto> items = result.getContent().stream().map(ItemMapper::toDto).toList();
        return new PageDto<>(items, page, size, result.getTotalElements(), result.hasNext());
    }

    private Specification<Item> buildSpec(String q, String category, String condition, String type, String location,
                                          Double lat, Double lng, double radiusKm) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            p.add(cb.equal(root.get("status"), Item.AVAILABLE));

            if (hasText(q)) {
                String like = "%" + escapeLike(q.trim().toLowerCase()) + "%";
                p.add(cb.or(
                        cb.like(cb.lower(root.get("name")), like),
                        cb.like(cb.lower(root.get("description")), like),
                        cb.like(cb.lower(root.get("category")), like)));
            }
            if (hasText(category) && !"All".equalsIgnoreCase(category)) {
                p.add(cb.equal(root.get("category"), category));
            }
            if (hasText(condition) && !"All".equalsIgnoreCase(condition)) {
                p.add(cb.equal(root.get("itemCondition"), condition));
            }
            if (hasText(type) && !"All".equalsIgnoreCase(type)) {
                p.add(cb.equal(root.get("type"), type.toUpperCase()));
            }
            if (hasText(location)) {
                p.add(cb.like(cb.lower(root.get("location")), "%" + escapeLike(location.trim().toLowerCase()) + "%"));
            }
            if (lat != null && lng != null) {
                double dLat = radiusKm / 111.0;
                double dLng = radiusKm / (111.0 * Math.max(0.1, Math.cos(Math.toRadians(lat))));
                p.add(cb.between(root.get("latitude"), lat - dLat, lat + dLat));
                p.add(cb.between(root.get("longitude"), lng - dLng, lng + dLng));
            }
            return cb.and(p.toArray(new Predicate[0]));
        };
    }

    @Transactional(readOnly = true)
    public ItemDto get(Long id, Long viewerId) {
        Item item = findWithUser(id);
        boolean isOwner = viewerId != null && item.getUser() != null && item.getUser().getId().equals(viewerId);
        return isOwner ? ItemMapper.toOwnerDto(item) : ItemMapper.toDto(item);
    }

    @Transactional(readOnly = true)
    public List<ItemDto> mine(Long userId) {
        return itemRepository.findByUser_IdOrderByIdDesc(userId).stream().map(ItemMapper::toOwnerDto).toList();
    }

    // ------------------------------------------------------------------ create / edit

    public ItemDto create(Long userId, ItemInput in, MultipartFile image) {
        validate(in);
        User owner = userRepository.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account not found"));

        Item item = new Item();
        apply(item, in);
        item.setUser(owner);
        item.setStatus(Item.AVAILABLE);
        item.setCreatedAt(Instant.now());
        item = itemRepository.save(item);

        if (image != null && !image.isEmpty()) {
            storeImage(item, image);
        }
        return ItemMapper.toOwnerDto(item);
    }

    public ItemDto update(Long userId, Long id, ItemInput in, MultipartFile image, boolean removeImage) {
        validate(in);
        Item item = findOwned(userId, id);
        apply(item, in);

        if (image != null && !image.isEmpty()) {
            storeImage(item, image);
        } else if (removeImage && item.isHasImage()) {
            imageRepository.deleteById(item.getId());
            item.setHasImage(false);
            item.setImageVersion(System.currentTimeMillis());
        }
        return ItemMapper.toOwnerDto(itemRepository.save(item));
    }

    public ItemDto updateStatus(Long userId, Long id, String status) {
        String value = status == null ? "" : status.trim().toUpperCase();
        if (!Catalog.ITEM_STATUSES.contains(value)) {
            throw ApiException.badRequest("Status must be one of " + Catalog.ITEM_STATUSES);
        }
        Item item = findOwned(userId, id);
        item.setStatus(value);
        return ItemMapper.toOwnerDto(itemRepository.save(item));
    }

    public void delete(Long userId, Long id) {
        Item item = findOwned(userId, id);

        List<ItemRequest> requests = requestRepository.findByItem_Id(id);
        if (!requests.isEmpty()) {
            List<Long> requestIds = requests.stream().map(ItemRequest::getId).toList();
            chatRepository.deleteByRequestIds(requestIds);
            for (ItemRequest r : requests) {
                if (ItemRequest.PENDING.equals(r.getStatus()) || ItemRequest.ACCEPTED.equals(r.getStatus())) {
                    notifications.notify(r.getRequester().getId(), "ITEM_REMOVED",
                            "\"" + item.getName() + "\" was removed by its owner", "/requests?tab=sent");
                }
            }
            requestRepository.deleteByItemId(id);
        }
        favoriteRepository.removeAllForItem(id);
        imageRepository.deleteById(id);
        itemRepository.delete(item);
    }

    // ------------------------------------------------------------------ images

    @Transactional(readOnly = true)
    public Optional<byte[]> image(Long id, boolean thumb) {
        return imageRepository.findById(id).map(img -> thumb && img.getThumb() != null ? img.getThumb() : img.getData());
    }

    private void storeImage(Item item, MultipartFile file) {
        if (file.getSize() > 8L * 1024 * 1024) {
            throw ApiException.badRequest("Image is too large (max 8 MB)");
        }
        try {
            ImageService.Processed processed = imageService.process(file.getBytes());
            ItemImage row = imageRepository.findById(item.getId()).orElseGet(ItemImage::new);
            row.setItemId(item.getId());
            row.setData(processed.full());
            row.setThumb(processed.thumb());
            imageRepository.save(row);
            item.setHasImage(true);
            item.setImageVersion(System.currentTimeMillis());
            itemRepository.save(item);
        } catch (IOException e) {
            throw ApiException.badRequest("Could not read the uploaded image");
        }
    }

    // ------------------------------------------------------------------ helpers

    private void validate(ItemInput in) {
        if (!Catalog.CATEGORIES.contains(in.category())) {
            throw ApiException.badRequest("Unknown category");
        }
        if (!Catalog.CONDITIONS.contains(in.itemCondition())) {
            throw ApiException.badRequest("Unknown condition");
        }
        if (!Catalog.TYPES.contains(in.type().toUpperCase())) {
            throw ApiException.badRequest("Type must be DONATE, SELL or EXCHANGE");
        }
        if ("SELL".equalsIgnoreCase(in.type()) && in.price() == null) {
            throw ApiException.badRequest("Please enter a price for items you want to sell");
        }
        if ((in.latitude() == null) != (in.longitude() == null)) {
            throw ApiException.badRequest("Latitude and longitude must be given together");
        }
        if (in.latitude() != null && (Math.abs(in.latitude()) > 90 || Math.abs(in.longitude()) > 180)) {
            throw ApiException.badRequest("Invalid coordinates");
        }
    }

    private void apply(Item item, ItemInput in) {
        item.setName(in.name().trim());
        item.setDescription(in.description().trim());
        item.setCategory(in.category());
        item.setItemCondition(in.itemCondition());
        item.setType(in.type().toUpperCase());
        item.setLocation(in.location().trim());
        item.setPrice("SELL".equalsIgnoreCase(in.type()) ? in.price() : null);
        item.setLatitude(in.latitude());
        item.setLongitude(in.longitude());
    }

    private Item findWithUser(Long id) {
        return itemRepository.findWithUserById(id).orElseThrow(() -> ApiException.notFound("Item not found"));
    }

    private Item findOwned(Long userId, Long id) {
        Item item = findWithUser(id);
        if (item.getUser() == null || !item.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("You can only change your own listings");
        }
        return item;
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    /** Removes the LIKE wildcards so users cannot inject % or _ into the search. */
    private static String escapeLike(String s) {
        return s.replaceAll("[%_\\\\]", "");
    }
}
