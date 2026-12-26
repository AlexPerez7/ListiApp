package io.github.alexperez7.listiapp;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import java.util.Collections;
import java.util.List;

/** Filas del widget. Lee siempre la copia guardada en el teléfono. */
public class ItemsService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new Factory(getApplicationContext(), intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0));
    }

    static final class Factory implements RemoteViewsFactory {
        private final Context context;
        private final int widgetId;
        private List<ShoppingList.Item> items = Collections.emptyList();

        Factory(Context context, int widgetId) {
            this.context = context;
            this.widgetId = widgetId;
        }

        @Override public void onCreate() {}
        @Override public void onDestroy() {}

        @Override
        public void onDataSetChanged() {
            ShoppingList list = new Store(context).listFor(widgetId);
            items = list == null ? Collections.emptyList() : list.pending;
        }

        @Override public int getCount() { return items.size(); }

        @Override
        public RemoteViews getViewAt(int position) {
            RemoteViews row = new RemoteViews(context.getPackageName(), R.layout.widget_item);
            if (position >= items.size()) return row;
            ShoppingList.Item item = items.get(position);
            row.setTextViewText(R.id.name, item.name);
            row.setTextViewText(R.id.quantity, item.quantity);
            row.setViewVisibility(R.id.quantity, item.quantity.isEmpty() ? View.GONE : View.VISIBLE);
            row.setOnClickFillInIntent(R.id.item, new Intent());
            return row;
        }

        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getViewTypeCount() { return 1; }
        @Override public long getItemId(int position) { return position; }
        @Override public boolean hasStableIds() { return false; }
    }
}
