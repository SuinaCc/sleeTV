package com.sleettv.spiderhost;

import android.content.Context;
import android.os.Build;
import android.util.Base64;
import android.util.Log;

import com.github.catvod.crawler.Spider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.lang.reflect.InvocationTargetException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import dalvik.system.DexClassLoader;

/**
 * Executes TVBox / CatVod spider plugins inside the real Android ART runtime.
 *
 * One plugin jar is loaded per jarId (DexClassLoader over the original zip that
 * TVBox would download for the `spider` field). Each (siteKey, api, ext) gets
 * its own Spider instance so different configs / ext values never leak state.
 */
public class SpiderHost {

    private static final String TAG = "SleeTVHost";

    public static class HostError extends Exception {
        public final String kind;

        public HostError(String kind, String message) {
            super(message);
            this.kind = kind;
        }
    }

    private final Context ctx;
    private final File pluginDir;
    private final Map<String, DexClassLoader> loaders = new ConcurrentHashMap<>();
    private final Map<String, Spider> spiders = new ConcurrentHashMap<>();
    private final Map<String, String> spiderClass = new ConcurrentHashMap<>();

    public SpiderHost(Context ctx) {
        this.ctx = ctx.getApplicationContext();
        this.pluginDir = new File(this.ctx.getFilesDir(), "plugins");
        if (!pluginDir.exists()) pluginDir.mkdirs();
    }

    // ------------------------------------------------------------------
    // Request dispatcher
    // ------------------------------------------------------------------

    public JSONObject handle(JSONObject req) {
        JSONObject resp = new JSONObject();
        String cmd = req.optString("cmd", "");
        long started = System.currentTimeMillis();
        try {
            Object data;
            switch (cmd) {
                case "ping":
                    data = ping();
                    break;
                case "load_plugin":
                    data = cmdLoadPlugin(req);
                    break;
                case "drop_plugin":
                    data = cmdDropPlugin(req);
                    break;
                case "invoke":
                    data = cmdInvoke(req);
                    break;
                case "destroy":
                    data = cmdDestroy(req);
                    break;
                case "set_abi":
                    data = cmdSetAbi(req);
                    break;
                case "probe_native":
                    data = cmdProbeNative(req);
                    break;
                case "list_files":
                    data = cmdListFiles();
                    break;
                case "inspect":
                    data = cmdInspect(req);
                    break;
                default:
                    throw new HostError("unknown_command", "未知命令: " + cmd);
            }
            resp.put("ok", true);
            resp.put("data", data == null ? JSONObject.NULL : data);
        } catch (Throwable t) {
            Throwable root = rootCause(t);
            JSONObject err = new JSONObject();
            try {
                err.put("kind", t instanceof HostError ? ((HostError) t).kind : classify(root));
                err.put("message", String.valueOf(root.getMessage() == null ? root.toString() : root.getMessage()));
                err.put("type", root.getClass().getName());
                err.put("chain", chain(t));
                resp.put("ok", false);
                resp.put("error", err);
            } catch (Throwable ignored) {
            }
        }
        try {
            resp.put("elapsed_ms", System.currentTimeMillis() - started);
        } catch (Throwable ignored) {
        }
        return resp;
    }

    private JSONObject ping() throws Exception {
        JSONObject o = new JSONObject();
        o.put("pong", true);
        o.put("android", Build.VERSION.RELEASE);
        o.put("sdk", Build.VERSION.SDK_INT);
        o.put("abi", String.join(",", Build.SUPPORTED_ABIS));
        o.put("loaded_plugins", loaders.size());
        o.put("spider_instances", spiders.size());
        return o;
    }

    // ------------------------------------------------------------------
    // ABI override: the Guard shell picks its native library from
    // Build.CPU_ABI; x86_64 emulators with ARM translation report "x86_64"
    // there, so we present the translated ARM ABI to the plugin instead.
    // ------------------------------------------------------------------

    private static void setStaticField(String cls, String field, Object value) throws Exception {
        java.lang.reflect.Field f = Class.forName(cls).getDeclaredField(field);
        f.setAccessible(true);
        f.set(null, value);
    }

