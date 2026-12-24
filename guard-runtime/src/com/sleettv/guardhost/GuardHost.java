package com.sleettv.guardhost;

import com.github.catvod.spider.DexNativeBridge;
import com.github.catvod.spider.HideUtils;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * sleeTV Guard Runtime host: a plain-JVM, emulator-free TVBox Spider host for
 * `csp_*Guard` plugins (encrypted dex + AArch64 native decryptor).
 *
 * Speaks the same JSON-lines TCP protocol as the old Android host
 * (android-host/SpiderHost.java): ping / load_plugin / drop_plugin / invoke /
 * destroy / set_abi / shutdown, authenticated with a per-launch token.
 *
 * Plugin pipeline:
 *   load_plugin(jarBase64) = Guard spider.bin zip
 *     -> GuardUnpacker (unidbg/Unicorn runs ftyguard_v8.so, decrypts dex)   [cached]
 *     -> dex2jar (in-process) to a JVM jar                                  [cached]
 *     -> URLClassLoader + InitOrigin bootstrap + HideUtils bridge
 */
public final class GuardHost {
    public static class HostError extends Exception {
        public final String kind;

        public HostError(String kind, String message) {
            super(message);
            this.kind = kind;
        }
    }

    private final File cacheDir;
    private final File pluginsDir;
    private final File unpackDir;
    private final File jarsDir;
    private final android.app.Application app = new android.app.Application();

    private final Map<String, LoaderInfo> plugins = new ConcurrentHashMap<>();
    private final Map<String, LoaderInfo> loadersByJar = new ConcurrentHashMap<>();
    private final Map<String, Object> spiders = new ConcurrentHashMap<>();
    private final Map<String, String> spiderClass = new ConcurrentHashMap<>();
    private final Map<String, Throwable> lastErrors = new LinkedHashMap<>();

    private static final class LoaderInfo {
        final URLClassLoader loader;
        final Class<?> initOrigin;

        LoaderInfo(URLClassLoader loader, Class<?> initOrigin) {
            this.loader = loader;
            this.initOrigin = initOrigin;
        }
    }

    public GuardHost(File cacheDir) {
        this.cacheDir = cacheDir;
        this.pluginsDir = new File(cacheDir, "plugins");
        this.unpackDir = new File(cacheDir, "unpack");
        this.jarsDir = new File(cacheDir, "jars");
        pluginsDir.mkdirs();
        unpackDir.mkdirs();
        jarsDir.mkdirs();
    }

    // ------------------------------------------------------------------
    // Entry point
    // ------------------------------------------------------------------

    public static void main(String[] args) throws Exception {
        int port = 17980;
        String token = "";
        String cache = new File(System.getProperty("java.io.tmpdir"), "sleettv-guard-runtime").getAbsolutePath();
        for (int i = 0; i < args.length; i++) {
            switch (args[i]) {
                case "--port":
                    port = Integer.parseInt(args[++i]);
                    break;
                case "--token":
                    token = args[++i];
                    break;
                case "--cache":
                    cache = args[++i];
                    break;
                default:
                    System.err.println("[guard-host] unknown arg: " + args[i]);
            }
        }
        final String tk = token;
        final GuardHost host = new GuardHost(new File(cache));
        final AtomicBoolean running = new AtomicBoolean(true);
        final ServerSocket server = new ServerSocket(port, 32, InetAddress.getByName("127.0.0.1"));
        System.out.println("[guard-host] listening on 127.0.0.1:" + port + " cache=" + cache);
        final ExecutorService pool = Executors.newCachedThreadPool(r -> {
            Thread t = new Thread(r, "guard-worker");
            t.setDaemon(true);
            return t;
        });
        Thread accept = new Thread(() -> {
            while (running.get()) {
                try {
                    final Socket sock = server.accept();
                    pool.execute(() -> handleConnection(sock, tk, host, running, server));
                } catch (Throwable t) {
                    if (!running.get() || server.isClosed()) break;
                    System.err.println("[guard-host] accept failed: " + t);
                }
            }
        }, "guard-accept");
        accept.setDaemon(false);
        accept.start();
        // keep JVM alive while accept thread runs
        accept.join();
    }

