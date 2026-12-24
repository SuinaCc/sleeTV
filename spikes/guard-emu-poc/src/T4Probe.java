import java.lang.reflect.Method;

/** Probe T4 internals: what URL string is passed into fj.t0, and where the AIOOBE comes from. */
public class T4Probe {
    public static void main(String[] args) throws Exception {
        String ext = args.length > 0 ? args[0] : "";
        android.app.Application app = new android.app.Application();
        try {
            Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
            io.getMethod("init", android.content.Context.class).invoke(null, app);
            io.getMethod("setClass", Class.class).invoke(null, com.github.catvod.spider.HideUtils.class);
        } catch (Throwable t) {
            System.out.println("[probe] InitOrigin: " + t);
        }
        Class<?> t4 = Class.forName("com.github.catvod.spider.T4");
        Object inst = t4.getDeclaredConstructor().newInstance();
        try {
            t4.getMethod("init", android.content.Context.class, String.class).invoke(inst, app, ext);
            System.out.println("[probe] init ok");
        } catch (Throwable t) {
            System.out.println("[probe] init threw: " + t);
        }
        for (java.lang.reflect.Field f : t4.getDeclaredFields()) {
            if (java.lang.reflect.Modifier.isStatic(f.getModifiers())) continue;
            f.setAccessible(true);
            Object v = f.get(inst);
            String sv = String.valueOf(v);
            if (sv.length() > 120) sv = sv.substring(0, 120) + "...";
            System.out.println("[probe] field " + f.getName() + " (" + f.getType().getSimpleName() + ") = " + sv);
        }
        String url = (String) t4.getMethod("\ufe95\u0640\ufed5\ufec1", Object.class).invoke(null, inst);
        System.out.println("[probe] url string = [" + url + "] len=" + (url == null ? -1 : url.length()));
        @SuppressWarnings("unchecked")
        java.util.HashMap<String, String> m1 = (java.util.HashMap<String, String>) t4.getMethod("\ufeb1\u0635\u0634\u0640", Object.class).invoke(null, inst);
        System.out.println("[probe] map1 = " + m1);
        try {
            Object r = t4.getMethod("\ufec1\u0644\ufeb9\ufead", Object.class).invoke(null, inst);
            System.out.println("[probe] int method = " + r);
        } catch (Throwable t) {
            System.out.println("[probe] int method threw: " + t);
        }
        try {
            Class<?> fj = Class.forName("com.github.catvod.spider.merge.fj");
            Object out = fj.getMethod("t0", String.class, java.util.Map.class, java.util.Map.class).invoke(null, url, m1, null);
            System.out.println("[probe] fj.t0 -> " + (out == null ? "null" : out.toString().substring(0, Math.min(300, out.toString().length()))));
        } catch (Throwable t) {
            System.out.println("[probe] fj.t0 threw: " + t);
            Throwable c = t.getCause();
            if (c != null) c.printStackTrace(System.out);
        }
        System.exit(0);
    }
}
