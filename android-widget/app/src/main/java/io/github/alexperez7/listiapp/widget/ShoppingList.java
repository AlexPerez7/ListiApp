package io.github.alexperez7.listiapp.widget;

import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Una lista tal como la entrega la función {@code widget_lists} de Supabase. */
final class ShoppingList {
    static final class Item {
        final String name;
        final String quantity;

        Item(String name, String quantity) {
            this.name = name;
            this.quantity = quantity;
        }
    }

    final String id;
    final String name;
    final int total;
    final List<Item> pending;

    private ShoppingList(String id, String name, int total, List<Item> pending) {
        this.id = id;
        this.name = name;
        this.total = total;
        this.pending = pending;
    }

    static List<ShoppingList> parse(String json) throws JSONException {
        JSONArray rows = new JSONArray(json);
        List<ShoppingList> lists = new ArrayList<>();
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.getJSONObject(i);
            JSONArray items = row.getJSONArray("items");
            List<Item> pending = new ArrayList<>();
            for (int j = 0; j < items.length(); j++) {
                JSONObject item = items.getJSONObject(j);
                pending.add(new Item(item.getString("name"), item.isNull("quantity") ? "" : item.getString("quantity")));
            }
            lists.add(new ShoppingList(row.getString("id"), row.getString("name"), row.getInt("total"), pending));
        }
        return lists;
    }
}
