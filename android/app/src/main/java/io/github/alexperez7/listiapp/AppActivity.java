package io.github.alexperez7.listiapp;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * ListiApp a pantalla completa (Trusted Web Activity): abre la web publicada con el
 * navegador del teléfono, que aporta la sesión, el modo sin conexión y las actualizaciones.
 */
public class AppActivity extends LauncherActivity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Por si el widget quedó sin dibujar (p. ej. tras actualizar la app).
        ListWidget.renderAll(this);
    }

    /** La web usa la versión para avisar cuando hay un APK más nuevo. */
    @Override
    protected Uri getLaunchingUrl() {
        return withVersion(this, super.getLaunchingUrl());
    }

    static Uri withVersion(Context context, Uri url) {
        try {
            String version = context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
            return url.buildUpon().appendQueryParameter("apk", version).build();
        } catch (PackageManager.NameNotFoundException error) {
            return url;
        }
    }

    /** Abre la app, en una lista si se indica cuál. */
    static Intent intent(Context context, String listId) {
        Intent intent = new Intent(context, AppActivity.class);
        if (listId == null) return intent;
        return intent.setAction(Intent.ACTION_VIEW)
            .setData(Uri.parse(context.getString(R.string.app_url) + "#/lista/" + Uri.encode(listId)));
    }
}
