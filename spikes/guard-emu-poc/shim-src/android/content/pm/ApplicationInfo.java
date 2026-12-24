package android.content.pm;

public class ApplicationInfo {
    public String packageName = "com.sleettv.spiderhost";
    public String sourceDir = "";
    public String publicSourceDir = "";
    public String dataDir = "";
    public String nativeLibraryDir = "";
    public String[] splitSourceDirs;
    public int flags;
    public int targetSdkVersion = 33;
    public int minSdkVersion = 21;
    public String loadLabel(android.content.pm.PackageManager pm) { return "SleeTV"; }
}
