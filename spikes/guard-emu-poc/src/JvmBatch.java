import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

/**
 * Batch harness: run every decrypted Guard spider on a plain JVM (no Android emulator, no unidbg)
 * and record home/category/detail/player/search stage results.
 *
 * Usage: JvmBatch <sites.jsonl> <results.jsonl> [perSiteTimeoutSec] [onlyKey]
 */
public class JvmBatch {
    static final Object LOCK = new Object();
    static android.app.Application app;

    public static void main(String[] args) throws Exception {
        String sitesPath = args.length > 0 ? args[0] : "work/sites_jvm.jsonl";
        String outPath = args.length > 1 ? args[1] : "work/jvm_batch_results.jsonl";
        int timeoutSec = args.length > 2 ? Integer.parseInt(args[2]) : 40;
        String onlyKey = args.length > 3 ? args[3] : null;

        app = new android.app.Application();
        try {
            Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
            io.getMethod("init", android.content.Context.class).invoke(null, app);
            System.out.println("[batch] InitOrigin.init ok");
        } catch (Throwable t) {
            System.out.println("[batch] InitOrigin.init failed: " + t);
        }
        try {
            Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
            io.getMethod("setClass", Class.class).invoke(null, com.github.catvod.spider.HideUtils.class);
            System.out.println("[batch] InitOrigin.i = HideUtils (" + com.github.catvod.spider.DexNativeBridge.status() + ")");
        } catch (Throwable t) {
            System.out.println("[batch] InitOrigin.setClass(DexNativeBridge) failed: " + t);
        }

        List<JSONObject> sites = new ArrayList<>();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(new FileInputStream(sitesPath), StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                JSONObject o = new JSONObject(line);
                if (onlyKey != null && !onlyKey.equals(o.optString("key"))) continue;
                sites.add(o);
            }
        }

