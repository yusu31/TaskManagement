package com.raisetech.taskmanagement.service;

import com.raisetech.taskmanagement.entity.Priority;
import com.raisetech.taskmanagement.entity.Task;
import com.raisetech.taskmanagement.event.TaskCompletedEvent;
import com.raisetech.taskmanagement.repository.ColumnRepository;
import com.raisetech.taskmanagement.repository.TaskRepository;
import com.raisetech.taskmanagement.request.CreateTaskRequest;
import com.raisetech.taskmanagement.request.ReorderTasksRequest;
import com.raisetech.taskmanagement.request.UpdateTaskRequest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class TaskService {

    private final TaskRepository taskRepository;
    private final ColumnRepository columnRepository;
    private final ApplicationEventPublisher eventPublisher;

    public TaskService(TaskRepository taskRepository,
                       ColumnRepository columnRepository,
                       ApplicationEventPublisher eventPublisher) {
        this.taskRepository = taskRepository;
        this.columnRepository = columnRepository;
        this.eventPublisher = eventPublisher;
    }

    public List<Task> findAll() {
        return taskRepository.findAll();
    }

    public Optional<Task> findById(Long id) {
        return taskRepository.findById(id);
    }

    public List<Task> searchTasks(String q, String priority) {
        String normalizedQ = (q != null && !q.isBlank()) ? q : null;
        Priority normalizedPriority = (priority != null && !priority.isBlank())
                ? Priority.valueOf(priority.toUpperCase()) : null;
        return taskRepository.searchTasks(normalizedQ, normalizedPriority);
    }

    @Transactional
    public Task createTask(CreateTaskRequest request) {
        Task task = new Task();
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setPriority(request.getPriority() != null ? request.getPriority() : Priority.MEDIUM);
        task.setColumnId(request.getColumnId());
        task.setDueDate(request.getDueDate());
        task.setLabels(request.getLabels() != null ? request.getLabels() : new ArrayList<>());
        return taskRepository.save(task);
    }

    @Transactional
    public void reorderTasks(List<ReorderTasksRequest.Item> items) {
        for (ReorderTasksRequest.Item item : items) {
            taskRepository.findById(item.getId()).ifPresent(task -> {
                task.setPosition(item.getPosition());
                taskRepository.save(task);
            });
        }
    }

    @Transactional
    public boolean deleteTask(Long id) {
        if (!taskRepository.existsById(id)) {
            return false;
        }
        taskRepository.deleteById(id);
        return true;
    }

    @Transactional
    public Optional<Task> updateTask(Long id, UpdateTaskRequest request) {
        return taskRepository.findById(id).map(task -> {
            Long prevColumnId = task.getColumnId();
            task.setTitle(request.getTitle());
            task.setDescription(request.getDescription());
            task.setPriority(request.getPriority() != null ? request.getPriority() : Priority.MEDIUM);
            task.setColumnId(request.getColumnId());
            task.setDueDate(request.getDueDate());
            task.setLabels(request.getLabels() != null ? request.getLabels() : new ArrayList<>());
            Task saved = taskRepository.save(task);

            // 完了カラムへの移動を検知してEXP付与イベントを発火
            boolean movingToNewColumn = request.getColumnId() != null
                    && !request.getColumnId().equals(prevColumnId);
            if (movingToNewColumn) {
                columnRepository.findFirstByName("完了")
                        .filter(col -> col.getId().equals(request.getColumnId()))
                        .ifPresent(col ->
                                eventPublisher.publishEvent(
                                        new TaskCompletedEvent(this, saved.getId(), saved.getPriority())));
            }

            return saved;
        });
    }
}
