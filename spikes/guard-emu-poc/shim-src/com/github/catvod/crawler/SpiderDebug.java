package com.github.catvod.crawler;

import android.util.Log;

public class SpiderDebug {
    private static final String TAG = "SpiderDebug";
    public static void log(String msg) { System.out.println("[spider] " + msg); }
    public static void log(String tag, String msg) { System.out.println("[spider:" + tag + "] " + msg); }
    public static void log(Throwable e) { System.out.println("[spider] " + e); if (System.getProperty("sleetv.debug") != null) e.printStackTrace(System.out); }
    public static void log(String tag, Throwable e) { System.out.println("[spider:" + tag + "] " + e); if (System.getProperty("sleetv.debug") != null) e.printStackTrace(System.out); }
    public static void log(String tag, String msg, Throwable e) { System.out.println("[spider:" + tag + "] " + msg + " " + e); }
    public static void logE(String msg) { log(msg); }
    public static void logD(String msg) { log(msg); }
}
