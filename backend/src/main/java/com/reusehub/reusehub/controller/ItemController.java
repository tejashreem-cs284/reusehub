package com.reusehub.reusehub.controller;

import com.reusehub.reusehub.dto.Dtos.ItemDto;
import com.reusehub.reusehub.dto.Dtos.ItemInput;
import com.reusehub.reusehub.dto.Dtos.PageDto;
import com.reusehub.reusehub.dto.Dtos.StatusUpdate;
import com.reusehub.reusehub.service.ItemService;
import com.reusehub.reusehub.util.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    private final ItemService itemService;

    public ItemController(ItemService itemService) {
        this.itemService = itemService;
    }

    /** GET /api/items?q=desk&category=Furniture&sort=newest&page=0&size=12 */
    @GetMapping
    public PageDto<ItemDto> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String condition,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String location,
            @RequestParam(required = false, defaultValue = "newest") String sort,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double radius,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return itemService.search(q, category, condition, type, location, sort, lat, lng, radius, page, size);
    }

    @GetMapping("/mine")
    public List<ItemDto> mine() {
        return itemService.mine(CurrentUser.id());
    }

    @GetMapping("/{id}")
    public ItemDto get(@PathVariable Long id) {
        return itemService.get(id, CurrentUser.idOrNull());
    }

    /** multipart/form-data: part "data" = JSON, part "image" = optional picture */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ItemDto create(@Valid @RequestPart("data") ItemInput data,
                          @RequestPart(value = "image", required = false) MultipartFile image) {
        return itemService.create(CurrentUser.id(), data, image);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ItemDto update(@PathVariable Long id,
                          @Valid @RequestPart("data") ItemInput data,
                          @RequestPart(value = "image", required = false) MultipartFile image,
                          @RequestParam(defaultValue = "false") boolean removeImage) {
        return itemService.update(CurrentUser.id(), id, data, image, removeImage);
    }

    @PutMapping("/{id}/status")
    public ItemDto updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdate body) {
        return itemService.updateStatus(CurrentUser.id(), id, body.status());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        itemService.delete(CurrentUser.id(), id);
        return ResponseEntity.noContent().build();
    }

    /** Picture bytes. The URL contains ?v=version so browsers can cache it for a long time. */
    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> image(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean thumb) {
        return itemService.image(id, thumb)
                .map(bytes -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG)
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                        .body(bytes))
                .orElse(ResponseEntity.notFound().build());
    }
}
