package io.github.alexperez7.listiapp;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.text.format.DateUtils;
import android.view.View;
import android.widget.RemoteViews;

public class ListWidget extends AppWidgetProvider {
    static final String ACTION_REFRESH = "io.github.alexperez7.listiapp.REFRESH";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        // Primero la copia guardada, para no dejar el widget en blanco mientras se lee.
        render(context, ids);
        refresh(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (ACTION_REFRESH.equals(intent.getAction())) refresh(context);
        else if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            // Al instalar una versión nueva el widget puede quedar en la plantilla inicial, sin botones.
            renderAll(context);
            refresh(context);
        } else super.onReceive(context, intent);
    }

    @Override
    public void onDeleted(Context context, int[] ids) {
        Store store = new Store(context);
        for (int id : ids) store.forget(id);
    }

    private void refresh(Context context) {
        PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                Sync.run(context);
                renderAll(context);
            } finally {
                if (pending != null) pending.finish();
            }
        }).start();
    }

    static void renderAll(Context context) {
        render(context, AppWidgetManager.getInstance(context).getAppWidgetIds(new ComponentName(context, ListWidget.class)));
    }

    @SuppressWarnings("deprecation") // El reemplazo exige Android 12.
    static void render(Context context, int[] ids) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (int id : ids) manager.updateAppWidget(id, views(context, id));
        manager.notifyAppWidgetViewDataChanged(ids, R.id.items);
    }

    @SuppressWarnings("deprecation")
    static RemoteViews views(Context context, int id) {
        Store store = new Store(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget);
        ShoppingList list = store.listFor(id);
        Intent refresh = new Intent(context, ListWidget.class).setAction(ACTION_REFRESH);
        views.setOnClickPendingIntent(R.id.refresh, PendingIntent.getBroadcast(context, 0, refresh, PendingIntent.FLAG_IMMUTABLE));

        if (store.link() == null) {
            message(views, context.getString(R.string.app_name), "",
                context.getString(store.revoked() ? R.string.revoked : R.string.not_linked_title),
                activity(context, id, new Intent(context, WidgetSetupActivity.class)));
            return views;
        }
        PendingIntent choose = activity(context, id, new Intent(context, ChooseListActivity.class)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
        views.setViewVisibility(R.id.change, View.VISIBLE);
        views.setOnClickPendingIntent(R.id.change, choose);
        String status = store.updatedAt() == 0 ? context.getString(store.stale() ? R.string.offline : R.string.loading)
            : context.getString(store.stale() ? R.string.stale_since : R.string.updated_at,
                DateUtils.formatDateTime(context, store.updatedAt(), DateUtils.isToday(store.updatedAt())
                    ? DateUtils.FORMAT_SHOW_TIME : DateUtils.FORMAT_SHOW_DATE | DateUtils.FORMAT_SHOW_TIME | DateUtils.FORMAT_ABBREV_ALL));
        if (list == null) {
            message(views, context.getString(R.string.app_name), status,
                !store.hasChoice(id) ? context.getString(R.string.tap_to_choose)
                    : store.updatedAt() == 0 ? "" : context.getString(R.string.list_gone),
                choose);
            return views;
        }
        Intent open = AppActivity.intent(context, list.id);
        if (list.pending.isEmpty()) {
            message(views, list.name, status, context.getString(list.total == 0 ? R.string.list_empty : R.string.list_done),
                activity(context, id, open));
            return views;
        }
        views.setTextViewText(R.id.title, list.name);
        views.setTextViewText(R.id.status, status);
        views.setOnClickPendingIntent(R.id.header, activity(context, id, open));
        views.setViewVisibility(R.id.message, View.GONE);
        views.setViewVisibility(R.id.items, View.VISIBLE);
        Intent adapter = new Intent(context, ItemsService.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        // Android compara los intents sin mirar los extras: la URI los distingue.
        adapter.setData(Uri.parse(adapter.toUri(Intent.URI_INTENT_SCHEME)));
        views.setRemoteAdapter(R.id.items, adapter);
        views.setPendingIntentTemplate(R.id.items, activity(context, id, open));
        return views;
    }

    private static void message(RemoteViews views, String title, String status, String text, PendingIntent action) {
        views.setTextViewText(R.id.title, title);
        views.setTextViewText(R.id.status, status);
        views.setTextViewText(R.id.message, text);
        views.setViewVisibility(R.id.items, View.GONE);
        views.setViewVisibility(R.id.message, View.VISIBLE);
        views.setOnClickPendingIntent(R.id.message, action);
        views.setOnClickPendingIntent(R.id.header, action);
    }

    private static PendingIntent activity(Context context, int id, Intent intent) {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(context, id, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
