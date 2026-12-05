package com.reusehub.reusehub.repository;

import com.reusehub.reusehub.model.Favorite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    List<Favorite> findByUserIdOrderByIdDesc(Long userId);

    boolean existsByUserIdAndItemId(Long userId, Long itemId);

    @Modifying
    @Query("delete from Favorite f where f.userId = :userId and f.itemId = :itemId")
    void remove(@Param("userId") Long userId, @Param("itemId") Long itemId);

    @Modifying
    @Query("delete from Favorite f where f.itemId = :itemId")
    void removeAllForItem(@Param("itemId") Long itemId);
}
