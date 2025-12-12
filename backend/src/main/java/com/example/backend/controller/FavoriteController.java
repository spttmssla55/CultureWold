package com.example.backend.controller;

import com.example.backend.model.CultureFavorite;
import com.example.backend.service.FavoriteService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favorites")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:3000", allowCredentials = "true")
public class FavoriteController {

    private final FavoriteService favoriteService;

    // ✅ 현재 로그인한 사용자 id (세션 기반)
    private Long currentUserId(HttpSession session) {
        Long userId = (Long) session.getAttribute("USER_ID");
        if (userId == null) {
            throw new RuntimeException("로그인이 필요합니다.");
        }
        return userId;
    }

    // 즐겨찾기 목록 조회 (카테고리별 필터 가능)
    @GetMapping
    public ResponseEntity<List<CultureFavorite>> list(
            @RequestParam(required = false) String category,
            HttpSession session
    ) {
        Long userId = currentUserId(session);
        List<CultureFavorite> list = favoriteService.listByUser(userId, category);
        return ResponseEntity.ok(list);
    }

    // 즐겨찾기 추가 (이미 있으면 그대로 반환)
    @PostMapping
    public ResponseEntity<CultureFavorite> add(
            @RequestBody CultureFavorite req,
            HttpSession session
    ) {
        Long userId = currentUserId(session);
        CultureFavorite saved = favoriteService.addFavorite(userId, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    // 즐겨찾기 해제
    @DeleteMapping("/{seq}")
    public ResponseEntity<Void> remove(
            @PathVariable("seq") Long seq,
            HttpSession session
    ) {
        Long userId = currentUserId(session);
        System.out.println("[Favorites] DELETE favorite userId=" + userId + ", seq=" + seq);
        favoriteService.removeFavorite(userId, seq);
        return ResponseEntity.noContent().build();
    }
}
