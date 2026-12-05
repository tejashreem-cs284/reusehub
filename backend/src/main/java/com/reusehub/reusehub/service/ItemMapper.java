package com.reusehub.reusehub.service;

import com.reusehub.reusehub.dto.Dtos.ItemDto;
import com.reusehub.reusehub.model.Item;
import com.reusehub.reusehub.model.User;

/** Converts Item entities to the JSON shape sent to the browser. */
public final class ItemMapper {

    private ItemMapper() {
    }

    public static String imageUrl(Item item, boolean thumb) {
        if (!item.isHasImage()) {
            return null;
        }
        long version = item.getImageVersion() == null ? 0L : item.getImageVersion();
        return "/api/items/" + item.getId() + "/image?v=" + version + (thumb ? "&thumb=true" : "");
    }

    /** Public version: exact coordinates are never sent to other people. */
    public static ItemDto toDto(Item item, Double distanceKm) {
        return build(item, distanceKm, false);
    }

    /** Owner version: includes the pinned coordinates so the edit form can show them. */
    public static ItemDto toOwnerDto(Item item) {
        return build(item, null, true);
    }

    private static ItemDto build(Item item, Double distanceKm, boolean includeCoordinates) {
        User owner = item.getUser();
        return new ItemDto(
                item.getId(), item.getName(), item.getDescription(), item.getCategory(),
                item.getItemCondition(), item.getType(), item.getStatus(), item.getLocation(), item.getPrice(),
                includeCoordinates ? item.getLatitude() : null,
                includeCoordinates ? item.getLongitude() : null,
                item.isHasImage(), imageUrl(item, false), imageUrl(item, true),
                owner == null ? null : owner.getId(),
                owner == null ? "Unknown" : owner.getName(),
                owner == null ? null : owner.getCollege(),
                item.getCreatedAt(), distanceKm);
    }

    public static ItemDto toDto(Item item) {
        return toDto(item, null);
    }
}
