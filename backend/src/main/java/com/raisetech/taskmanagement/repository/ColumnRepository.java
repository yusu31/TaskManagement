package com.raisetech.taskmanagement.repository;

import com.raisetech.taskmanagement.entity.BoardColumn;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ColumnRepository extends JpaRepository<BoardColumn, Long> {
    List<BoardColumn> findAllByArchivedAtIsNullOrderByPositionAsc();
    List<BoardColumn> findAllByArchivedAtIsNotNullOrderByArchivedAtDesc();
}
