package android.webkit;

public interface WebResourceRequest {
    java.util.Map getRequestHeaders();
    android.net.Uri getUrl();
}
