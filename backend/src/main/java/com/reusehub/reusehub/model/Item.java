package com.reusehub.reusehub.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "items", indexes = {
        @Index(name = "idx_items_status", columnList = "status"),
        @Index(name = "idx_items_user", columnList = "user_id"),
        @Index(name = "idx_items_category", columnList = "category")
})
@Getter
@Setter
@NoArgsConstructor
public class Item {

    public static final String AVAILABLE = "AVAILABLE";
    public static final String RESERVED = "RESERVED";
    public static final String COMPLETED = "COMPLETED";
    public static final String UNAVAILABLE = "UNAVAILABLE";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String category;
    private String itemCondition;
    private String type;
    private String status;
    private String location;

    /** price in rupees, only used for type SELL */
    private Integer price;

    private Double latitude;
    private Double longitude;

    /** true when a row exists in item_images for this item */
    private boolean hasImage;

    /** changes every time the picture changes (used to bust browser caches) */
    private Long imageVersion;

    private Instant createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;
}
