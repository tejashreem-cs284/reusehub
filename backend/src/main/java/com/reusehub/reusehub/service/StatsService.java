package com.reusehub.reusehub.service;

import com.reusehub.reusehub.dto.Dtos.StatsDto;
import com.reusehub.reusehub.model.Item;
import com.reusehub.reusehub.repository.ItemRepository;
import com.reusehub.reusehub.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class StatsService {

    private final UserRepository userRepository;
    private final ItemRepository itemRepository;

    public StatsService(UserRepository userRepository, ItemRepository itemRepository) {
        this.userRepository = userRepository;
        this.itemRepository = itemRepository;
    }

    public StatsDto stats() {
        return new StatsDto(
                userRepository.count(),
                itemRepository.count(),
                itemRepository.countByStatusIgnoreCase(Item.AVAILABLE),
                itemRepository.countByStatusIgnoreCase(Item.COMPLETED));
    }
}
