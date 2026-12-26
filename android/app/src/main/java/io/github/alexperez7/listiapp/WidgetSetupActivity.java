package io.github.alexperez7.listiapp;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.TextView;

/** Vincula el widget con la cuenta y explica cómo poner el widget. */
public class WidgetSetupActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.screen);
        // Al girar la pantalla no se vuelve a preguntar por el mismo enlace ya usado.
        if (state == null) handle(getIntent());
        else showStatus();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handle(intent);
    }

    private void handle(Intent intent) {
        if (!Intent.ACTION_VIEW.equals(intent.getAction())) {
            showStatus();
            return;
        }
        Link link = Link.parse(intent.getData());
        if (link == null) {
            show(R.string.not_linked_title, R.string.bad_link);
            return;
        }
        show(R.string.confirm_title, R.string.confirm_help);
        button(R.id.primary, R.string.link, view -> connect(link));
    }

    private void connect(Link link) {
        new Store(this).saveLink(link);
        load();
    }

    private void load() {
        show(R.string.loading, R.string.app_name);
        new Thread(() -> {
            Sync.Result result = Sync.run(getApplicationContext());
            ListWidget.renderAll(getApplicationContext());
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                if (result == Sync.Result.FAILED) {
                    show(R.string.app_name, R.string.offline);
                    button(R.id.primary, R.string.retry, view -> load());
                } else showStatus();
            });
        }).start();
    }

    private void showStatus() {
        Store store = new Store(this);
        if (store.link() == null) {
            show(R.string.not_linked_title, R.string.not_linked_help);
            button(R.id.primary, R.string.open_listiapp, view -> startActivity(AppActivity.intent(this, null)));
            return;
        }
        show(R.string.linked_title, R.string.linked_help);
        AppWidgetManager manager = AppWidgetManager.getInstance(this);
        if (manager.isRequestPinAppWidgetSupported()) {
            button(R.id.primary, R.string.add_widget,
                view -> manager.requestPinAppWidget(new ComponentName(this, ListWidget.class), null, null));
        }
        button(R.id.secondary, R.string.unlink, view -> {
            store.unlink(false);
            ListWidget.renderAll(this);
            showStatus();
        });
    }

    private void show(int title, int text) {
        ((TextView) findViewById(R.id.screen_title)).setText(title);
        ((TextView) findViewById(R.id.screen_text)).setText(text);
        findViewById(R.id.primary).setVisibility(View.GONE);
        findViewById(R.id.secondary).setVisibility(View.GONE);
    }

    private void button(int id, int label, View.OnClickListener action) {
        Button button = findViewById(id);
        button.setText(label);
        button.setOnClickListener(action);
        button.setVisibility(View.VISIBLE);
    }
}
