package io.github.alexperez7.listiapp.widget;

import android.net.Uri;

/** Datos que entrega ListiApp al vincular: código de solo lectura y a dónde conectarse. */
final class Link {
    final String token;
    final String api;
    final String key;
    final String app;

    Link(String token, String api, String key, String app) {
        this.token = token;
        this.api = api;
        this.key = key;
        this.app = app;
    }

    /** null si el enlace no viene de ListiApp: cualquier página puede intentar abrir uno. */
    static Link parse(Uri uri) {
        if (uri == null || !"listiapp-widget".equals(uri.getScheme()) || !"vincular".equals(uri.getHost())) return null;
        String token = uri.getQueryParameter("token");
        String api = uri.getQueryParameter("api");
        String key = uri.getQueryParameter("key");
        String app = uri.getQueryParameter("app");
        if (token == null || !token.matches("[0-9a-f]{64}") || key == null || key.isEmpty()) return null;
        Uri server = httpsUri(api);
        if (server == null || !server.getHost().endsWith(".supabase.co") || httpsUri(app) == null) return null;
        return new Link(token, "https://" + server.getHost(), key, app);
    }

    private static Uri httpsUri(String value) {
        if (value == null) return null;
        Uri uri = Uri.parse(value);
        return "https".equals(uri.getScheme()) && uri.getHost() != null && uri.getUserInfo() == null ? uri : null;
    }
}
