package com.reusehub.reusehub.controller;

import com.reusehub.reusehub.dto.Dtos.ItemDto;
import com.reusehub.reusehub.service.FavoriteService;
import com.reusehub.reusehub.util.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    public List<ItemDto> list() {
        return favoriteService.list(CurrentUser.id());
    }

    @GetMapping("/ids")
    public List<Long> ids() {
        return favoriteService.ids(CurrentUser.id());
    }

    @PostMapping("/{itemId}")
    public ResponseEntity<Void> add(@PathVariable Long itemId) {
        favoriteService.add(CurrentUser.id(), itemId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{itemId}")
    public ResponseEntity<Void> remove(@PathVariable Long itemId) {
        favoriteService.remove(CurrentUser.id(), itemId);
        return ResponseEntity.noContent().build();
    }
}
