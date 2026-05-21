package com.raisetech.taskmanagement.request;

import java.util.List;

public class ReorderTasksRequest {

    private List<Item> items;

    public List<Item> getItems() { return items; }
    public void setItems(List<Item> items) { this.items = items; }

    public static class Item {
        private Long id;
        private Integer position;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public Integer getPosition() { return position; }
        public void setPosition(Integer position) { this.position = position; }
    }
}