    private JSONObject cmdSetAbi(JSONObject req) throws Exception {
        String abi = req.optString("abi", "arm64-v8a");
        boolean arm64 = abi.startsWith("arm64");
        JSONObject out = new JSONObject();
        String[] supported = arm64
                ? new String[]{"arm64-v8a", "armeabi-v7a", "armeabi"}
                : new String[]{"armeabi-v7a", "armeabi"};
        try {
            setStaticField("android.os.Build", "CPU_ABI", abi);
            setStaticField("android.os.Build", "CPU_ABI2", arm64 ? "armeabi-v7a" : "armeabi");
            setStaticField("android.os.Build", "SUPPORTED_ABIS", supported);
            setStaticField("android.os.Build", "SUPPORTED_32_BIT_ABIS", arm64 ? new String[]{"armeabi-v7a", "armeabi"} : supported);
            setStaticField("android.os.Build", "SUPPORTED_64_BIT_ABIS", arm64 ? new String[]{"arm64-v8a"} : new String[0]);
            System.setProperty("os.arch", arm64 ? "aarch64" : "arm");
            out.put("applied", true);
        } catch (Throwable t) {
            out.put("applied", false);
            out.put("error", String.valueOf(t));
        }
        out.put("abi", abi);
        out.put("build_cpu_abi", Build.CPU_ABI);
        out.put("build_supported_abis", String.join(",", Build.SUPPORTED_ABIS));
        return out;
    }

    /** Introspects the real spider object behind a Guard wrapper (debug aid). */
    private JSONObject cmdInspect(JSONObject req) throws Exception {
        String key = req.optString("siteKey", "");
        JSONObject out = new JSONObject();
        Spider s = null;
        for (Map.Entry<String, Spider> e : spiders.entrySet()) {
            if (e.getKey().startsWith(key + "|")) {
                s = e.getValue();
                break;
            }
        }
        if (s == null) throw new HostError("not_found", "未找到实例: " + key);
        out.put("wrapper", s.getClass().getName());
        Object real = null;
        for (Class<?> c = s.getClass(); c != null && c != Object.class && real == null; c = c.getSuperclass()) {
            for (java.lang.reflect.Field f : c.getDeclaredFields()) {
                f.setAccessible(true);
                Object v = f.get(s);
                if (v != null && v != s && !(v instanceof String)) {
                    real = v;
                    out.put("field", c.getSimpleName() + "." + f.getName() + ":" + v.getClass().getName());
                }
            }
        }
        if (real == null) {
            out.put("real", "not-found");
            return out;
        }
        out.put("real_class", real.getClass().getName());
        out.put("real_cl_identity", System.identityHashCode(real.getClass().getClassLoader()) + " super=" + String.valueOf(real.getClass().getSuperclass() == null ? null : real.getClass().getSuperclass().getName()) + " super_cl=" + (real.getClass().getSuperclass() == null ? 0 : System.identityHashCode(real.getClass().getSuperclass().getClassLoader())));
        JSONArray declared = new JSONArray();
        for (java.lang.reflect.Method m : real.getClass().getDeclaredMethods()) {
            StringBuilder sig = new StringBuilder(m.getName()).append("(");
            for (Class<?> p : m.getParameterTypes()) sig.append(p.getName()).append(",");
            sig.append(")->").append(m.getReturnType().getName());
            declared.put(sig.toString());
        }
        out.put("real_declared", declared);
        JSONArray methods = new JSONArray();
        for (java.lang.reflect.Method m : real.getClass().getMethods()) {
            if (m.getDeclaringClass() != Object.class) methods.put(m.getName() + "(" + m.getParameterCount() + ")@" + m.getDeclaringClass().getName());
        }
        out.put("methods", methods);
        // direct invocation of searchContent to surface any swallowed errors
        try {
            java.lang.reflect.Method m = real.getClass().getMethod("searchContent", String.class, boolean.class);
            Object r = m.invoke(real, req.optString("kw", "斗罗"), true);
            out.put("search_direct", r == null ? JSONObject.NULL : String.valueOf(r));
        } catch (Throwable t) {
            out.put("search_direct_error", chain(t));
        }
        return out;
    }

    private JSONObject cmdListFiles() throws Exception {
        JSONObject out = new JSONObject();
        File[] roots = new File[]{ctx.getCacheDir(), ctx.getFilesDir(), ctx.getCodeCacheDir()};
        for (File root : roots) {
            JSONArray arr = new JSONArray();
            collect(root, arr, 0);
            out.put(root.getName(), arr);
        }
        return out;
    }

    private static void collect(File f, JSONArray arr, int depth) {
        if (f == null || depth > 3) return;
        File[] list = f.listFiles();
        if (list == null) return;
        for (File c : list) {
            arr.put(c.getAbsolutePath() + "  " + c.length() + (c.isDirectory() ? "/" : ""));
            if (c.isDirectory()) collect(c, arr, depth + 1);
        }
    }

