package com.reusehub.reusehub.service;

import com.reusehub.reusehub.dto.Dtos.ItemDto;
import com.reusehub.reusehub.exception.ApiException;
import com.reusehub.reusehub.model.Favorite;
import com.reusehub.reusehub.model.Item;
import com.reusehub.reusehub.repository.FavoriteRepository;
import com.reusehub.reusehub.repository.ItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final ItemRepository itemRepository;

    public FavoriteService(FavoriteRepository favoriteRepository, ItemRepository itemRepository) {
        this.favoriteRepository = favoriteRepository;
        this.itemRepository = itemRepository;
    }

    @Transactional(readOnly = true)
    public List<Long> ids(Long userId) {
        return favoriteRepository.findByUserIdOrderByIdDesc(userId).stream().map(Favorite::getItemId).toList();
    }

    /** Saved items, newest save first. Items that are no longer available are skipped. */
    @Transactional(readOnly = true)
    public List<ItemDto> list(Long userId) {
        List<Long> ids = ids(userId);
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<Long, Item> byId = new LinkedHashMap<>();
        for (Item item : itemRepository.findAllWithUserByIdIn(ids)) {
            byId.put(item.getId(), item);
        }
        return ids.stream()
                .map(byId::get)
                .filter(i -> i != null && Item.AVAILABLE.equalsIgnoreCase(i.getStatus()))
                .map(ItemMapper::toDto)
                .toList();
    }

    public void add(Long userId, Long itemId) {
        if (!itemRepository.existsById(itemId)) {
            throw ApiException.notFound("Item not found");
        }
        if (!favoriteRepository.existsByUserIdAndItemId(userId, itemId)) {
            Favorite f = new Favorite();
            f.setUserId(userId);
            f.setItemId(itemId);
            f.setCreatedAt(Instant.now());
            favoriteRepository.save(f);
        }
    }

    public void remove(Long userId, Long itemId) {
        favoriteRepository.remove(userId, itemId);
    }
}
