package com.reusehub.reusehub.repository;

import com.reusehub.reusehub.model.ItemRequest;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ItemRequestRepository extends JpaRepository<ItemRequest, Long> {

    @EntityGraph(attributePaths = {"item", "item.user", "requester"})
    List<ItemRequest> findByRequester_IdOrderByIdDesc(Long requesterId);

    @EntityGraph(attributePaths = {"item", "item.user", "requester"})
    @Query("select r from ItemRequest r where r.item.user.id = :ownerId order by r.id desc")
    List<ItemRequest> findReceivedByOwner(@Param("ownerId") Long ownerId);

    @EntityGraph(attributePaths = {"item", "item.user", "requester"})
    Optional<ItemRequest> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"item", "item.user", "requester"})
    List<ItemRequest> findByItem_Id(Long itemId);

    boolean existsByItem_IdAndRequester_Id(Long itemId, Long requesterId);

    boolean existsByItem_IdAndStatusAndIdNot(Long itemId, String status, Long id);

    @Modifying
    @Query("delete from ItemRequest r where r.item.id = :itemId")
    void deleteByItemId(@Param("itemId") Long itemId);
}