    private static void handleConnection(Socket sock, String token, GuardHost host, AtomicBoolean running, ServerSocket server) {
        try (Socket s = sock) {
            s.setSoTimeout(300000);
            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
            String line = in.readLine();
            if (line == null) return;
            JSONObject resp;
            boolean shutdown = false;
            try {
                JSONObject req = new JSONObject(line);
                String tk = req.optString("token", "");
                if (token.isEmpty() || !token.equals(tk)) {
                    resp = new JSONObject();
                    resp.put("ok", false);
                    resp.put("error", new JSONObject().put("kind", "unauthorized").put("message", "无效的会话令牌"));
                } else {
                    String cmd = req.optString("cmd", "");
                    if ("shutdown".equals(cmd)) {
                        resp = new JSONObject();
                        resp.put("ok", true);
                        resp.put("data", new JSONObject().put("shutdown", true));
                        shutdown = true;
                    } else {
                        resp = host.handle(req);
                    }
                }
            } catch (Throwable t) {
                resp = new JSONObject();
                try {
                    resp.put("ok", false);
                    resp.put("error", new JSONObject().put("kind", "bad_request").put("message", String.valueOf(t)));
                } catch (Throwable ignored) {
                }
            }
            OutputStream os = s.getOutputStream();
            os.write((resp.toString() + "\n").getBytes(StandardCharsets.UTF_8));
            os.flush();
            if (shutdown) {
                running.set(false);
                try {
                    server.close();
                } catch (Throwable ignored) {
                }
                System.exit(0);
            }
        } catch (Throwable t) {
            System.err.println("[guard-host] connection error: " + t);
        }
    }

    // ------------------------------------------------------------------
    // Request dispatcher
    // ------------------------------------------------------------------

    private JSONObject handle(JSONObject req) {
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
                    data = new JSONObject().put("applied", true).put("abi", req.optString("abi", "arm64-v8a"));
                    break;
                case "stats":
                    data = stats();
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
                err.put("message", root.getMessage() == null ? String.valueOf(root) : root.getMessage());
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
        return new JSONObject()
                .put("pong", true)
                .put("runtime", "guard-jvm")
                .put("java", System.getProperty("java.version"))
                .put("loaded_plugins", plugins.size())
                .put("spider_instances", spiders.size());
    }

    private JSONObject stats() throws Exception {
        JSONObject o = new JSONObject();
        o.put("loaded_plugins", plugins.size());
        o.put("spider_instances", spiders.size());
        o.put("guard_emulator", DexNativeBridge.status());
        o.put("heap_used_mb", (Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory()) / (1024 * 1024));
        o.put("heap_max_mb", Runtime.getRuntime().maxMemory() / (1024 * 1024));
        return o;
    }

    // ------------------------------------------------------------------
    // Plugin loading
    // ------------------------------------------------------------------

