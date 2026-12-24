package android.content;

/** Minimal stub mirroring android.content.ContextWrapper. */
public class ContextWrapper extends Context {
    private final Context base;

    public ContextWrapper(Context base) { this.base = base; }

    public Context getBaseContext() { return base; }
}
