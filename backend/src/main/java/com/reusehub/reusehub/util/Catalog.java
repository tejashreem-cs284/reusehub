package com.reusehub.reusehub.util;

import java.util.List;

/** Allowed values for the drop-downs. Keep in sync with frontend/src/lib/constants.js */
public final class Catalog {

    private Catalog() {
    }

    public static final List<String> CATEGORIES = List.of(
            "Books", "Furniture", "Electronics", "Accessories", "Clothing",
            "Kitchen", "Sports", "Stationery", "Toys", "Other");

    public static final List<String> CONDITIONS = List.of("New", "Like New", "Good", "Fair");

    public static final List<String> TYPES = List.of("DONATE", "SELL", "EXCHANGE");

    public static final List<String> ITEM_STATUSES = List.of("AVAILABLE", "RESERVED", "COMPLETED", "UNAVAILABLE");
}
