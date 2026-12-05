package com.reusehub.reusehub.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

/** All request/response shapes of the API. Entities are never sent to the browser directly. */
public final class Dtos {

    private Dtos() {
    }

    // ---------- auth / users ----------
    public record RegisterRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Email @Size(max = 190) String email,
            @NotBlank @Size(min = 8, max = 100, message = "must be at least 8 characters") String password,
            @Size(max = 150) String college,
            @Size(max = 150) String location) {
    }

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {
    }

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 150) String college,
            @Size(max = 150) String location) {
    }

    public record UserDto(Long id, String name, String email, String college, String location, Instant createdAt) {
    }

    public record AuthResponse(String token, UserDto user) {
    }

    // ---------- items ----------
    public record ItemInput(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 2000) String description,
            @NotBlank String category,
            @NotBlank String itemCondition,
            @NotBlank String type,
            @NotBlank @Size(max = 150) String location,
            @Min(0) @Max(10000000) Integer price,
            Double latitude,
            Double longitude) {
    }

    public record StatusUpdate(@NotBlank String status) {
    }

    public record ItemDto(
            Long id, String name, String description, String category, String itemCondition,
            String type, String status, String location, Integer price, Double latitude, Double longitude,
            boolean hasImage, String imageUrl, String thumbUrl,
            Long ownerId, String ownerName, String ownerCollege,
            Instant createdAt, Double distanceKm) {
    }

    public record PageDto<T>(List<T> items, int page, int size, long total, boolean hasMore) {
    }

    // ---------- requests & chat ----------
    public record RequestCreate(@NotNull Long itemId, @Size(max = 500) String message) {
    }

    public record RequestDto(
            Long id, String status, String message, Instant createdAt,
            Long itemId, String itemName, String itemStatus, String itemType, boolean itemHasImage, String thumbUrl,
            Long ownerId, String ownerName,
            Long requesterId, String requesterName, String requesterCollege,
            /** the other person's e-mail, only shown after the request is accepted */
            String contactEmail) {
    }

    public record MessageInput(@NotBlank @Size(max = 1000) String body) {
    }

    public record MessageDto(Long id, Long senderId, String body, Instant createdAt) {
    }

    // ---------- misc ----------
    public record NotificationDto(Long id, String type, String text, String link, boolean seen, Instant createdAt) {
    }

    public record NotificationsResponse(List<NotificationDto> items, long unread) {
    }

    public record StatsDto(long members, long listings, long available, long reused) {
    }
}