    private JSONObject cmdLoadPlugin(JSONObject req) throws Exception {
        String jarId = sanitize(req.optString("jarId", ""));
        if (jarId.isEmpty()) throw new HostError("bad_request", "缺少 jarId");
        String b64 = req.optString("jarBase64", "");
        byte[] bytes = java.util.Base64.getDecoder().decode(b64);
        if (bytes.length == 0) throw new HostError("bad_request", "插件内容为空");

        File bin = new File(pluginsDir, jarId + ".bin");
        if (!bin.exists() || bin.length() != bytes.length) {
            File tmp = new File(pluginsDir, jarId + ".tmp");
            try (FileOutputStream fos = new FileOutputStream(tmp)) {
                fos.write(bytes);
            }
            if (!tmp.renameTo(bin)) {
                tmp.delete();
                try (FileOutputStream fos = new FileOutputStream(bin)) {
                    fos.write(bytes);
                }
            }
        }

        LoaderInfo info;
        synchronized (this) {
            info = plugins.get(jarId);
            if (info == null) {
                String digest = hex(md5(bytes));
                File jar = new File(jarsDir, digest + ".jar");
                File work = new File(unpackDir, digest);
                File so = new File(work, "ftyguard_v8.so");
                File dex = new File(work, "classes.dex");
                if (!jar.isFile() || jar.length() == 0 || !so.isFile() || !dex.isFile()) {
                    unpackToJar(bin, jar, digest);
                }
                // Must be set even on the cached path: InitOrigin.init (triggered by
                // createLoader) may decrypt immediately through the native bridge.
                System.setProperty("sleetv.guard.so", so.getAbsolutePath());
                info = loadersByJar.get(jar.getAbsolutePath());
                if (info == null) {
                    info = createLoader(jar);
                    loadersByJar.put(jar.getAbsolutePath(), info);
                }
                plugins.put(jarId, info);
            }
        }
        JSONObject out = new JSONObject();
        out.put("jarId", jarId);
        out.put("path", bin.getAbsolutePath());
        out.put("size", bytes.length);
        out.put("loader", "URLClassLoader");
        return out;
    }

