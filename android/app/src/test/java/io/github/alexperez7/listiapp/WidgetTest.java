package io.github.alexperez7.listiapp;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.TextView;
import com.google.androidbrowserhelper.trusted.FocusActivity;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAppWidgetManager;
import org.robolectric.util.ReflectionHelpers;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {26, 34})
public class WidgetTest {
    private static final String TOKEN = "ab".repeat(32);
    // Respuesta real de widget_lists.
    private static final String LISTS = "[{\"id\": \"l1\", \"done\": 1, \"name\": \"Súper\", \"total\": 3, \"items\": ["
        + "{\"name\": \"Pan\", \"quantity\": \"2 kg\"}, {\"name\": \"Leche\", \"quantity\": null}]},"
        + "{\"id\": \"l2\", \"done\": 2, \"name\": \"Feria\", \"total\": 2, \"items\": []}]";

    private Context context;
    private Store store;

    @Before
    public void setUp() {
        context = RuntimeEnvironment.getApplication();
        store = new Store(context);
    }

    private static Uri uri(String token, String api) {
        return new Uri.Builder().scheme("listiapp-widget").authority("vincular").appendQueryParameter("token", token)
            .appendQueryParameter("api", api).appendQueryParameter("key", "sb_publishable_x").build();
    }

    private static Uri valid() {
        return uri(TOKEN, "https://abc.supabase.co");
    }

    private View widget(int id) {
        return ListWidget.views(context, id).apply(context, new FrameLayout(context));
    }

    private static String text(View root, int id) {
        return ((TextView) root.findViewById(id)).getText().toString();
    }

    @Test
    public void laDireccionInicialInformaLaVersion() {
        Uri url = AppActivity.withVersion(context, Uri.parse("https://ejemplo.invalid/ListiApp/?title=a#/lista/1"));
        String version = url.getQueryParameter("apk");
        assertNotNull(version);
        assertEquals("a", url.getQueryParameter("title"));
        assertEquals("/lista/1", url.getFragment());
    }

    @Test
    public void soloAceptaEnlacesDeListiApp() {
        assertEquals(TOKEN, Link.parse(valid()).token);
        assertNull(Link.parse(null));
        assertNull(Link.parse(uri("corto", "https://abc.supabase.co")));
        assertNull(Link.parse(uri(TOKEN, "http://abc.supabase.co")));
        assertNull(Link.parse(uri(TOKEN, "https://abc.supabase.co.malo.com")));
        assertNull(Link.parse(uri(TOKEN, "https://malo.com/.supabase.co")));
    }

    @Test
    public void vincularPideConfirmacion() {
        Intent intent = new Intent(Intent.ACTION_VIEW, valid());
        WidgetSetupActivity activity = Robolectric.buildActivity(WidgetSetupActivity.class, intent).setup().get();
        assertNull(store.link());
        assertEquals("¿Vincular el widget?", text(activity.getWindow().getDecorView(), R.id.screen_title));
        assertEquals(View.VISIBLE, activity.findViewById(R.id.primary).getVisibility());
    }

    @Test
    public void muestraLosPendientesDeLaListaElegida() {
        store.saveLink(Link.parse(valid()));
        store.saveLists(LISTS);
        store.assign(7, "l1");
        View root = widget(7);
        assertEquals("Súper", text(root, R.id.title));
        assertTrue(text(root, R.id.status).startsWith("Actualizado"));
        assertEquals(View.VISIBLE, root.findViewById(R.id.items).getVisibility());

        ItemsService.Factory rows = new ItemsService.Factory(context, 7);
        rows.onDataSetChanged();
        assertEquals(2, rows.getCount());
        View pan = rows.getViewAt(0).apply(context, new FrameLayout(context));
        assertEquals("Pan", text(pan, R.id.name));
        assertEquals("2 kg", text(pan, R.id.quantity));
        View leche = rows.getViewAt(1).apply(context, new FrameLayout(context));
        assertEquals("Leche", text(leche, R.id.name));
        assertEquals(View.GONE, leche.findViewById(R.id.quantity).getVisibility());
        rows.getViewAt(9);
    }

