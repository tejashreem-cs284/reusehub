package com.reusehub.reusehub.service;

import com.reusehub.reusehub.dto.Dtos.NotificationDto;
import com.reusehub.reusehub.dto.Dtos.NotificationsResponse;
import com.reusehub.reusehub.model.Notification;
import com.reusehub.reusehub.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@Transactional
public class NotificationService {

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    public void notify(Long userId, String type, String text, String link) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setType(type);
        n.setText(text.length() > 300 ? text.substring(0, 297) + "..." : text);
        n.setLink(link);
        n.setSeen(false);
        n.setCreatedAt(Instant.now());
        repository.save(n);
    }

    /** Used for chat so a long conversation creates only one unread notification. */
    public void notifyOnce(Long userId, String type, String text, String link) {
        if (!repository.existsByUserIdAndTypeAndLinkAndSeenFalse(userId, type, link)) {
            notify(userId, type, text, link);
        }
    }

    @Transactional(readOnly = true)
    public NotificationsResponse list(Long userId) {
        List<NotificationDto> items = repository.findTop30ByUserIdOrderByIdDesc(userId).stream()
                .map(n -> new NotificationDto(n.getId(), n.getType(), n.getText(), n.getLink(), n.isSeen(), n.getCreatedAt()))
                .toList();
        return new NotificationsResponse(items, repository.countByUserIdAndSeenFalse(userId));
    }

    public void markAllSeen(Long userId) {
        repository.markAllSeen(userId);
    }
}
