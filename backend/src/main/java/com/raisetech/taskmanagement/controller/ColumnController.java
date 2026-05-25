package com.raisetech.taskmanagement.controller;

import com.raisetech.taskmanagement.entity.BoardColumn;
import com.raisetech.taskmanagement.service.ColumnService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/columns")
public class ColumnController {

    private final ColumnService columnService;

    public ColumnController(ColumnService columnService) {
        this.columnService = columnService;
    }

    @GetMapping
    public ResponseEntity<List<BoardColumn>> getAllColumns() {
        return ResponseEntity.ok(columnService.findAll());
    }

    @GetMapping("/archived")
    public ResponseEntity<List<BoardColumn>> getArchivedColumns() {
        return ResponseEntity.ok(columnService.findArchived());
    }

    @PostMapping
    public ResponseEntity<BoardColumn> createColumn(@RequestBody Map<String, String> body) {
        String name = body.get("name");
        if (name == null || name.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        BoardColumn created = columnService.createColumn(name.trim());
        URI location = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/reorder")
    public ResponseEntity<Void> reorderColumns(@RequestBody List<Map<String, Object>> body) {
        List<Long> orderedIds = body.stream()
                .map(m -> Long.valueOf(m.get("id").toString()))
                .collect(Collectors.toList());
        columnService.reorderColumns(orderedIds);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/name")
    public ResponseEntity<Void> renameColumn(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String name = body.get("name");
        if (name == null || name.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        if (!columnService.renameColumn(id, name.trim())) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/tasks")
    public ResponseEntity<Void> clearTasks(@PathVariable Long id) {
        if (!columnService.clearTasks(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/color")
    public ResponseEntity<Void> updateColumnColor(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String color = body.get("color");
        if (!columnService.updateAccentColor(id, color)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/archive")
    public ResponseEntity<Void> archiveColumn(@PathVariable Long id) {
        if (!columnService.archiveColumn(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/restore")
    public ResponseEntity<Void> restoreColumn(@PathVariable Long id) {
        if (!columnService.restoreColumn(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }
}
