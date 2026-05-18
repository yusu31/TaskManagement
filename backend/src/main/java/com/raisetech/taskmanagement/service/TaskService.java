package com.raisetech.taskmanagement.service;

import com.raisetech.taskmanagement.entity.Priority;
import com.raisetech.taskmanagement.entity.Status;
import com.raisetech.taskmanagement.entity.Task;
import com.raisetech.taskmanagement.repository.TaskRepository;
import com.raisetech.taskmanagement.request.CreateTaskRequest;
import com.raisetech.taskmanagement.request.UpdateTaskRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class TaskService {

    private final TaskRepository taskRepository;

    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    public List<Task> findAll() {
        return taskRepository.findAll();
    }

    public Optional<Task> findById(Long id) {
        return taskRepository.findById(id);
    }

    public List<Task> searchTasks(String q, String status, String priority) {
        String normalizedQ = (q != null && !q.isBlank()) ? q : null;

        // 文字列をEnumに変換する。nullや空文字はnullのまま渡す（クエリ側でIS NULLと扱われる）
        // 不正な値はIllegalArgumentExceptionになるが、GlobalExceptionHandlerで400にする
        Status normalizedStatus = (status != null && !status.isBlank())
                ? Status.valueOf(status.toUpperCase()) : null;
        Priority normalizedPriority = (priority != null && !priority.isBlank())
                ? Priority.valueOf(priority.toUpperCase()) : null;

        return taskRepository.searchTasks(normalizedQ, normalizedStatus, normalizedPriority);
    }

    @Transactional
    public Task createTask(CreateTaskRequest request) {
        Task task = new Task();
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setPriority(request.getPriority() != null ? request.getPriority() : Priority.MEDIUM);
        task.setStatus(request.getStatus() != null ? request.getStatus() : Status.TODO);
        task.setDueDate(request.getDueDate());
        task.setLabels(request.getLabels() != null ? request.getLabels() : new ArrayList<>());
        return taskRepository.save(task);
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
            task.setTitle(request.getTitle());
            task.setDescription(request.getDescription());
            task.setPriority(request.getPriority() != null ? request.getPriority() : Priority.MEDIUM);
            task.setStatus(request.getStatus() != null ? request.getStatus() : Status.TODO);
            task.setDueDate(request.getDueDate());
            task.setLabels(request.getLabels() != null ? request.getLabels() : new ArrayList<>());
            return taskRepository.save(task);
        });
    }
}
