package com.github.catvod.crawler;

import android.util.Log;

/**
 * CatVod / TVBox spider debug helper.
 *
 * Spider payloads compiled against the TVBox SDK call SpiderDebug.log(...)
 * from inside playerContent / detailContent; the host app must provide the
 * class or the spider throws NoClassDefFoundError.
 */
public class SpiderDebug {

    private static final String TAG = "SpiderDebug";

    public static void log(String msg) {
        try {
            Log.d(TAG, String.valueOf(msg));
        } catch (Throwable ignored) {
        }
    }

    public static void log(String tag, String msg) {
        try {
            Log.d(tag == null ? TAG : tag, String.valueOf(msg));
        } catch (Throwable ignored) {
        }
    }

    public static void log(Throwable e) {
        try {
            Log.e(TAG, String.valueOf(e), e);
        } catch (Throwable ignored) {
        }
    }

    public static void log(String tag, Throwable e) {
        try {
            Log.e(tag == null ? TAG : tag, String.valueOf(e), e);
        } catch (Throwable ignored) {
        }
    }

    public static void log(String tag, String msg, Throwable e) {
        try {
            Log.e(tag == null ? TAG : tag, msg + " " + e, e);
        } catch (Throwable ignored) {
        }
    }

    public static void logE(String msg) {
        log(msg);
    }

    public static void logD(String msg) {
        log(msg);
    }
}
