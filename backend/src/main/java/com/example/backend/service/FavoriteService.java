package com.example.backend.service;

import com.example.backend.model.CultureFavorite;
import com.example.backend.repository.CultureFavoriteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional; // ✅ 추가

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final CultureFavoriteRepository repo;

    public List<CultureFavorite> listByUser(Long userId, String category) {
        if (category == null || category.isBlank()) {
            return repo.findByUserId(userId);
        }
        return repo.findByUserIdAndRealmName(userId, category);
    }

    public Optional<CultureFavorite> findByUserAndSeq(Long userId, Long seq) {
        return repo.findByUserIdAndSeq(userId, seq);
    }

    public CultureFavorite addFavorite(Long userId, CultureFavorite req) {
        return repo.findByUserIdAndSeq(userId, req.getSeq())
                .orElseGet(() -> {
                    CultureFavorite f = new CultureFavorite();
                    f.setUserId(userId);
                    f.setSeq(req.getSeq());
                    f.setTitle(req.getTitle());
                    f.setThumbnail(req.getThumbnail());
                    f.setRealmName(req.getRealmName());
                    f.setLat(req.getLat());
                    f.setLng(req.getLng());
                    f.setArea(req.getArea());
                    f.setSigungu(req.getSigungu());
                    f.setPlace(req.getPlace());
                    return repo.save(f);
                });
    }

    @Transactional // ✅ 트랜잭션 추가
    public void removeFavorite(Long userId, Long seq) {
        System.out.println("삭제 시도 userId=" + userId + ", seq=" + seq);
        repo.deleteByUserIdAndSeq(userId, seq);
        System.out.println("삭제 완료 userId=" + userId + ", seq=" + seq);
    }
}
