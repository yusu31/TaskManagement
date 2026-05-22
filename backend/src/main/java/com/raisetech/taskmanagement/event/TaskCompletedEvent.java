package com.raisetech.taskmanagement.event;

import com.raisetech.taskmanagement.entity.Priority;
import org.springframework.context.ApplicationEvent;

public class TaskCompletedEvent extends ApplicationEvent {

    private final Long taskId;
    private final Priority priority;

    public TaskCompletedEvent(Object source, Long taskId, Priority priority) {
        super(source);
        this.taskId = taskId;
        this.priority = priority;
    }

    public Long getTaskId() { return taskId; }
    public Priority getPriority() { return priority; }
}
