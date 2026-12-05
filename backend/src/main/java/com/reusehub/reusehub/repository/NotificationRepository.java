package com.reusehub.reusehub.repository;

import com.reusehub.reusehub.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findTop30ByUserIdOrderByIdDesc(Long userId);

    long countByUserIdAndSeenFalse(Long userId);

    boolean existsByUserIdAndTypeAndLinkAndSeenFalse(Long userId, String type, String link);

    @Modifying
    @Query("update Notification n set n.seen = true where n.userId = :userId and n.seen = false")
    void markAllSeen(@Param("userId") Long userId);
}
