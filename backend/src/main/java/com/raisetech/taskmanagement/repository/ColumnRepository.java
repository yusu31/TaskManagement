package com.raisetech.taskmanagement.repository;

import com.raisetech.taskmanagement.entity.BoardColumn;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ColumnRepository extends JpaRepository<BoardColumn, Long> {
    List<BoardColumn> findAllByArchivedAtIsNullOrderByPositionAsc();
    List<BoardColumn> findAllByArchivedAtIsNotNullOrderByArchivedAtDesc();
    Optional<BoardColumn> findFirstByName(String name);
}
