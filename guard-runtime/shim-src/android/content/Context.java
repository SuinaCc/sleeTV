package android.content;

import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.res.Resources;

import java.io.File;

public class Context {
    public Context getApplicationContext() { return this; }
    public File getCacheDir() { return dir("cache"); }
    public File getCodeCacheDir() { return dir("code_cache"); }
    public File getFilesDir() { return dir("files"); }
    public File getExternalCacheDir() { return dir("ext_cache"); }
    public File getExternalFilesDir(String type) { return type == null ? dir("ext_files") : new File(dir("ext_files"), type); }
    private static File dir(String n) {
        File f = new File(System.getProperty("sleetv.poc.data", System.getProperty("java.io.tmpdir")), n);
        f.mkdirs();
        return f;
    }
    public ClassLoader getClassLoader() { return getClass().getClassLoader(); }
    public ApplicationInfo getApplicationInfo() { return new ApplicationInfo(); }
    public String getPackageName() { return "com.sleettv.spiderhost"; }
    public PackageManager getPackageManager() { return new PackageManager(); }
    public Resources getResources() { return new Resources(); }
    public Object getSystemService(String name) {
        if ("wifi".equals(name)) return new android.net.wifi.WifiManager();
        if ("connectivity".equals(name)) return null;
        return null;
    }
    public SharedPreferences getSharedPreferences(String name, int mode) { return new MemoryPreferences(); }
    public android.os.Looper getMainLooper() { return android.os.Looper.getMainLooper(); }
    public void startActivity(Intent intent) {}
    public ComponentName startService(Intent intent) { return null; }
    public int checkSelfPermission(String permission) { return 0; }
    public String getString(int resId) { return ""; }
    public File getDatabasePath(String name) {
        File dir = new File(getFilesDir(), "databases");
        dir.mkdirs();
        return new File(dir, name);
    }
    public File getDir(String name, int mode) {
        File f = new File(System.getProperty("sleetv.poc.data", System.getProperty("java.io.tmpdir")), name);
        f.mkdirs();
        return f;
    }
    public File getFileStreamPath(String name) { return new File(getFilesDir(), name); }
    public String[] databaseList() { return new String[0]; }
}
