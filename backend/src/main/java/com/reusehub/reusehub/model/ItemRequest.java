package com.reusehub.reusehub.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "item_requests",
        uniqueConstraints = @UniqueConstraint(name = "uk_request_item_requester", columnNames = {"item_id", "requester_id"}),
        indexes = {
                @Index(name = "idx_requests_requester", columnList = "requester_id"),
                @Index(name = "idx_requests_item", columnList = "item_id")
        })
@Getter
@Setter
@NoArgsConstructor
public class ItemRequest {

    public static final String PENDING = "PENDING";
    public static final String ACCEPTED = "ACCEPTED";
    public static final String REJECTED = "REJECTED";
    public static final String CANCELLED = "CANCELLED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String status;

    @Column(length = 500)
    private String message;

    private Instant createdAt;
    private Instant updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "item_id")
    private Item item;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requester_id")
    private User requester;
}
