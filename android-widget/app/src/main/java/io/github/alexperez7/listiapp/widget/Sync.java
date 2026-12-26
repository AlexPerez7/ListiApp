package io.github.alexperez7.listiapp.widget;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

/** Lee las listas del servidor. Solo desde un hilo secundario. */
final class Sync {
    enum Result { OK, NOT_LINKED, FAILED }

    // Un widget tiene unos 10 segundos para terminar antes de que Android lo corte.
    private static final int TIMEOUT_MS = 4000;
    private static final int MAX_BYTES = 2 * 1024 * 1024;

    private Sync() {}

    static Result run(Context context) {
        Store store = new Store(context);
        Link link = store.link();
        if (link == null) return Result.NOT_LINKED;
        try {
            String body = request(link);
            // Se vinculó de nuevo o se desvinculó mientras se leía: esta respuesta ya no sirve.
            Link current = store.link();
            if (current == null) return Result.NOT_LINKED;
            if (!current.token.equals(link.token)) return Result.FAILED;
            if (body.trim().equals("null")) {
                store.unlink(true);
                return Result.NOT_LINKED;
            }
            ShoppingList.parse(body);
            store.saveLists(body);
            return Result.OK;
        } catch (IOException | JSONException e) {
            store.markStale();
            return Result.FAILED;
        }
    }

    private static String request(Link link) throws IOException, JSONException {
        HttpURLConnection connection = (HttpURLConnection) new URL(link.api + "/rest/v1/rpc/widget_lists").openConnection();
        try {
            connection.setConnectTimeout(TIMEOUT_MS);
            connection.setReadTimeout(TIMEOUT_MS);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestMethod("POST");
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("apikey", link.key);
            try (OutputStream out = connection.getOutputStream()) {
                out.write(new JSONObject().put("p_token", link.token).toString().getBytes(StandardCharsets.UTF_8));
            }
            if (connection.getResponseCode() != 200) throw new IOException("HTTP " + connection.getResponseCode());
            try (InputStream in = connection.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                for (int read; (read = in.read(buffer)) != -1; ) {
                    out.write(buffer, 0, read);
                    if (out.size() > MAX_BYTES) throw new IOException("Respuesta demasiado grande");
                }
                return new String(out.toByteArray(), StandardCharsets.UTF_8);
            }
        } finally {
            connection.disconnect();
        }
    }
}
