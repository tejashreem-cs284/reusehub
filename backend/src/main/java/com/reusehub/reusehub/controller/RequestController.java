package com.reusehub.reusehub.controller;

import com.reusehub.reusehub.dto.Dtos.*;
import com.reusehub.reusehub.service.RequestService;
import com.reusehub.reusehub.util.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class RequestController {

    private final RequestService requestService;

    public RequestController(RequestService requestService) {
        this.requestService = requestService;
    }

    @PostMapping
    public RequestDto create(@Valid @RequestBody RequestCreate body) {
        return requestService.create(CurrentUser.id(), body.itemId(), body.message());
    }

    /** requests I made for other people's items */
    @GetMapping("/sent")
    public List<RequestDto> sent() {
        return requestService.sent(CurrentUser.id());
    }

    /** requests other people made for my items */
    @GetMapping("/received")
    public List<RequestDto> received() {
        return requestService.received(CurrentUser.id());
    }

    @PutMapping("/{id}/status")
    public RequestDto updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdate body) {
        return requestService.updateStatus(CurrentUser.id(), id, body.status());
    }

    @GetMapping("/{id}/messages")
    public List<MessageDto> messages(@PathVariable Long id, @RequestParam(required = false) Long after) {
        return requestService.messages(CurrentUser.id(), id, after);
    }

    @PostMapping("/{id}/messages")
    public MessageDto send(@PathVariable Long id, @Valid @RequestBody MessageInput body) {
        return requestService.send(CurrentUser.id(), id, body.body());
    }
}