    /** Writes a native library into app data and tries System.load on it. */
    private JSONObject cmdProbeNative(JSONObject req) throws Exception {
        String name = sanitize(req.optString("name", "probe.so"));
        byte[] bytes = Base64.decode(req.optString("soBase64", ""), Base64.DEFAULT);
        File dir = new File(ctx.getFilesDir(), "probe");
        if (!dir.exists()) dir.mkdirs();
        File f = new File(dir, name);
        try (FileOutputStream fos = new FileOutputStream(f)) {
            fos.write(bytes);
        }
        JSONObject out = new JSONObject();
        out.put("path", f.getAbsolutePath());
        out.put("size", f.length());
        try {
            System.load(f.getAbsolutePath());
            out.put("loaded", true);
        } catch (Throwable t) {
            out.put("loaded", false);
            out.put("error", t.getClass().getName() + ": " + t.getMessage());
            out.put("chain", chain(t));
        }
        return out;
    }

    // ------------------------------------------------------------------
    // Plugin loading
    // ------------------------------------------------------------------

    private JSONObject cmdLoadPlugin(JSONObject req) throws Exception {
        String jarId = sanitize(req.optString("jarId", ""));
        if (jarId.isEmpty()) throw new HostError("bad_request", "缺少 jarId");
        byte[] bytes = Base64.decode(req.optString("jarBase64", ""), Base64.DEFAULT);
        if (bytes.length == 0) throw new HostError("bad_request", "插件内容为空");
        File jar = new File(pluginDir, jarId + ".jar");
        if (!jar.exists() || jar.length() != bytes.length) {
            File tmp = new File(pluginDir, jarId + ".tmp");
            try (FileOutputStream fos = new FileOutputStream(tmp)) {
                fos.write(bytes);
                fos.getFD().sync();
            }
            if (!tmp.renameTo(jar)) {
                //noinspection ResultOfMethodCallIgnored
                tmp.delete();
                throw new HostError("io_error", "无法写入插件文件");
            }
        }
        DexClassLoader loader;
        synchronized (this) {
            loader = createLoader(jar);
            loaders.put(jarId, loader);
        }
        JSONObject out = new JSONObject();
        out.put("jarId", jarId);
        out.put("path", jar.getAbsolutePath());
        out.put("size", jar.length());
        out.put("loader", loader.getClass().getName());
        return out;
    }

    private DexClassLoader createLoader(File jar) throws Exception {
        File optDir = new File(ctx.getCodeCacheDir(), "dex_" + jar.getName());
        if (!optDir.exists()) optDir.mkdirs();
        String libPath = ctx.getApplicationInfo().nativeLibraryDir;
        // Parent is the host app loader: it exposes com.github.catvod.crawler.Spider
        // and Android framework classes to the plugin.
        DexClassLoader loader = new DexClassLoader(jar.getAbsolutePath(), optDir.getAbsolutePath(), libPath, SpiderHost.class.getClassLoader());
        // Some plugged spiders (notably the Guard family) ship their own
        // com.github.catvod.spider.Init bootstrap whose static context must be
        // primed before the first spider instance is constructed.
        try {
            Class<?> initCls = loader.loadClass("com.github.catvod.spider.Init");
            java.lang.reflect.Method m = initCls.getMethod("init", Context.class);
            m.invoke(null, ctx);
        } catch (ClassNotFoundException ignored) {
            // regular spider jars don't have Init; nothing to prime
        } catch (java.lang.reflect.InvocationTargetException e) {
            Throwable t = e.getTargetException() == null ? e : e.getTargetException();
            Log.w(TAG, "Init.init failed: " + t, t);
            throw new HostError("init_failed", "插件 Init 初始化失败: " + describe(t));
        }
        return loader;
    }

    private JSONObject cmdDropPlugin(JSONObject req) throws Exception {
        String jarId = sanitize(req.optString("jarId", ""));
        List<String> keys = new ArrayList<>();
        for (Map.Entry<String, String> e : spiderClass.entrySet()) {
            if (e.getValue().startsWith(jarId + "|")) keys.add(e.getKey());
        }
        for (String k : keys) {
            try {
                Spider s = spiders.remove(k);
                if (s != null) s.destroy();
            } catch (Throwable ignored) {
            }
            spiderClass.remove(k);
        }
        loaders.remove(jarId);
        JSONObject out = new JSONObject();
        out.put("jarId", jarId);
        out.put("dropped", keys.size());
        return out;
    }

