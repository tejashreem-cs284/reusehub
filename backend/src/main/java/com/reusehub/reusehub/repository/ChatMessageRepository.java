package com.reusehub.reusehub.repository;

import com.reusehub.reusehub.model.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findTop200ByRequestIdAndIdGreaterThanOrderByIdAsc(Long requestId, Long afterId);

    @Modifying
    @Query("delete from ChatMessage m where m.requestId in :requestIds")
    void deleteByRequestIds(@Param("requestIds") Collection<Long> requestIds);
}