    private void unpackToJar(File pluginBin, File jar, String digest) throws Exception {
        long t0 = System.currentTimeMillis();
        File work = new File(unpackDir, digest);
        File dex = new File(work, "classes.dex");
        File so = new File(work, "ftyguard_v8.so");
        if (!dex.isFile() || dex.length() == 0 || !so.isFile()) {
            dex = GuardUnpacker.unpack(pluginBin, work);
        }
        // Native decrypt bridge (HideUtils) loads the same guard .so extracted from the plugin.
        System.setProperty("sleetv.guard.so", so.getAbsolutePath());
        long t1 = System.currentTimeMillis();
        File tmpJar = new File(work, "decrypted.tmp.jar");
        com.googlecode.dex2jar.tools.Dex2jarCmd.main("-f", "-o", tmpJar.getAbsolutePath(), dex.getAbsolutePath());
        long t2 = System.currentTimeMillis();
        if (!tmpJar.isFile() || tmpJar.length() == 0) throw new HostError("unpack_failed", "dex2jar 没有产出 jar");
        if (jar.exists()) jar.delete();
        if (!tmpJar.renameTo(jar)) {
            java.nio.file.Files.copy(tmpJar.toPath(), jar.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        }
        System.out.println("[guard-host] unpacked " + pluginBin.getName() + " -> " + jar.getName()
                + " (dex=" + dex.length() + "B, jar=" + jar.length() + "B, unpack_ms=" + (t1 - t0) + ", dex2jar_ms=" + (t2 - t1) + ")");
    }

    private LoaderInfo createLoader(File jar) throws Exception {
        URLClassLoader loader = new URLClassLoader(new URL[]{jar.toURI().toURL()}, GuardHost.class.getClassLoader());
        Class<?> io = loader.loadClass("com.github.catvod.spider.InitOrigin");
        // HideUtils is the host-provided bridge class (unidbg-backed shell natives).
        io.getMethod("setClass", Class.class).invoke(null, HideUtils.class);
        try {
            io.getMethod("init", android.content.Context.class).invoke(null, app);
        } catch (Throwable t) {
            System.err.println("[guard-host] InitOrigin.init warning: " + rootCause(t));
        }
        return new LoaderInfo(loader, io);
    }

    private JSONObject cmdDropPlugin(JSONObject req) throws Exception {
        String jarId = sanitize(req.optString("jarId", ""));
        List<String> keys = new ArrayList<>();
        for (Map.Entry<String, String> e : spiderClass.entrySet()) {
            if (e.getValue().startsWith(jarId + "|")) keys.add(e.getKey());
        }
        for (String k : keys) {
            Object s = spiders.remove(k);
            if (s != null) {
                try {
                    s.getClass().getMethod("destroy").invoke(s);
                } catch (Throwable ignored) {
                }
            }
            spiderClass.remove(k);
        }
        plugins.remove(jarId);
        return new JSONObject().put("jarId", jarId).put("dropped", keys.size());
    }

    private JSONObject cmdDestroy(JSONObject req) throws Exception {
        String siteKey = req.optString("siteKey", "");
        JSONObject out = new JSONObject();
        if (siteKey.isEmpty()) {
            int n = spiders.size();
            for (Object s : spiders.values()) {
                try {
                    s.getClass().getMethod("destroy").invoke(s);
                } catch (Throwable ignored) {
                }
            }
            spiders.clear();
            spiderClass.clear();
            return out.put("destroyed", n);
        }
        for (String k : new ArrayList<>(spiders.keySet())) {
            if (k.startsWith(siteKey + "|")) {
                try {
                    Object s = spiders.remove(k);
                    if (s != null) s.getClass().getMethod("destroy").invoke(s);
                } catch (Throwable ignored) {
                }
                spiderClass.remove(k);
                return out.put("destroyed", 1);
            }
        }
        return out.put("destroyed", 0);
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
        synchronized (instanceKey.intern()) {
            Object spider = spiders.get(instanceKey);
            if (spider == null || "init".equals(method)) {
                spider = ensureInstance(instanceKey, api, ext, jarId);
                if ("init".equals(method)) {
                    JSONObject out = new JSONObject();
                    out.put("initialized", true);
                    out.put("class", spiderClass.get(instanceKey));
                    return out;
                }
            }
            if ("destroy".equals(method)) {
                synchronized (spider) {
                    try {
                        spider.getClass().getMethod("destroy").invoke(spider);
                    } catch (Throwable ignored) {
                    }
                }
                spiders.remove(instanceKey);
                spiderClass.remove(instanceKey);
                return new JSONObject().put("destroyed", true);
            }
            String result;
            synchronized (spider) {
                result = callSpider(spider, method, args);
            }
            JSONObject out = new JSONObject();
            out.put("result", result == null ? JSONObject.NULL : result);
            out.put("class", spiderClass.get(instanceKey));
            return out;
        }
    }

    private Object ensureInstance(String key, String api, String ext, String jarId) throws Throwable {
        String clsName = resolveClassName(api);
        String loaderKey = jarId.isEmpty() ? defaultJarId() : jarId;
        LoaderInfo info = plugins.get(loaderKey);
        if (info == null) {
            File bin = new File(pluginsDir, loaderKey + ".bin");
            if (!bin.exists()) throw new HostError("plugin_not_loaded", "插件尚未加载: " + loaderKey);
            try {
                JSONObject req = new JSONObject();
                req.put("jarId", loaderKey);
                req.put("jarBase64", java.util.Base64.getEncoder().encodeToString(java.nio.file.Files.readAllBytes(bin.toPath())));
                cmdLoadPlugin(req);
                info = plugins.get(loaderKey);
            } catch (Exception e) {
                throw new HostError("plugin_not_loaded", "无法重新加载插件: " + e);
            }
        }
        Class<?> cls;
        try {
            cls = loadSpiderClass(info.loader, clsName);
        } catch (ClassNotFoundException e) {
            throw new HostError("class_not_found", "插件中未找到类 " + clsName);
        }
        Object spider;
        try {
            spider = cls.getDeclaredConstructor().newInstance();
        } catch (NoSuchMethodException e) {
            spider = cls.getDeclaredConstructor().newInstance();
        }
        try {
            Method init = cls.getMethod("init", android.content.Context.class, String.class);
            init.invoke(spider, app, ext == null ? "" : ext);
        } catch (Throwable t) {
            Throwable root = rootCause(t);
            throw new HostError("init_failed", "Spider 初始化失败: " + describe(t));
        }
        spiders.put(key, spider);
        spiderClass.put(key, loaderKey + "|" + clsName);
        return spider;
    }

    private String defaultJarId() throws HostError {
        if (plugins.size() == 1) return plugins.keySet().iterator().next();
        File[] fs = pluginsDir.listFiles((d, n) -> n.endsWith(".bin"));
        if (fs != null && fs.length == 1) return fs[0].getName().replace(".bin", "");
        throw new HostError("plugin_not_loaded", "未指定 jarId 且没有唯一的已加载插件");
    }

    private static String resolveClassName(String api) {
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

    /**
     * Guard plugins declare `csp_XxxGuard`; in the real app that is the shell wrapper class
     * (XxxGuard extends BaseSpiderGuard), while the decrypted payload holds the real spider
     * class `Xxx`. Try the literal name first, then the de-suffixed one.
     */
    private static Class<?> loadSpiderClass(ClassLoader loader, String clsName) throws ClassNotFoundException {
        try {
            return Class.forName(clsName, true, loader);
        } catch (ClassNotFoundException e) {
            if (clsName.endsWith("Guard") && clsName.length() > "Guard".length() + 1) {
                return Class.forName(clsName.substring(0, clsName.length() - "Guard".length()), true, loader);
            }
            throw e;
        }
    }

    private String callSpider(Object s, String method, JSONArray args) throws Throwable {
        Class<?> c = s.getClass();
        try {
            switch (method) {
                case "homeContent":
                    return str(invoke(s, c, "homeContent", new Class[]{boolean.class}, args.optBoolean(0, true)));
                case "homeVideoContent":
                    return str(invoke(s, c, "homeVideoContent", new Class[]{}));
                case "categoryContent":
                    return str(invoke(s, c, "categoryContent",
                            new Class[]{String.class, String.class, boolean.class, HashMap.class},
                            args.optString(0, ""), args.optString(1, "1"), args.optBoolean(2, false),
                            toHashMap(args.optJSONObject(3))));
                case "detailContent":
                    return str(invoke(s, c, "detailContent", new Class[]{List.class}, toStringList(args.optJSONArray(0))));
                case "searchContent":
                    if (args.length() >= 3 && !args.isNull(2)) {
                        return str(invoke(s, c, "searchContent",
                                new Class[]{String.class, boolean.class, String.class},
                                args.optString(0, ""), args.optBoolean(1, false), args.optString(2, "1")));
                    }
                    return str(invoke(s, c, "searchContent",
                            new Class[]{String.class, boolean.class}, args.optString(0, ""), args.optBoolean(1, false)));
                case "playerContent":
                    return str(invoke(s, c, "playerContent",
                            new Class[]{String.class, String.class, List.class},
                            args.optString(0, ""), args.optString(1, ""), toStringList(args.optJSONArray(2))));
                case "action":
                    return str(invoke(s, c, "action", new Class[]{String.class}, args.optString(0, "")));
                case "liveContent":
                    return str(invoke(s, c, "liveContent", new Class[]{String.class}, args.optString(0, "")));
                case "timelineContent":
                    return str(invoke(s, c, "timelineContent", new Class[]{}));
                case "manualVideoCheck":
                    return String.valueOf(invoke(s, c, "manualVideoCheck", new Class[]{}));
                case "isVideoFormat":
                    return String.valueOf(invoke(s, c, "isVideoFormat", new Class[]{String.class}, args.optString(0, "")));
                default:
                    throw new HostError("unknown_method", "不支持的 Spider 方法: " + method);
            }
        } catch (InvocationTargetException e) {
            throw e.getTargetException() == null ? e : e.getTargetException();
        }
    }

    private static Object invoke(Object s, Class<?> c, String name, Class<?>[] types, Object... args) throws Throwable {
        Method m = c.getMethod(name, types);
        m.setAccessible(true);
        return m.invoke(s, args);
    }

    private static String str(Object o) {
        return o == null ? null : String.valueOf(o);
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
    // Helpers
    // ------------------------------------------------------------------

    private static Throwable rootCause(Throwable t) {
        Throwable cur = t;
        for (int i = 0; i < 8 && cur.getCause() != null && cur.getCause() != cur; i++) cur = cur.getCause();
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
        return describe(t);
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

    private static byte[] md5(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("MD5");
        return md.digest(data);
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
