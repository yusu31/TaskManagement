package com.raisetech.taskmanagement.exception;

import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;

// @RestControllerAdvice = すべてのControllerで発生した例外をここで一元的にハンドリングする
@RestControllerAdvice
public class GlobalExceptionHandler {

    // @Valid によるバリデーションエラー（例: タイトルが空など）
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationErrors(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(err -> errors.put(err.getField(), err.getDefaultMessage()));
        return ResponseEntity.badRequest().body(errors);
    }

    // JSONのデシリアライズ失敗（例: priorityに "INVALID" を送った場合）
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleJsonParseError(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "リクエストの形式が正しくありません。priority は HIGH/MEDIUM/LOW、status は TODO/IN_PROGRESS/DONE を指定してください。"));
    }

    // searchTasks で不正な status/priority 文字列が来た場合
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "パラメータの値が不正です。priority は HIGH/MEDIUM/LOW、status は TODO/IN_PROGRESS/DONE を指定してください。"));
    }
}
