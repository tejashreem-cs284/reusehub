package com.reusehub.reusehub.repository;

import com.reusehub.reusehub.model.Item;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long>, JpaSpecificationExecutor<Item> {

    /** Loads the owner in the same query (avoids the N+1 problem). */
    @Override
    @EntityGraph(attributePaths = "user")
    Page<Item> findAll(Specification<Item> spec, Pageable pageable);

    @EntityGraph(attributePaths = "user")
    List<Item> findByUser_IdOrderByIdDesc(Long userId);

    @EntityGraph(attributePaths = "user")
    Optional<Item> findWithUserById(Long id);

    @Query("select i from Item i join fetch i.user where i.id in :ids")
    List<Item> findAllWithUserByIdIn(@Param("ids") Collection<Long> ids);

    long countByStatusIgnoreCase(String status);
}
