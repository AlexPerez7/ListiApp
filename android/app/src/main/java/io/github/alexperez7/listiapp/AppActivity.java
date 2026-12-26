package io.github.alexperez7.listiapp;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * ListiApp a pantalla completa (Trusted Web Activity): abre la web publicada con el
 * navegador del teléfono, que aporta la sesión, el modo sin conexión y las actualizaciones.
 */
public class AppActivity extends LauncherActivity {
    /** Abre la app, en una lista si se indica cuál. */
    static Intent intent(Context context, String listId) {
        Intent intent = new Intent(context, AppActivity.class);
        if (listId == null) return intent;
        return intent.setAction(Intent.ACTION_VIEW)
            .setData(Uri.parse(context.getString(R.string.app_url) + "#/lista/" + Uri.encode(listId)));
    }
}
