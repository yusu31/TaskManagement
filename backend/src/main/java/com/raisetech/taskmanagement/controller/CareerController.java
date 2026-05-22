package com.raisetech.taskmanagement.controller;

import com.raisetech.taskmanagement.response.CareerCharacterResponse;
import com.raisetech.taskmanagement.service.CareerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/career")
public class CareerController {

    private final CareerService careerService;

    public CareerController(CareerService careerService) {
        this.careerService = careerService;
    }

    @GetMapping
    public ResponseEntity<CareerCharacterResponse> getCharacter() {
        return ResponseEntity.ok(careerService.getCharacter());
    }

    @PostMapping("/reset")
    public ResponseEntity<Void> reset() {
        careerService.reset();
        return ResponseEntity.noContent().build();
    }
}
