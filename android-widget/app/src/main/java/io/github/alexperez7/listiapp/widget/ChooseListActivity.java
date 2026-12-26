package io.github.alexperez7.listiapp.widget;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.ListView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;

/** Se abre al poner el widget (o al reconfigurarlo) para elegir qué lista muestra. */
public class ChooseListActivity extends Activity {
    private int widgetId;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        widgetId = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        // Si la persona sale sin elegir, Android no agrega el widget.
        setResult(RESULT_CANCELED, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId));
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish();
            return;
        }
        setContentView(R.layout.screen);
        load();
    }

    private void load() {
        show(R.string.choose_list, R.string.loading);
        new Thread(() -> {
            Sync.Result result = Sync.run(getApplicationContext());
            runOnUiThread(() -> { if (!isFinishing() && !isDestroyed()) showLists(result); });
        }).start();
    }

    private void showLists(Sync.Result result) {
        if (result == Sync.Result.NOT_LINKED) {
            show(R.string.not_linked_title, R.string.not_linked_help);
            return;
        }
        List<ShoppingList> lists = new Store(this).lists();
        if (lists.isEmpty()) {
            show(R.string.choose_list, result == Sync.Result.FAILED ? R.string.offline : R.string.no_lists);
            Button retry = findViewById(R.id.primary);
            retry.setText(R.string.retry);
            retry.setOnClickListener(view -> load());
            retry.setVisibility(View.VISIBLE);
            return;
        }
        show(R.string.choose_list, R.string.widget_description);
        List<String> names = new ArrayList<>();
        for (ShoppingList list : lists) {
            int count = list.pending.size();
            names.add(list.name + "\n" + getResources().getQuantityString(R.plurals.pending, count, count));
        }
        ListView choices = findViewById(R.id.choices);
        choices.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, names));
        choices.setOnItemClickListener((parent, view, position, id) -> choose(lists.get(position)));
    }

    private void choose(ShoppingList list) {
        new Store(this).assign(widgetId, list.id);
        ListWidget.render(this, new int[] {widgetId});
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId));
        finish();
    }

    private void show(int title, int text) {
        ((TextView) findViewById(R.id.screen_title)).setText(title);
        ((TextView) findViewById(R.id.screen_text)).setText(text);
        findViewById(R.id.primary).setVisibility(View.GONE);
    }
}
