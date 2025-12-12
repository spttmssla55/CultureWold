package com.example.backend.dto;

import jakarta.xml.bind.annotation.*;
import java.util.List;

@XmlRootElement(name = "response")
@XmlAccessorType(XmlAccessType.FIELD)
public class CultureXmlResponse {

    private Header header;
    private Body body;

    @XmlAccessorType(XmlAccessType.FIELD)
    public static class Header {
        private String resultCode;
        private String resultMsg;

        public String getResultCode() { return resultCode; }
        public void setResultCode(String resultCode) { this.resultCode = resultCode; }
        public String getResultMsg() { return resultMsg; }
        public void setResultMsg(String resultMsg) { this.resultMsg = resultMsg; }
    }

    @XmlAccessorType(XmlAccessType.FIELD)
    public static class Body {

        private int totalCount;

        @XmlElement(name = "PageNo")
        private int pageNo;

        @XmlElement(name = "numOfrows")
        private int numOfRows;

        @XmlElementWrapper(name = "items")
        @XmlElement(name = "item")
        private List<Item> items;

        public int getTotalCount() { return totalCount; }
        public void setTotalCount(int totalCount) { this.totalCount = totalCount; }
        public int getPageNo() { return pageNo; }
        public void setPageNo(int pageNo) { this.pageNo = pageNo; }
        public int getNumOfRows() { return numOfRows; }
        public void setNumOfRows(int numOfRows) { this.numOfRows = numOfRows; }
        public List<Item> getItems() { return items; }
        public void setItems(List<Item> items) { this.items = items; }
    }

    @XmlAccessorType(XmlAccessType.FIELD)
    public static class Item {

        private String serviceName;
        private Long seq;
        private String title;
        private String startDate;
        private String endDate;
        private String place;
        private String realmName;
        private String area;
        private String sigungu;
        private String thumbnail;
        private String gpsX;
        private String gpsY;

        public String getServiceName() { return serviceName; }
        public void setServiceName(String serviceName) { this.serviceName = serviceName; }
        public Long getSeq() { return seq; }
        public void setSeq(Long seq) { this.seq = seq; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getStartDate() { return startDate; }
        public void setStartDate(String startDate) { this.startDate = startDate; }
        public String getEndDate() { return endDate; }
        public void setEndDate(String endDate) { this.endDate = endDate; }
        public String getPlace() { return place; }
        public void setPlace(String place) { this.place = place; }
        public String getRealmName() { return realmName; }
        public void setRealmName(String realmName) { this.realmName = realmName; }
        public String getArea() { return area; }
        public void setArea(String area) { this.area = area; }
        public String getSigungu() { return sigungu; }
        public void setSigungu(String sigungu) { this.sigungu = sigungu; }
        public String getThumbnail() { return thumbnail; }
        public void setThumbnail(String thumbnail) { this.thumbnail = thumbnail; }
        public String getGpsX() { return gpsX; }
        public void setGpsX(String gpsX) { this.gpsX = gpsX; }
        public String getGpsY() { return gpsY; }
        public void setGpsY(String gpsY) { this.gpsY = gpsY; }
    }

    public Header getHeader() { return header; }
    public void setHeader(Header header) { this.header = header; }
    public Body getBody() { return body; }
    public void setBody(Body body) { this.body = body; }
}
