package com.github.catvod.crawler;

import android.content.Context;
import okhttp3.Dns;
import okhttp3.OkHttpClient;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;

/**
 * Minimal CatVod / TVBox spider base class.
 *
 * The signatures below mirror the TVBox "影视仓" spider SDK (the variant whose
 * Spider class also exposes action(String)); third-party spider jars compiled
 * against that SDK link against this class from the host app class loader.
 */
public class Spider {

    /** Shared empty JSON object, used by spiders built on the TVBox SDK. */
    public static org.json.JSONObject empty = new org.json.JSONObject();

    /** Lazily created shared OkHttpClient, mirroring the CatVod SDK helper used by spiders. */
    private static volatile OkHttpClient sClient;

    public static OkHttpClient client() {
        OkHttpClient c = sClient;
        if (c == null) {
            synchronized (Spider.class) {
                c = sClient;
                if (c == null) {
                    OkHttpClient.Builder b = new OkHttpClient.Builder()
                            .connectTimeout(20, TimeUnit.SECONDS)
                            .readTimeout(20, TimeUnit.SECONDS)
                            .writeTimeout(20, TimeUnit.SECONDS)
                            .dns(safeDns());
                    if (Boolean.getBoolean("sleetv.httplog")) {
                        b.addInterceptor(chain -> {
                            okhttp3.Request rq = chain.request();
                            System.out.println("[http] -> " + rq.method() + " " + rq.url());
                            try {
                                okhttp3.Response rs = chain.proceed(rq);
                                System.out.println("[http] <- " + rs.code() + " " + rq.url() + " len=" + (rs.body() == null ? -1 : rs.body().contentLength()));
                                return rs;
                            } catch (Throwable t) {
                                System.out.println("[http] !! " + rq.url() + " : " + t);
                                throw t;
                            }
                        });
                    }
                    c = b.build();
                    sClient = c;
                }
            }
        }
        return c;
    }

    public static Dns safeDns() {
        return Dns.SYSTEM;
    }

    /** Some SDK variants expose a shared spider instance; not used by the Guard plugins. */
    public static Spider get() {
        return null;
    }

    public void init(Context context) throws Exception {
    }

    public void init(Context context, String extend) throws Exception {
        init(context);
    }

    public void init(Context context, String extend, String siteKey) throws Exception {
        init(context, extend);
    }

    public String homeContent(boolean filter) throws Exception {
        return "";
    }

    public String homeVideoContent() throws Exception {
        return "";
    }

    public String categoryContent(String tid, String pg, boolean filter, HashMap<String, String> extend) throws Exception {
        return "";
    }

    public String detailContent(List<String> ids) throws Exception {
        return "";
    }

    public String searchContent(String key, boolean quick) throws Exception {
        return "";
    }

    public String searchContent(String key, boolean quick, String pg) throws Exception {
        return "";
    }

    public String playerContent(String flag, String id, List<String> vipFlags) throws Exception {
        return "";
    }

    public String action(String action) throws Exception {
        return "";
    }

    public String liveContent(String url) throws Exception {
        return "";
    }

    public String timelineContent() throws Exception {
        return "";
    }

    public boolean manualVideoCheck() throws Exception {
        return false;
    }

    public boolean isVideoFormat(String url) throws Exception {
        return false;
    }

    public Object proxy(Map<String, String> params) throws Exception {
        return null;
    }

    public void destroy() throws Exception {
    }
}
