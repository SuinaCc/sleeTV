package android.content.pm;

public class PackageManager {
    public static final int GET_SIGNATURES = 0x40;
    public static final int GET_SIGNING_CERTIFICATES = 0x08000000;
    public static final int GET_META_DATA = 0x80;
    public static final int GET_PERMISSIONS = 0x1000;
    public PackageInfo getPackageInfo(String pkg, int flags) throws NameNotFoundException {
        PackageInfo pi = new PackageInfo();
        pi.packageName = pkg;
        return pi;
    }
    public ApplicationInfo getApplicationInfo(String pkg, int flags) throws NameNotFoundException { return new ApplicationInfo(); }
    public String[] getPackagesForUid(int uid) { return new String[0]; }
    public static class NameNotFoundException extends Exception {
        public NameNotFoundException() {}
        public NameNotFoundException(String msg) { super(msg); }
    }
}
