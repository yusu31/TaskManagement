package com.raisetech.taskmanagement.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "career_characters")
public class CareerCharacter {

    @Id
    private Long id;

    private int totalExp;
    private int level;

    @Enumerated(EnumType.STRING)
    private CareerPath careerPath;

    private int completedHighCount;
    private int completedMediumCount;
    private int completedLowCount;

    private LocalDateTime lastCompletedAt;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public int getTotalExp() { return totalExp; }
    public void setTotalExp(int totalExp) { this.totalExp = totalExp; }

    public int getLevel() { return level; }
    public void setLevel(int level) { this.level = level; }

    public CareerPath getCareerPath() { return careerPath; }
    public void setCareerPath(CareerPath careerPath) { this.careerPath = careerPath; }

    public int getCompletedHighCount() { return completedHighCount; }
    public void setCompletedHighCount(int completedHighCount) { this.completedHighCount = completedHighCount; }

    public int getCompletedMediumCount() { return completedMediumCount; }
    public void setCompletedMediumCount(int completedMediumCount) { this.completedMediumCount = completedMediumCount; }

    public int getCompletedLowCount() { return completedLowCount; }
    public void setCompletedLowCount(int completedLowCount) { this.completedLowCount = completedLowCount; }

    public LocalDateTime getLastCompletedAt() { return lastCompletedAt; }
    public void setLastCompletedAt(LocalDateTime lastCompletedAt) { this.lastCompletedAt = lastCompletedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
