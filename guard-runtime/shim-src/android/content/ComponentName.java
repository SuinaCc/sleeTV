package android.content;

public class ComponentName {
    public ComponentName(String pkg, String cls) {}
    public ComponentName(Context ctx, Class<?> cls) {}
    public String getPackageName() { return ""; }
    public String getClassName() { return ""; }
}
