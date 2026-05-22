package com.raisetech.taskmanagement.response;

import com.raisetech.taskmanagement.entity.CareerPath;

public class CareerCharacterResponse {

    private int level;
    private int totalExp;
    private int expForNextLevel;
    private int expInCurrentLevel;
    private double levelProgress;
    private CareerPath careerPath;
    private int completedHighCount;
    private int completedMediumCount;
    private int completedLowCount;
    private int totalCompleted;
    private String lastCompletedAt;

    public int getLevel() { return level; }
    public void setLevel(int level) { this.level = level; }

    public int getTotalExp() { return totalExp; }
    public void setTotalExp(int totalExp) { this.totalExp = totalExp; }

    public int getExpForNextLevel() { return expForNextLevel; }
    public void setExpForNextLevel(int expForNextLevel) { this.expForNextLevel = expForNextLevel; }

    public int getExpInCurrentLevel() { return expInCurrentLevel; }
    public void setExpInCurrentLevel(int expInCurrentLevel) { this.expInCurrentLevel = expInCurrentLevel; }

    public double getLevelProgress() { return levelProgress; }
    public void setLevelProgress(double levelProgress) { this.levelProgress = levelProgress; }

    public CareerPath getCareerPath() { return careerPath; }
    public void setCareerPath(CareerPath careerPath) { this.careerPath = careerPath; }

    public int getCompletedHighCount() { return completedHighCount; }
    public void setCompletedHighCount(int completedHighCount) { this.completedHighCount = completedHighCount; }

    public int getCompletedMediumCount() { return completedMediumCount; }
    public void setCompletedMediumCount(int completedMediumCount) { this.completedMediumCount = completedMediumCount; }

    public int getCompletedLowCount() { return completedLowCount; }
    public void setCompletedLowCount(int completedLowCount) { this.completedLowCount = completedLowCount; }

    public int getTotalCompleted() { return totalCompleted; }
    public void setTotalCompleted(int totalCompleted) { this.totalCompleted = totalCompleted; }

    public String getLastCompletedAt() { return lastCompletedAt; }
    public void setLastCompletedAt(String lastCompletedAt) { this.lastCompletedAt = lastCompletedAt; }
}
