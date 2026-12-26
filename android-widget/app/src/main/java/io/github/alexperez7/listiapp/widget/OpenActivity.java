package io.github.alexperez7.listiapp.widget;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** Abre ListiApp (la PWA instalada, o el navegador) en la lista tocada. */
public class OpenActivity extends Activity {
    static final String EXTRA_LIST = "list";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        open(this, getIntent().getStringExtra(EXTRA_LIST));
        finish();
    }

    static void open(Context context, String listId) {
        Link link = new Store(context).link();
        if (link == null) return;
        String url = listId == null ? link.app : link.app + "#/lista/" + Uri.encode(listId);
        try {
            context.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            // Sin navegador no hay dónde abrirla.
        }
    }
}
