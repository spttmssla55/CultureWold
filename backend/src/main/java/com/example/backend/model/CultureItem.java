package com.example.backend.model;

public class CultureItem {

    private Long seq;
    private String title;
    private String place;
    private String area;
    private String sigungu;
    private String startDate;
    private String endDate;
    private String thumbnail;
    private String realmName;

    private Double lat;
    private Double lng;


    public Double getLat() { return lat; }
    public void setLat(Double lat) { this.lat = lat; }

    public Double getLng() { return lng; }
    public void setLng(Double lng) { this.lng = lng; }

    public Long getSeq() { return seq; }
    public void setSeq(Long seq) { this.seq = seq; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getPlace() { return place; }
    public void setPlace(String place) { this.place = place; }

    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }

    public String getSigungu() { return sigungu; }
    public void setSigungu(String sigungu) { this.sigungu = sigungu; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }

    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }

    public String getThumbnail() { return thumbnail; }
    public void setThumbnail(String thumbnail) { this.thumbnail = thumbnail; }

    public String getRealmName() { return realmName; }
    public void setRealmName(String realmName) { this.realmName = realmName; }
}
