package com.raisetech.taskmanagement.service;

import com.raisetech.taskmanagement.entity.BoardColumn;
import com.raisetech.taskmanagement.repository.ColumnRepository;
import com.raisetech.taskmanagement.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class ColumnService {

    private final ColumnRepository columnRepository;
    private final TaskRepository taskRepository;

    public ColumnService(ColumnRepository columnRepository, TaskRepository taskRepository) {
        this.columnRepository = columnRepository;
        this.taskRepository = taskRepository;
    }

    public List<BoardColumn> findAll() {
        return columnRepository.findAllByArchivedAtIsNullOrderByPositionAsc();
    }

    public List<BoardColumn> findArchived() {
        return columnRepository.findAllByArchivedAtIsNotNullOrderByArchivedAtDesc();
    }

    @Transactional
    public BoardColumn createColumn(String name) {
        int nextPosition = columnRepository.findAllByArchivedAtIsNullOrderByPositionAsc().size() + 1;
        BoardColumn column = new BoardColumn();
        column.setName(name);
        column.setPosition(nextPosition);
        return columnRepository.save(column);
    }

    @Transactional
    public void reorderColumns(List<Long> orderedIds) {
        for (int i = 0; i < orderedIds.size(); i++) {
            final int position = i + 1;
            final Long id = orderedIds.get(i);
            columnRepository.findById(id).ifPresent(col -> {
                col.setPosition(position);
                columnRepository.save(col);
            });
        }
    }

    @Transactional
    public boolean renameColumn(Long id, String name) {
        Optional<BoardColumn> opt = columnRepository.findById(id);
        if (opt.isEmpty()) return false;
        opt.get().setName(name);
        columnRepository.save(opt.get());
        return true;
    }

    @Transactional
    public boolean clearTasks(Long id) {
        if (!columnRepository.existsById(id)) return false;
        taskRepository.deleteByColumnId(id);
        return true;
    }

    @Transactional
    public boolean updateAccentColor(Long id, String color) {
        Optional<BoardColumn> opt = columnRepository.findById(id);
        if (opt.isEmpty()) return false;
        opt.get().setAccentColor(color);
        columnRepository.save(opt.get());
        return true;
    }

    @Transactional
    public boolean archiveColumn(Long id) {
        Optional<BoardColumn> opt = columnRepository.findById(id);
        if (opt.isEmpty()) return false;
        BoardColumn col = opt.get();
        col.setArchivedAt(LocalDateTime.now());
        columnRepository.save(col);
        return true;
    }

    @Transactional
    public boolean restoreColumn(Long id) {
        Optional<BoardColumn> opt = columnRepository.findById(id);
        if (opt.isEmpty()) return false;
        BoardColumn col = opt.get();
        col.setArchivedAt(null);
        int nextPosition = columnRepository.findAllByArchivedAtIsNullOrderByPositionAsc().size() + 1;
        col.setPosition(nextPosition);
        columnRepository.save(col);
        return true;
    }
}
