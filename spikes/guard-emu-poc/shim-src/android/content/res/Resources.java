package android.content.res;

public class Resources {
    public String getString(int id) { return ""; }
    public DisplayMetrics getDisplayMetrics()  { return new DisplayMetrics(); }
    public Configuration getConfiguration() { return new Configuration(); }
    public static class DisplayMetrics {
        public int widthPixels = 1920, heightPixels = 1080;
        public float density = 1f, scaledDensity = 1f, xdpi = 160f, ydpi = 160f;
        public int densityDpi = 160;
    }
}
