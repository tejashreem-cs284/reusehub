package com.reusehub.reusehub.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Pictures live in their own table so that normal item queries never load image bytes.
 * The primary key is the item id (one picture per item).
 */
@Entity
@Table(name = "item_images")
@Getter
@Setter
@NoArgsConstructor
public class ItemImage {

    @Id
    private Long itemId;

    @Column(columnDefinition = "MEDIUMBLOB")
    private byte[] data;

    @Column(columnDefinition = "MEDIUMBLOB")
    private byte[] thumb;
}
