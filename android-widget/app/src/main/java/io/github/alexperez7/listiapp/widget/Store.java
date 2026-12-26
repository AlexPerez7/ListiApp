package io.github.alexperez7.listiapp.widget;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Collections;
import java.util.List;
import org.json.JSONException;

/** Datos en el teléfono: vínculo, última copia de las listas y lista de cada widget. */
final class Store {
    private static final String TOKEN = "token", API = "api", KEY = "key", APP = "app";
    private static final String LISTS = "lists", UPDATED = "updated", STALE = "stale", REVOKED = "revoked";

    private final SharedPreferences prefs;

    Store(Context context) {
        prefs = context.getApplicationContext().getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    Link link() {
        String token = prefs.getString(TOKEN, null);
        return token == null ? null
            : new Link(token, prefs.getString(API, ""), prefs.getString(KEY, ""), prefs.getString(APP, ""));
    }

    void saveLink(Link link) {
        prefs.edit().putString(TOKEN, link.token).putString(API, link.api).putString(KEY, link.key).putString(APP, link.app)
            .remove(LISTS).remove(UPDATED).remove(STALE).remove(REVOKED).apply();
    }

    /** Conserva qué lista muestra cada widget, por si se vuelve a vincular. */
    void unlink(boolean revoked) {
        prefs.edit().remove(TOKEN).remove(API).remove(KEY).remove(APP).remove(LISTS).remove(UPDATED).remove(STALE)
            .putBoolean(REVOKED, revoked).apply();
    }

    boolean revoked() {
        return prefs.getBoolean(REVOKED, false);
    }

    void saveLists(String json) {
        prefs.edit().putString(LISTS, json).putLong(UPDATED, System.currentTimeMillis()).putBoolean(STALE, false).apply();
    }

    /** La última lectura falló: se sigue mostrando la copia anterior. */
    void markStale() {
        prefs.edit().putBoolean(STALE, true).apply();
    }

    boolean stale() {
        return prefs.getBoolean(STALE, false);
    }

    long updatedAt() {
        return prefs.getLong(UPDATED, 0);
    }

    List<ShoppingList> lists() {
        try {
            return ShoppingList.parse(prefs.getString(LISTS, "[]"));
        } catch (JSONException e) {
            return Collections.emptyList();
        }
    }

    ShoppingList listFor(int widgetId) {
        String id = prefs.getString("widget-" + widgetId, null);
        for (ShoppingList list : lists()) if (list.id.equals(id)) return list;
        return null;
    }

    boolean hasChoice(int widgetId) {
        return prefs.contains("widget-" + widgetId);
    }

    void assign(int widgetId, String listId) {
        prefs.edit().putString("widget-" + widgetId, listId).apply();
    }

    void forget(int widgetId) {
        prefs.edit().remove("widget-" + widgetId).apply();
    }
}
