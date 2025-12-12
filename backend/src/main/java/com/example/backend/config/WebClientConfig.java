package com.example.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

// 외부 API 호출을 위한 WebClient 설정

@Configuration
public class WebClientConfig {

    @Value("${openapi.culture.base-url}")
    private String cultureBaseUrl;

    @Value("${openapi.festival.base-url}")
    private String festivalBaseUrl;

    @Bean
    public WebClient cultureWebClient() {
        // 한국문화정보원 API WebClient
        return WebClient.builder()
                .baseUrl(cultureBaseUrl)
                .build();
    }

    @Bean
    public WebClient festivalWebClient() {
        // 전국문화축제 API WebClient
        return WebClient.builder()
                .baseUrl(festivalBaseUrl)
                .build();
    }
}