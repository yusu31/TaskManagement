package com.raisetech.taskmanagement.service;

import com.raisetech.taskmanagement.entity.CareerCharacter;
import com.raisetech.taskmanagement.entity.CareerPath;
import com.raisetech.taskmanagement.entity.Priority;
import com.raisetech.taskmanagement.event.TaskCompletedEvent;
import com.raisetech.taskmanagement.repository.CareerCharacterRepository;
import com.raisetech.taskmanagement.response.CareerCharacterResponse;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class CareerService {

    // 累計EXPのレベル閾値（インデックス = レベル-1）
    private static final int[] LEVEL_THRESHOLDS = {0, 60, 180, 400, 750, 1300, 2200, 3500};
    private static final int MAX_LEVEL = 8;

    // パス確定の最低完了数
    private static final int PATH_LOCK_THRESHOLD = 5;

    private final CareerCharacterRepository careerCharacterRepository;

    public CareerService(CareerCharacterRepository careerCharacterRepository) {
        this.careerCharacterRepository = careerCharacterRepository;
    }

    @Transactional(readOnly = true)
    public CareerCharacterResponse getCharacter() {
        return buildResponse(getOrCreate());
    }

    @Transactional
    @EventListener
    public void onTaskCompleted(TaskCompletedEvent event) {
        CareerCharacter character = getOrCreate();

        int expGain = switch (event.getPriority()) {
            case HIGH -> 30;
            case MEDIUM -> 20;
            case LOW -> 10;
        };

        if (event.getPriority() == Priority.HIGH) {
            character.setCompletedHighCount(character.getCompletedHighCount() + 1);
        } else if (event.getPriority() == Priority.MEDIUM) {
            character.setCompletedMediumCount(character.getCompletedMediumCount() + 1);
        } else {
            character.setCompletedLowCount(character.getCompletedLowCount() + 1);
        }

        character.setTotalExp(character.getTotalExp() + expGain);
        character.setLastCompletedAt(LocalDateTime.now());

        int newLevel = calculateLevel(character.getTotalExp());
        character.setLevel(newLevel);

        // Lv3到達時に1回だけパスを確定（NEUTRAL から変化しない限り）
        if (newLevel >= 3 && character.getCareerPath() == CareerPath.NEUTRAL) {
            character.setCareerPath(determinePath(character));
        }

        careerCharacterRepository.save(character);
    }

    @Transactional
    public void reset() {
        CareerCharacter character = getOrCreate();
        character.setTotalExp(0);
        character.setLevel(1);
        character.setCareerPath(CareerPath.NEUTRAL);
        character.setCompletedHighCount(0);
        character.setCompletedMediumCount(0);
        character.setCompletedLowCount(0);
        character.setLastCompletedAt(null);
        careerCharacterRepository.save(character);
    }

    private CareerCharacter getOrCreate() {
        return careerCharacterRepository.findById(1L).orElseGet(() -> {
            CareerCharacter c = new CareerCharacter();
            c.setId(1L);
            c.setTotalExp(0);
            c.setLevel(1);
            c.setCareerPath(CareerPath.NEUTRAL);
            c.setCompletedHighCount(0);
            c.setCompletedMediumCount(0);
            c.setCompletedLowCount(0);
            return careerCharacterRepository.save(c);
        });
    }

    private int calculateLevel(int totalExp) {
        int level = 1;
        for (int i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
            if (totalExp >= LEVEL_THRESHOLDS[i]) {
                level = i + 1;
                break;
            }
        }
        return Math.min(level, MAX_LEVEL);
    }

    private CareerPath determinePath(CareerCharacter character) {
        int total = character.getCompletedHighCount()
                + character.getCompletedMediumCount()
                + character.getCompletedLowCount();

        if (total < PATH_LOCK_THRESHOLD) {
            return CareerPath.NEUTRAL;
        }

        double highRate = (double) character.getCompletedHighCount() / total;

        if (highRate >= 0.5) {
            return CareerPath.SALARYMAN;
        } else if (highRate < 0.3) {
            return CareerPath.CAREER_WOMAN;
        } else {
            return CareerPath.ANNUI;
        }
    }

    private CareerCharacterResponse buildResponse(CareerCharacter character) {
        CareerCharacterResponse res = new CareerCharacterResponse();
        int level = character.getLevel();
        int totalExp = character.getTotalExp();
        int levelIndex = level - 1;

        int currentLevelStart = LEVEL_THRESHOLDS[levelIndex];
        int expInCurrentLevel = totalExp - currentLevelStart;

        int expForNextLevel;
        double progress;
        if (level >= MAX_LEVEL) {
            expForNextLevel = 0;
            progress = 1.0;
        } else {
            int nextLevelStart = LEVEL_THRESHOLDS[levelIndex + 1];
            int levelRange = nextLevelStart - currentLevelStart;
            expForNextLevel = nextLevelStart - totalExp;
            progress = Math.min(1.0, (double) expInCurrentLevel / levelRange);
        }

        res.setLevel(level);
        res.setTotalExp(totalExp);
        res.setExpForNextLevel(expForNextLevel);
        res.setExpInCurrentLevel(expInCurrentLevel);
        res.setLevelProgress(progress);
        res.setCareerPath(character.getCareerPath());
        res.setCompletedHighCount(character.getCompletedHighCount());
        res.setCompletedMediumCount(character.getCompletedMediumCount());
        res.setCompletedLowCount(character.getCompletedLowCount());
        res.setTotalCompleted(
                character.getCompletedHighCount()
                + character.getCompletedMediumCount()
                + character.getCompletedLowCount());

        if (character.getLastCompletedAt() != null) {
            res.setLastCompletedAt(
                    character.getLastCompletedAt().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME));
        }

        return res;
    }
}
