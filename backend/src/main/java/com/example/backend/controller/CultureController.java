package com.example.backend.controller;

import java.util.List;
import com.example.backend.model.CultureItem;
import com.example.backend.service.CultureXmlService;
import com.example.backend.service.CultureXmlService.PagedResult;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cultures")
public class CultureController {

    private final CultureXmlService cultureXmlService;

    public CultureController(CultureXmlService cultureXmlService) {
        this.cultureXmlService = cultureXmlService;
    }

    // 1) 전체 문화 리스트 (페이징 없이 전부)
    @GetMapping("/all")
    public List<CultureItem> all() {
        return cultureXmlService.listAll();
    }

    // 2) 이번 달 문화 리스트
    @GetMapping("/month")
    public List<CultureItem> thisMonth() {
        return cultureXmlService.listThisMonth();
    }

    // 3) 오늘의 문화 리스트
    @GetMapping("/today")
    public List<CultureItem> today() {
        return cultureXmlService.listToday();
    }

    // 4) 기존 페이징 목록 (필터 + 페이지네이션)
    @GetMapping
    public PagedResult list(
        @RequestParam(defaultValue = "") String category,
        @RequestParam(defaultValue = "") String area,
        @RequestParam(defaultValue = "") String keyword,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "12") int size
    ) {
        return cultureXmlService.list(category, area, keyword, page, size);
    }

    // 5) 상세 조회
    @GetMapping("/detail")
    public ResponseEntity<CultureItem> detail(@RequestParam Long seq) {
        CultureItem item = cultureXmlService.getBySeq(seq);
        if (item == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(item);
    }

    @GetMapping("/nearby")
    public List<CultureItem> getNearby(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "3000") int radius
    ) {
        // 프론트에서 기대하는 그대로 CultureItem 리스트 리턴 (lat/lng 포함)
        return cultureXmlService.listNearby(lat, lng, radius);
    }
}