    @Test
    public void explicaCadaEstadoSinPendientes() {
        assertEquals("Falta vincular tu cuenta", text(widget(1), R.id.message));
        store.saveLink(Link.parse(valid()));
        store.saveLists(LISTS);
        assertTrue(text(widget(1), R.id.message).contains("elegir una lista"));
        store.assign(1, "l2");
        assertEquals("¡Todo comprado!", text(widget(1), R.id.message));
        store.assign(1, "eliminada");
        assertTrue(text(widget(1), R.id.message).contains("elegir otra"));
        store.markStale();
        assertTrue(text(widget(1), R.id.status).startsWith("Sin conexión"));
        store.unlink(true);
        assertTrue(text(widget(1), R.id.message).contains("ya no está vinculado"));
        assertTrue(store.lists().isEmpty());
    }

    @Test
    public void permiteCambiarDeListaDesdeElWidget() {
        assertEquals(View.GONE, widget(7).findViewById(R.id.change).getVisibility());
        store.saveLink(Link.parse(valid()));
        store.saveLists(LISTS);
        store.assign(7, "l1");
        View change = widget(7).findViewById(R.id.change);
        assertEquals(View.VISIBLE, change.getVisibility());
        change.performClick();
        Intent opened = shadowOf(RuntimeEnvironment.getApplication()).getNextStartedActivity();
        assertEquals(ChooseListActivity.class.getName(), opened.getComponent().getClassName());
        assertEquals(7, opened.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0));
    }

    @Test
    public void seRedibujaAlActualizarLaApp() {
        ShadowAppWidgetManager widgets = shadowOf(AppWidgetManager.getInstance(context));
        int id = widgets.createWidget(ListWidget.class, R.layout.widget);
        store.saveLink(Link.parse(valid()));
        store.saveLists(LISTS);
        store.assign(id, "l1");
        new ListWidget().onReceive(context, new Intent(Intent.ACTION_MY_PACKAGE_REPLACED));
        assertEquals("Súper", text(widgets.getViewFor(id), R.id.title));
    }

    @Test
    public void tocarAbreLaListaEnListiApp() {
        Intent list = AppActivity.intent(context, "l1");
        assertEquals("https://alexperez7.github.io/ListiApp/#/lista/l1", list.getDataString());
        assertEquals(AppActivity.class.getName(), list.getComponent().getClassName());
        assertNull(AppActivity.intent(context, null).getData());
    }

    @Test
    public void salirSinElegirNoAgregaElWidget() {
        Intent intent = new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 3);
        ChooseListActivity activity = Robolectric.buildActivity(ChooseListActivity.class, intent).setup().get();
        assertEquals(Activity.RESULT_CANCELED, shadowOf(activity).getResultCode());
        assertTrue(Robolectric.buildActivity(ChooseListActivity.class, new Intent()).create().get().isFinishing());
    }

    private static Uri launchingUrl(Intent intent) {
        AppActivity activity = Robolectric.buildActivity(AppActivity.class,
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)).create().get();
        return ReflectionHelpers.callInstanceMethod(LauncherActivity.class, activity, "getLaunchingUrl");
    }

    @Test
    public void laAppSoloAbreDireccionesDeSuSitio() {
        String home = "https://alexperez7.github.io/ListiApp/";
        String opened = home + "?apk=" + versionName();
        assertEquals(opened, launchingUrl(new Intent(Intent.ACTION_MAIN)).toString());
        assertEquals(opened + "#/lista/l1", launchingUrl(AppActivity.intent(context, "l1")).toString());
        assertEquals(opened + "#/invitacion/x", launchingUrl(new Intent(Intent.ACTION_VIEW, Uri.parse(home + "#/invitacion/x"))).toString());
        // En depuración la librería lanza un error; en la versión publicada abre la página principal.
        assertThrows(SecurityException.class,
            () -> launchingUrl(new Intent(Intent.ACTION_VIEW, Uri.parse("https://malo.com/ListiApp/"))));
    }

    private String versionName() {
        try {
            return context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException error) {
            throw new AssertionError(error);
        }
    }

    /** El simulador no lo exige, pero en un teléfono la app se cierra al abrirse si falta. */
    @Test
    public void declaraLasPantallasQueNecesitaLaLibreria() throws Exception {
        for (Class<?> activity : new Class<?>[] {ManageDataLauncherActivity.class, FocusActivity.class}) {
            assertNotNull(context.getPackageManager().getActivityInfo(new ComponentName(context, activity), 0));
        }
    }
}