        try (BufferedWriter bw = new BufferedWriter(new OutputStreamWriter(new FileOutputStream(outPath, true), StandardCharsets.UTF_8))) {
            for (JSONObject site : sites) {
                long t0 = System.currentTimeMillis();
                JSONObject result = runSite(site, timeoutSec);
                result.put("key", site.optString("key"));
                result.put("name", site.optString("name"));
                result.put("api", site.optString("api"));
                result.put("cls", site.isNull("cls") ? null : site.optString("cls"));
                result.put("elapsed_ms", System.currentTimeMillis() - t0);
                String line = result.toString();
                bw.write(line);
                bw.newLine();
                bw.flush();
                System.out.println("[batch] " + result.optString("key") + " -> " + summarize(result));
            }
        }
        System.out.println("[batch] done");
        System.exit(0);
    }

    static String summarize(JSONObject r) {
        StringBuilder sb = new StringBuilder();
        sb.append("home=").append(r.opt("home"));
        sb.append(" cat=").append(r.opt("category"));
        sb.append(" detail=").append(r.opt("detail"));
        sb.append(" play=").append(r.opt("player"));
        if (r.has("search")) sb.append(" search=").append(r.opt("search"));
        if (r.has("error")) sb.append(" err=").append(r.opt("error"));
        return sb.toString();
    }

    static JSONObject runSite(JSONObject site, int timeoutSec) {
        JSONObject res = new JSONObject();
        String clsName = site.isNull("cls") ? null : site.optString("cls");
        if (clsName == null || clsName.isEmpty()) {
            res.put("init", "class_not_found");
            return res;
        }
        ExecutorService ex = Executors.newSingleThreadExecutor(r -> {
            Thread t = new Thread(r, "spider-" + site.optString("key"));
            t.setDaemon(true);
            return t;
        });
        Callable<JSONObject> task = () -> runOne(site);
        Future<JSONObject> f = ex.submit(task);
        try {
            JSONObject r = f.get(timeoutSec, TimeUnit.SECONDS);
            return r == null ? new JSONObject().put("error", "null_result") : r;
        } catch (java.util.concurrent.TimeoutException te) {
            res.put("error", "timeout_" + timeoutSec + "s");
            return res;
        } catch (Throwable t) {
            res.put("error", root(t));
            return res;
        } finally {
            f.cancel(true);
            ex.shutdownNow();
        }
    }

    static JSONObject runOne(JSONObject site) {
        JSONObject res = new JSONObject();
        String clsName = site.optString("cls");
        String ext = site.isNull("ext") ? "" : site.optString("ext");
        Object inst;
        Class<?> c;
        try {
            c = Class.forName(clsName);
            try {
                Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
                io.getMethod("setClass", Class.class).invoke(null, com.github.catvod.spider.HideUtils.class);
            } catch (Throwable ignored) {}
            inst = c.getDeclaredConstructor().newInstance();
        } catch (Throwable t) {
            res.put("init", "fail:" + root(t));
            return res;
        }
        try {
            Method init = c.getMethod("init", android.content.Context.class, String.class);
            init.invoke(inst, app, ext);
            res.put("init", "ok");
        } catch (Throwable t) {
            res.put("init", "fail:" + root(t));
        }

        // 1) homeContent(true)
        JSONArray homeClasses = null;
        try {
            Object home = c.getMethod("homeContent", boolean.class).invoke(inst, true);
            String hs = home == null ? "" : home.toString();
            res.put("home_len", hs.length());
            if (hs.startsWith("{")) {
                JSONObject h = new JSONObject(hs);
                if (h.has("class")) {
                    homeClasses = h.optJSONArray("class");
                    res.put("home", homeClasses == null ? 0 : homeClasses.length());
                } else {
                    res.put("home", "json_no_class");
                }
            } else {
                res.put("home", hs.isEmpty() ? 0 : "non_json");
            }
        } catch (Throwable t) {
            res.put("home", "throw:" + root(t));
        }

        // 2) categoryContent(first tid, "1")
        JSONArray catList = null;
        if (homeClasses != null && homeClasses.length() > 0) {
            String tid = homeClasses.getJSONObject(0).optString("type_id");
            try {
                Method m = c.getMethod("categoryContent", String.class, String.class, boolean.class, HashMap.class);
                Object r = m.invoke(inst, tid, "1", true, new HashMap<String, String>());
                String s = r == null ? "" : r.toString();
                res.put("cat_len", s.length());
                if (s.startsWith("{")) {
                    JSONObject o = new JSONObject(s);
                    catList = o.optJSONArray("list");
                    res.put("category", catList == null ? 0 : catList.length());
                } else {
                    res.put("category", s.isEmpty() ? 0 : "non_json");
                }
            } catch (Throwable t) {
                res.put("category", "throw:" + root(t));
            }
        }

        // 3) detailContent(first vod_id)
        JSONObject playObj = null;
        String detailId = null;
        if (catList != null && catList.length() > 0) {
            detailId = catList.getJSONObject(0).optString("vod_id");
            if (detailId != null && !detailId.isEmpty()) {
                try {
                    Method m = c.getMethod("detailContent", List.class);
                    Object r = m.invoke(inst, java.util.Collections.singletonList(detailId));
                    String s = r == null ? "" : r.toString();
                    res.put("detail_len", s.length());
                    if (s.startsWith("{")) {
                        JSONObject o = new JSONObject(s);
                        JSONArray list = o.optJSONArray("list");
                        if (list != null && list.length() > 0) {
                            JSONObject vod = list.getJSONObject(0);
                            String from = vod.optString("vod_play_from");
                            String playUrl = vod.optString("vod_play_url");
                            int lines = from.isEmpty() ? 0 : from.split("\\$\\$\\$").length;
                            int episodes = 0;
                            String firstFlag = "";
                            String firstEpUrl = "";
                            if (!from.isEmpty() && !playUrl.isEmpty()) {
                                String[] fs = from.split("\\$\\$\\$");
                                String[] ps = playUrl.split("\\$\\$\\$");
                                firstFlag = fs[0];
                                if (ps.length > 0) {
                                    String[] eps = ps[0].split("#");
                                    episodes = eps.length;
                                    if (eps.length > 0) {
                                        String[] kv = eps[0].split("\\$", 2);
                                        firstEpUrl = kv.length > 1 ? kv[1] : kv[0];
                                    }
                                }
                            }
                            res.put("detail", "lines=" + lines + ",eps=" + episodes);
                            res.put("detail_first_flag", firstFlag);
                            res.put("detail_first_ep", firstEpUrl);
                            if (!firstEpUrl.isEmpty()) playObj = new JSONObject().put("flag", firstFlag).put("url", firstEpUrl);
                        } else {
                            res.put("detail", 0);
                        }
                    } else {
                        res.put("detail", s.isEmpty() ? 0 : "non_json");
                    }
                } catch (Throwable t) {
                    res.put("detail", "throw:" + root(t));
                }
            }
        }

        // 4) playerContent(first flag, first episode url)
        if (playObj != null) {
            try {
                Method m = c.getMethod("playerContent", String.class, String.class, List.class);
                Object r = m.invoke(inst, playObj.optString("flag"), playObj.optString("url"), new ArrayList<String>());
                String s = r == null ? "" : r.toString();
                res.put("play_len", s.length());
                if (s.startsWith("{")) {
                    JSONObject o = new JSONObject(s);
                    String url = o.optString("url");
                    res.put("player", url.isEmpty() ? "empty" : url);
                } else {
                    res.put("player", s.isEmpty() ? "empty" : "non_json");
                }
            } catch (Throwable t) {
                res.put("player", "throw:" + root(t));
            }
        }

        // 5) searchContent fallback when no list/detail
        boolean needSearch = (catList == null || catList.length() == 0)
                || (res.opt("detail") == null) || String.valueOf(res.opt("detail")).startsWith("0") || String.valueOf(res.opt("detail")).equals("throw");
        if (needSearch) {
            try {
                Method m = c.getMethod("searchContent", String.class, boolean.class);
                Object r = m.invoke(inst, "流浪地球", true);
                String s = r == null ? "" : r.toString();
                res.put("search_len", s.length());
                if (s.startsWith("{")) {
                    JSONObject o = new JSONObject(s);
                    JSONArray list = o.optJSONArray("list");
                    res.put("search", list == null ? 0 : list.length());
                } else {
                    res.put("search", s.isEmpty() ? 0 : "non_json");
                }
            } catch (Throwable t) {
                res.put("search", "throw:" + root(t));
            }
        }
        return res;
    }

    static String root(Throwable t) {
        Throwable r = t;
        while (r.getCause() != null && r.getCause() != r) r = r.getCause();
        String s = r.getClass().getName() + ": " + r.getMessage();
        if (s.length() > 220) s = s.substring(0, 220);
        return s;
    }
}
