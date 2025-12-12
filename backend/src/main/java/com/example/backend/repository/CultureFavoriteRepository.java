package com.example.backend.repository;

import com.example.backend.model.CultureFavorite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CultureFavoriteRepository extends JpaRepository<CultureFavorite, Long> {

    List<CultureFavorite> findByUserId(Long userId);

    List<CultureFavorite> findByUserIdAndRealmName(Long userId, String realmName);

    Optional<CultureFavorite> findByUserIdAndSeq(Long userId, Long seq);

    void deleteByUserIdAndSeq(Long userId, Long seq);
}
