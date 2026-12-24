import java.lang.reflect.Method;

/**
 * Step 5 PoC: run a decrypted TVBox spider (e.g. csp_HanquanGuard -> com.github.catvod.spider.Hanquan)
 * on a plain Windows JVM with minimal Android/CatVod shims. No unidbg / no Android runtime.
 *
 * Usage: JvmRun <className> <ext> <method> [args...]
 */
public class JvmRun {
    public static void main(String[] args) throws Exception {
        String cls = args.length > 0 ? args[0] : "com.github.catvod.spider.Hanquan";
        String ext = args.length > 1 ? args[1] : "";
        String method = args.length > 2 ? args[2] : "homeContent";
        android.app.Application app = new android.app.Application();
        try {
            Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
            io.getMethod("init", android.content.Context.class).invoke(null, app);
            System.out.println("[jvm] InitOrigin.init ok");
        } catch (Throwable t) {
            System.out.println("[jvm] InitOrigin.init failed: " + root(t));
        }
        Class<?> c = Class.forName(cls);
        try {
            Class<?> io2 = Class.forName("com.github.catvod.spider.InitOrigin");
            io2.getMethod("setClass", Class.class).invoke(null, com.github.catvod.spider.HideUtils.class);
            System.out.println("[jvm] InitOrigin.i = HideUtils (" + com.github.catvod.spider.DexNativeBridge.status() + ")");
        } catch (Throwable t) {
            System.out.println("[jvm] InitOrigin.setClass failed: " + root(t));
        }
        Object inst = c.getDeclaredConstructor().newInstance();
        try {
            Method init = c.getMethod("init", android.content.Context.class, String.class);
            init.invoke(inst, app, ext);
        } catch (Throwable t) {
            System.out.println("[jvm] init failed: " + root(t));
        }
        Object result;
        try {
            result = invoke(c, inst, method, args);
        } catch (java.lang.reflect.InvocationTargetException ite) {
            System.out.println("[jvm] " + method + " threw: " + root(ite));
            Throwable cause = ite.getCause();
            if (cause != null) cause.printStackTrace(System.out);
            System.exit(2);
            return;
        }
        System.out.println("[jvm] " + method + " result (" + (result == null ? "null" : result.toString().length() + " chars") + "):");
        System.out.println(result);
        System.exit(0);
    }

    static Object invoke(Class<?> c, Object inst, String method, String[] args) throws Exception {
        if ("homeContent".equals(method)) {
            return c.getMethod("homeContent", boolean.class).invoke(inst, true);
        } else if ("categoryContent".equals(method)) {
            String tid = args.length > 3 ? args[3] : "";
            String pg = args.length > 4 ? args[4] : "1";
            return c.getMethod("categoryContent", String.class, String.class, boolean.class, java.util.HashMap.class)
                    .invoke(inst, tid, pg, true, new java.util.HashMap<String, String>());
        } else if ("detailContent".equals(method)) {
            java.util.List<String> ids = java.util.Collections.singletonList(args.length > 3 ? args[3] : "");
            return c.getMethod("detailContent", java.util.List.class).invoke(inst, ids);
        } else if ("searchContent".equals(method)) {
            String wd = args.length > 3 ? args[3] : "";
            return c.getMethod("searchContent", String.class, boolean.class).invoke(inst, wd, true);
        } else if ("playerContent".equals(method)) {
            String flag = args.length > 3 ? args[3] : "";
            String id = args.length > 4 ? args[4] : "";
            return c.getMethod("playerContent", String.class, String.class, java.util.List.class)
                    .invoke(inst, flag, id, new java.util.ArrayList<String>());
        }
        throw new IllegalArgumentException("unknown method " + method);
    }

    static String root(Throwable t) {
        Throwable r = t;
        while (r.getCause() != null) r = r.getCause();
        return r.toString();
    }
}
