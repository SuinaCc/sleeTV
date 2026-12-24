package android.os;

import java.io.File;

public class Environment {
    public static String getExternalStorageState() { return "mounted"; }
    public static File getExternalStorageDirectory() { return new File(System.getProperty("sleetv.poc.ext", System.getProperty("java.io.tmpdir"))); }
    public static File getExternalStoragePublicDirectory(String type) { return new File(getExternalStorageDirectory(), type); }
    public static File getDataDirectory() { return new File(System.getProperty("java.io.tmpdir")); }
    public static File getDownloadCacheDirectory() { return new File(System.getProperty("java.io.tmpdir")); }
    public static File getRootDirectory() { return new File("/"); }
}
