package com.example.backend.service;

import com.example.backend.dto.CultureXmlResponse;
import com.example.backend.model.CultureItem;
import jakarta.annotation.PostConstruct;
import jakarta.xml.bind.JAXBContext;
import jakarta.xml.bind.Unmarshaller;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CultureXmlService {

    // XML 에서 읽어온 전체 데이터
    private List<CultureItem> items = new ArrayList<>();

    /**
     * 서버 시작 시 resources/response_1764949010291.xml 파일을 읽어서 메모리에 적재.
     */
    @PostConstruct
    public void loadXml() {
        try {
            ClassPathResource resource =
                new ClassPathResource("response_1764949010291.xml"); // resources 안 파일명

            try (InputStream is = resource.getInputStream();
                 InputStreamReader reader = new InputStreamReader(is, StandardCharsets.UTF_8)) {

                JAXBContext jaxbContext = JAXBContext.newInstance(CultureXmlResponse.class);
                Unmarshaller unmarshaller = jaxbContext.createUnmarshaller();
                CultureXmlResponse response =
                    (CultureXmlResponse) unmarshaller.unmarshal(reader);

                if (response.getBody() != null && response.getBody().getItems() != null) {
                    items = response.getBody().getItems().stream()
                        .map(xmlItem -> {
                            CultureItem e = new CultureItem();
                            e.setSeq(xmlItem.getSeq());
                            e.setTitle(xmlItem.getTitle());
                            e.setPlace(xmlItem.getPlace());
                            e.setArea(xmlItem.getArea());
                            e.setSigungu(xmlItem.getSigungu());
                            e.setStartDate(xmlItem.getStartDate());
                            e.setEndDate(xmlItem.getEndDate());
                            e.setThumbnail(xmlItem.getThumbnail());
                            e.setRealmName(xmlItem.getRealmName());

                            // ★ gpsY = 위도(lat), gpsX = 경도(lng)
                            try {
                                if (xmlItem.getGpsY() != null && !xmlItem.getGpsY().isBlank()) {
                                    e.setLat(Double.parseDouble(xmlItem.getGpsY()));
                                }
                                if (xmlItem.getGpsX() != null && !xmlItem.getGpsX().isBlank()) {
                                    e.setLng(Double.parseDouble(xmlItem.getGpsX()));
                                }
                            } catch (NumberFormatException ignore) {
                            }
                            return e;
                        })
                        .collect(Collectors.toList());
                }
            }

            // seq 기준 중복 제거
            Map<Long, CultureItem> map = new LinkedHashMap<>();
            for (CultureItem e : items) {
                if (e.getSeq() != null && !map.containsKey(e.getSeq())) {
                    map.put(e.getSeq(), e);
                }
            }
            items = new ArrayList<>(map.values());

            System.out.println("Loaded culture items from XML: " + items.size());
        } catch (Exception e) {
            e.printStackTrace();
            items = new ArrayList<>();
        }
    }

    /**
     * 전체 리스트 (그냥 다).
     */
    public List<CultureItem> listAll() {
        return new ArrayList<>(items);
    }

    /**
     * 이번 달 문화 정보 리스트 (startDate 또는 endDate 가 이번 달과 겹치는 것).
     */
    public List<CultureItem> listThisMonth() {
        LocalDate now = LocalDate.now();
        int year = now.getYear();
        int month = now.getMonthValue(); // 1~12

        String ymPrefix = String.format("%04d%02d", year, month); // 예: 202512

        return items.stream()
            .filter(e -> {
                String s = e.getStartDate();
                String ed = e.getEndDate();

                boolean startInMonth = (s != null && s.startsWith(ymPrefix));
                boolean endInMonth = (ed != null && ed.startsWith(ymPrefix));

                return startInMonth || endInMonth;
            })
            .sorted(Comparator.comparing(CultureItem::getStartDate))
            .collect(Collectors.toList());
    }

    /**
     * 오늘의 문화 정보 리스트 (오늘 날짜가 행사 기간 안에 포함되는 것).
     */
    public List<CultureItem> listToday() {
        LocalDate today = LocalDate.now();
        String todayStr = today.format(DateTimeFormatter.BASIC_ISO_DATE); // YYYYMMDD

        return items.stream()
            .filter(e -> {
                String s = e.getStartDate();
                String ed = e.getEndDate();
                if (s == null || ed == null || s.length() != 8 || ed.length() != 8) return false;
                return s.compareTo(todayStr) <= 0 && ed.compareTo(todayStr) >= 0;
            })
            .sorted(Comparator.comparing(CultureItem::getStartDate))
            .collect(Collectors.toList());
    }

    /**
     * 카테고리, 지역, 키워드, 페이지네이션 적용한 리스트 (전국 페이지용).
     */
    public PagedResult list(
        String category,
        String area,
        String keyword,
        int page,
        int size
    ) {
        String cat = category == null ? "" : category.trim();
        String ar = area == null ? "" : area.trim();
        String kw = keyword == null ? "" : keyword.trim();

        List<CultureItem> filtered = items.stream()
            .filter(e -> cat.isEmpty() ||
                (e.getRealmName() != null && e.getRealmName().contains(cat)))
            .filter(e -> ar.isEmpty() ||
                (e.getArea() != null && e.getArea().contains(ar)))
            .filter(e -> kw.isEmpty() ||
                (e.getTitle() != null && e.getTitle().contains(kw)))
            .sorted(Comparator.comparing(CultureItem::getStartDate).reversed())
            .collect(Collectors.toList());

        int total = filtered.size();
        int fromIndex = Math.max(0, page * size);
        int toIndex = Math.min(total, fromIndex + size);

        List<CultureItem> pageContent =
            (fromIndex >= total) ? Collections.emptyList() : filtered.subList(fromIndex, toIndex);

        PagedResult result = new PagedResult();
        result.setContent(pageContent);
        result.setPage(page);
        result.setSize(size);
        result.setTotalElements(total);
        result.setTotalPages((int) Math.ceil(total / (double) size));

        return result;
    }

    /**
     * seq 로 한 건 찾기 (상세용).
     */
    public CultureItem getBySeq(Long seq) {
        if (seq == null) return null;
        return items.stream()
            .filter(e -> seq.equals(e.getSeq()))
            .findFirst()
            .orElse(null);
    }

    /**
     * 내 주변 radiusMeters(m) 이내 문화 정보.
     */
    public List<CultureItem> listNearby(double lat, double lng, int radiusMeters) {
        return items.stream()
            .filter(e -> e.getLat() != null && e.getLng() != null)
            .filter(e -> distanceInMeters(lat, lng, e.getLat(), e.getLng()) <= radiusMeters)
            .sorted(Comparator.comparing(CultureItem::getStartDate))
            .collect(Collectors.toList());
    }

    // Haversine 거리 (m 단위)
    private double distanceInMeters(double lat1, double lng1, double lat2, double lng2) {
        double R = 6371000.0; // 지구 반지름 (m)
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                    Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    // 간단한 페이지 응답 DTO
    public static class PagedResult {
        private List<CultureItem> content;
        private int page;
        private int size;
        private int totalPages;
        private int totalElements;

        public List<CultureItem> getContent() { return content; }
        public void setContent(List<CultureItem> content) { this.content = content; }

        public int getPage() { return page; }
        public void setPage(int page) { this.page = page; }

        public int getSize() { return size; }
        public void setSize(int size) { this.size = size; }

        public int getTotalPages() { return totalPages; }
        public void setTotalPages(int totalPages) { this.totalPages = totalPages; }

        public int getTotalElements() { return totalElements; }
        public void setTotalElements(int totalElements) { this.totalElements = totalElements; }
    }
}