    private JSONObject cmdDestroy(JSONObject req) throws Exception {
        String siteKey = req.optString("siteKey", "");
        JSONObject out = new JSONObject();
        if (siteKey.isEmpty()) {
            int n = spiders.size();
            for (Spider s : spiders.values()) {
                try {
                    s.destroy();
                } catch (Throwable ignored) {
                }
            }
            spiders.clear();
            spiderClass.clear();
            out.put("destroyed", n);
            return out;
        }
        for (String k : new ArrayList<>(spiders.keySet())) {
            if (k.startsWith(siteKey + "|")) {
                try {
                    spiders.remove(k).destroy();
                } catch (Throwable ignored) {
                }
                spiderClass.remove(k);
                out.put("destroyed", 1);
                return out;
            }
        }
        out.put("destroyed", 0);
        return out;
    }

    // ------------------------------------------------------------------
    // Spider invocation
    // ------------------------------------------------------------------

    private JSONObject cmdInvoke(JSONObject req) throws Throwable {
        String siteKey = req.optString("siteKey", "");
        String api = req.optString("api", "");
        String ext = req.optString("ext", "");
        String jarId = req.optString("jarId", "");
        String method = req.optString("method", "");
        JSONArray args = req.optJSONArray("args");
        if (args == null) args = new JSONArray();
        if (method.isEmpty()) throw new HostError("bad_request", "缺少 method");

        String instanceKey = siteKey + "|" + api + "|" + ext;
        // Serialize instance creation/reset for the same site; different sites run concurrently.
        synchronized (instanceKey.intern()) {
            Spider spider = spiders.get(instanceKey);
            if (spider == null || "init".equals(method)) {
                spider = ensureInstance(instanceKey, siteKey, api, ext, jarId);
                if ("init".equals(method)) {
                    JSONObject out = new JSONObject();
                    out.put("initialized", true);
                    out.put("class", spiderClass.get(instanceKey));
                    return out;
                }
            }
            if ("destroy".equals(method)) {
                synchronized (spider) {
                    spider.destroy();
                }
                spiders.remove(instanceKey);
                spiderClass.remove(instanceKey);
                JSONObject out = new JSONObject();
                out.put("destroyed", true);
                return out;
            }
            String result;
            synchronized (spider) {
                result = call(spider, method, args);
            }
            JSONObject out = new JSONObject();
            out.put("result", result == null ? JSONObject.NULL : result);
            out.put("class", spiderClass.get(instanceKey));
            return out;
        }
    }

    private Spider ensureInstance(String key, String siteKey, String api, String ext, String jarId) throws Throwable {
        String clsName = resolveClassName(api);
        String loaderKey = jarId.isEmpty() ? defaultJarId() : jarId;
        DexClassLoader loader = loaders.get(loaderKey);
        if (loader == null) {
            File jar = new File(pluginDir, loaderKey + ".jar");
            if (!jar.exists()) throw new HostError("plugin_not_loaded", "插件尚未加载: " + loaderKey);
            loader = createLoader(jar);
            loaders.put(loaderKey, loader);
        }
        Class<?> cls;
        try {
            cls = loader.loadClass(clsName);
        } catch (ClassNotFoundException e) {
            throw new HostError("class_not_found", "插件中未找到类 " + clsName);
        }
        if (!Spider.class.isAssignableFrom(cls)) {
            throw new HostError("not_a_spider", clsName + " 不是 CatVod Spider 实现");
        }
        Spider spider;
        try {
            spider = (Spider) cls.getDeclaredConstructor().newInstance();
        } catch (NoSuchMethodException e) {
            spider = (Spider) cls.newInstance();
        }
        try {
            spider.init(ctx, ext == null ? "" : ext);
        } catch (Throwable t) {
            Throwable root = rootCause(t);
            throw new HostError("init_failed", "Spider 初始化失败: " + describe(t));
        }
        spiders.put(key, spider);
        spiderClass.put(key, loaderKey + "|" + clsName);
        return spider;
    }

    private String defaultJarId() throws HostError {
        if (loaders.size() == 1) return loaders.keySet().iterator().next();
        if (pluginDir.isDirectory()) {
            File[] fs = pluginDir.listFiles();
            if (fs != null && fs.length == 1) return fs[0].getName().replace(".jar", "");
        }
        throw new HostError("plugin_not_loaded", "未指定 jarId 且没有唯一的已加载插件");
    }

    static String resolveClassName(String api) {
        String name = api == null ? "" : api.trim();
        for (String prefix : new String[]{"csp_", "spider_", "cls_"}) {
            if (name.startsWith(prefix)) {
                name = name.substring(prefix.length());
                break;
            }
        }
        if (name.contains(".")) return name;
        return "com.github.catvod.spider." + name;
    }

