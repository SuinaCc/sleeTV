package android.net;

import java.net.URLDecoder;
import java.util.LinkedHashMap;
import java.util.Map;

public class Uri {
    private final String raw;
    private final java.net.URI uri;
    private final Map<String, String> query;
    private Uri(String raw) {
        this.raw = raw;
        java.net.URI u = null;
        Map<String, String> q = new LinkedHashMap<>();
        try { u = new java.net.URI(raw); } catch (Exception ignored) {}
        if (u != null && u.getQuery() != null) {
            for (String kv : u.getQuery().split("&")) {
                int i = kv.indexOf('=');
                try {
                    if (i >= 0) q.put(URLDecoder.decode(kv.substring(0, i), "UTF-8"), URLDecoder.decode(kv.substring(i + 1), "UTF-8"));
                    else q.put(URLDecoder.decode(kv, "UTF-8"), "");
                } catch (Exception ignored) {}
            }
        }
        this.uri = u;
        this.query = q;
    }
    public static Uri parse(String s) { return new Uri(s); }
    public String getScheme() { return uri == null ? null : uri.getScheme(); }
    public String getHost() { return uri == null ? null : uri.getHost(); }
    public String getAuthority() { return uri == null ? null : uri.getAuthority(); }
    public String getPath() { return uri == null ? null : uri.getPath(); }
    public String getQuery() { return uri == null ? null : uri.getQuery(); }
    public String getQueryParameter(String key) { return query.get(key); }
    public String getFragment() { return uri == null ? null : uri.getFragment(); }
    public String getLastPathSegment() {
        String p = getPath();
        if (p == null) return null;
        int i = p.lastIndexOf('/');
        return i >= 0 ? p.substring(i + 1) : p;
    }
    public java.util.Set<String> getQueryParameterNames() { return query.keySet(); }
    @Override public String toString() { return raw; }
}
