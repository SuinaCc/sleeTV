package android.content;

import android.content.pm.ApplicationInfo;

import java.io.File;

/** Minimal JVM stub that mirrors the android.content.Context surface used by the Guard shell. */
public class Context {
    public Context getApplicationContext() { return this; }

    public File getCacheDir() { return new File(System.getProperty("sleetv.poc.cache", System.getProperty("java.io.tmpdir"))); }

    public File getFilesDir() { return new File(System.getProperty("sleetv.poc.files", System.getProperty("java.io.tmpdir"))); }

    public ClassLoader getClassLoader() { return getClass().getClassLoader(); }

    public ApplicationInfo getApplicationInfo() { return new ApplicationInfo(); }

    public SharedPreferences getSharedPreferences(String name, int mode) { return new InMemoryPreferences(); }

    static class InMemoryPreferences implements SharedPreferences {
        @Override public SharedPreferences.Editor edit() { return new Editor() {
            @Override public Editor putInt(String k, int v) { return this; }
            @Override public Editor putLong(String k, long v) { return this; }
            @Override public boolean commit() { return true; }
        }; }
        @Override public int getInt(String k, int d) { return d; }
        @Override public long getLong(String k, long d) { return d; }
    }
}
