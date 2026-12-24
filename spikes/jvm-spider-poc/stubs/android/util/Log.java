package android.util;

/** Minimal stub mirroring android.util.Log. */
public class Log {
    public static int e(String tag, String msg) { System.err.println("[E/" + tag + "] " + msg); return 0; }
    public static int e(String tag, String msg, Throwable tr) { System.err.println("[E/" + tag + "] " + msg + " " + tr); return 0; }
    public static int i(String tag, String msg) { System.err.println("[I/" + tag + "] " + msg); return 0; }
    public static int w(String tag, String msg) { System.err.println("[W/" + tag + "] " + msg); return 0; }
    public static int w(String tag, String msg, Throwable tr) { System.err.println("[W/" + tag + "] " + msg + " " + tr); return 0; }
}
