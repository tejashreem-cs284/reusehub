package com.reusehub.reusehub.controller;

import com.reusehub.reusehub.dto.Dtos.NotificationsResponse;
import com.reusehub.reusehub.service.NotificationService;
import com.reusehub.reusehub.util.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public NotificationsResponse list() {
        return notificationService.list(CurrentUser.id());
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> readAll() {
        notificationService.markAllSeen(CurrentUser.id());
        return ResponseEntity.noContent().build();
    }
}
