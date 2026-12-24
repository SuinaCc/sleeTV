import android.app.Application;

import java.io.File;
import java.lang.reflect.Method;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * Minimal feasibility PoC: can a plain JVM host load and invoke csp_DouDouGuard
 * after converting the Guard shell DEX with dex2jar?
 *
 * Usage: PocMain <spider.bin> <workDir>
 */
public class PocMain {
    private static String sha256(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest(data)) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    private static void section(String name) {
        System.out.println();
        System.out.println("==" + name + "==");
    }

    public static void main(String[] args) throws Exception {
        Path spider = Paths.get(args[0]);
        Path work = Paths.get(args[1]);
        Path cache = work.resolve("cache");
        Files.createDirectories(cache);
        System.setProperty("sleetv.poc.cache", cache.toString());
        System.setProperty("sleetv.poc.files", work.resolve("files").toString());

        byte[] payload = Files.readAllBytes(spider);
        System.out.println("[poc] spider.bin size=" + payload.length + " sha256=" + sha256(payload));

        // 1) Show what happens when the JVM tries to load the bundled native library directly.
        section("stage-1 native-library-load");
        try (ZipFile zf = new ZipFile(spider.toFile())) {
            for (String name : new String[]{"assets/ftyguard_v8.so", "assets/ftyguard_v7.so"}) {
                ZipEntry e = zf.getEntry(name);
                if (e == null) continue;
                Path out = work.resolve(Paths.get(name).getFileName().toString());
                Files.write(out, zf.getInputStream(e).readAllBytes());
                try {
                    System.load(out.toAbsolutePath().toString());
                    System.out.println("[poc] System.load " + name + " -> OK (unexpected)");
                } catch (Throwable t) {
                    System.out.println("[poc] System.load " + name + " -> " + t.getClass().getName() + ": " + t.getMessage());
                }
            }
        }

        // 2) Init.init(Context) -> DexNative.getLoader(Context)
        section("stage-2 Init.init(context)");
        Application app = new Application();
        try {
            Class<?> initCls = Class.forName("com.github.catvod.spider.Init");
            Method init = initCls.getMethod("init", android.content.Context.class);
            init.invoke(null, app);
            System.out.println("[poc] Init.init -> OK (unexpected)");
        } catch (Throwable t) {
            Throwable root = t;
            while (root.getCause() != null) root = root.getCause();
            System.out.println("[poc] Init.init -> " + t.getClass().getName() + ": " + t.getMessage());
            System.out.println("[poc] root cause -> " + root.getClass().getName() + ": " + root.getMessage());
        }

        // 3) Instantiate DouDouGuard (BaseSpiderGuard.<init> -> Init.getSpider -> DexNative.getSpider)
        section("stage-3 new DouDouGuard()");
        try {
            Class<?> guard = Class.forName("com.github.catvod.spider.DouDouGuard");
            Object instance = guard.getDeclaredConstructor().newInstance();
            System.out.println("[poc] DouDouGuard instance -> " + instance);
            section("stage-4 homeContent(true)");
            try {
                Method home = guard.getMethod("homeContent", boolean.class);
                Object result = home.invoke(instance, true);
                String text = String.valueOf(result);
                System.out.println("[poc] homeContent -> " + text.substring(0, Math.min(600, text.length())));
            } catch (Throwable t) {
                Throwable root = t;
                while (root.getCause() != null) root = root.getCause();
                System.out.println("[poc] homeContent -> " + t.getClass().getName() + ": " + t.getMessage());
                System.out.println("[poc] root cause -> " + root.getClass().getName() + ": " + root.getMessage());
            }
        } catch (Throwable t) {
            Throwable root = t;
            while (root.getCause() != null) root = root.getCause();
            System.out.println("[poc] new DouDouGuard -> " + t.getClass().getName() + ": " + t.getMessage());
            System.out.println("[poc] root cause -> " + root.getClass().getName() + ": " + root.getMessage());
            root.printStackTrace(System.out);
        }
    }
}
