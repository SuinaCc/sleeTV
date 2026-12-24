package android.app;

import android.content.ComponentName;
import android.view.Window;
import android.view.WindowManager;

/** Minimal Activity shim for headless JVM execution. */
public class Activity extends android.content.ContextWrapper {
    public Activity() {}
    public void finish() {}
    public ComponentName getComponentName() {
        return new ComponentName("com.sleettv.spiderhost", "com.sleettv.spiderhost.MainActivity");
    }
    public Object getSystemService(String name) { return super.getSystemService(name); }
    public Window getWindow() { return new Window(); }
    public WindowManager getWindowManager() { return new WindowManager(); }
    public void requestPermissions(String[] p, int code) {}
    public void runOnUiThread(Runnable r) { if (r != null) r.run(); }
    public void startActivity(android.content.Intent i) {}
}