    private String call(Spider s, String method, JSONArray args) throws Throwable {
        try {
            switch (method) {
                case "homeContent":
                    return s.homeContent(args.optBoolean(0, true));
                case "homeVideoContent":
                    return s.homeVideoContent();
                case "categoryContent":
                    return s.categoryContent(args.optString(0, ""), args.optString(1, "1"), args.optBoolean(2, false), toHashMap(args.optJSONObject(3)));
                case "detailContent":
                    return s.detailContent(toStringList(args.optJSONArray(0)));
                case "searchContent":
                    if (args.length() >= 3 && !args.isNull(2)) {
                        return s.searchContent(args.optString(0, ""), args.optBoolean(1, false), args.optString(2, "1"));
                    }
                    return s.searchContent(args.optString(0, ""), args.optBoolean(1, false));
                case "playerContent":
                    return s.playerContent(args.optString(0, ""), args.optString(1, ""), toStringList(args.optJSONArray(2)));
                case "action":
                    return s.action(args.optString(0, ""));
                case "liveContent":
                    return s.liveContent(args.optString(0, ""));
                case "timelineContent":
                    return s.timelineContent();
                case "manualVideoCheck":
                    return String.valueOf(s.manualVideoCheck());
                case "isVideoFormat":
                    return String.valueOf(s.isVideoFormat(args.optString(0, "")));
                default:
                    throw new HostError("unknown_method", "不支持的 Spider 方法: " + method);
            }
        } catch (InvocationTargetException e) {
            throw e.getTargetException() == null ? e : e.getTargetException();
        } catch (Throwable t) {
            throw t;
        }
    }

    private static HashMap<String, String> toHashMap(JSONObject obj) {
        HashMap<String, String> map = new HashMap<>();
        if (obj == null) return map;
        for (java.util.Iterator<String> it = obj.keys(); it.hasNext(); ) {
            String k = it.next();
            Object v = obj.opt(k);
            map.put(k, v == null || v == JSONObject.NULL ? "" : String.valueOf(v));
        }
        return map;
    }

    private static List<String> toStringList(JSONArray arr) {
        List<String> out = new ArrayList<>();
        if (arr == null) return out;
        for (int i = 0; i < arr.length(); i++) {
            Object v = arr.opt(i);
            if (v != null && v != JSONObject.NULL) out.add(String.valueOf(v));
        }
        return out;
    }

    // ------------------------------------------------------------------
    // Error helpers
    // ------------------------------------------------------------------

    private static Throwable rootCause(Throwable t) {
        Throwable cur = t;
        for (int i = 0; i < 8 && cur.getCause() != null && cur.getCause() != cur; i++) {
            cur = cur.getCause();
        }
        return cur;
    }

    private static String describe(Throwable t) {
        StringBuilder sb = new StringBuilder();
        Throwable cur = t;
        for (int i = 0; i < 6 && cur != null; i++) {
            if (sb.length() > 0) sb.append(" <- ");
            sb.append(cur.getClass().getName()).append(": ").append(cur.getMessage());
            cur = cur.getCause() == cur ? null : cur.getCause();
        }
        return sb.toString();
    }

    private static String chain(Throwable t) {
        StringBuilder sb = new StringBuilder();
        Throwable cur = t;
        for (int i = 0; i < 6 && cur != null; i++) {
            if (i > 0) sb.append(" <- ");
            sb.append(cur.getClass().getName()).append(": ").append(cur.getMessage());
            cur = cur.getCause() == cur ? null : cur.getCause();
        }
        return sb.toString();
    }

    private static String classify(Throwable root) {
        String n = root.getClass().getName();
        if (root instanceof UnsatisfiedLinkError) return "native_load_failed";
        if (root instanceof NoClassDefFoundError || root instanceof ClassNotFoundException) return "missing_class";
        if (root instanceof NoSuchMethodError || root instanceof NoSuchMethodException || root instanceof NoSuchFieldError) return "missing_member";
        if (root instanceof java.net.SocketTimeoutException) return "timeout";
        if (root instanceof OutOfMemoryError) return "out_of_memory";
        if (n.contains("NetworkOnMainThread")) return "network_on_main_thread";
        return "runtime_error";
    }

    private static String sanitize(String s) {
        if (s == null) return "";
        return s.replaceAll("[^A-Za-z0-9_.-]", "");
    }

    /** Read the whole plugin jar from an input stream (used by adb-less flows). */
    static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
        return bos.toByteArray();
    }
}
