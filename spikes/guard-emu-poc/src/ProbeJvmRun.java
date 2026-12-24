import java.lang.reflect.Method;
import java.util.HashMap;

/** Debug: replicate JvmRun exactly (fresh JVM, init first, then categoryContent). */
public class ProbeJvmRun {
    public static void main(String[] args) throws Exception {
        String cls = args.length > 0 ? args[0] : "com.github.catvod.spider.Hanquan";
        boolean doInit = !(args.length > 1 && "noinit".equals(args[1]));
        android.app.Application app = new android.app.Application();
        Class<?> c = Class.forName(cls);
        Object inst = c.getDeclaredConstructor().newInstance();
        if (doInit) {
            try {
                Method init = c.getMethod("init", android.content.Context.class, String.class);
                init.invoke(inst, app, "");
                System.out.println("[probe] init ok");
            } catch (Throwable t) {
                System.out.println("[probe] init failed: " + t);
                t.printStackTrace(System.out);
            }
        }
        String tid = args.length > 2 ? args[2] : "/hxq/1.html";
        try {
            Method m = c.getMethod("categoryContent", String.class, String.class, boolean.class, HashMap.class);
            Object r = m.invoke(inst, tid, "1", true, new HashMap<String, String>());
            System.out.println("[probe] categoryContent (" + String.valueOf(r).length() + " chars): " + String.valueOf(r).substring(0, Math.min(160, String.valueOf(r).length())));
        } catch (Throwable t) {
            t.printStackTrace(System.out);
        }
    }
}
