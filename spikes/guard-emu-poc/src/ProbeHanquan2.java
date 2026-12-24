import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.HashMap;

/** Debug helper: replay Hanquan.categoryContent step by step to expose the failing call. */
public class ProbeHanquan2 {
    public static void main(String[] args) throws Exception {
        Class<?> hq = Class.forName("com.github.catvod.spider.Hanquan");
        Method yq = hq.getDeclaredMethod("yq", String.class);
        yq.setAccessible(true);
        String url;
        try {
            url = (String) yq.invoke(null, "/hxq/1.html");
            System.out.println("yq -> " + url);
        } catch (Throwable t) { t.printStackTrace(System.out); return; }

        Method zH = hq.getDeclaredMethod("zH", String.class);
        zH.setAccessible(true);
        String html = (String) zH.invoke(null, url);
        System.out.println("zH len=" + html.length());

        Class<?> pt = Class.forName("com.github.catvod.spider.merge.Pt");
        Method pyq = pt.getDeclaredMethod("yq", String.class);
        pyq.setAccessible(true);
        Class<?> hb = Class.forName("com.github.catvod.spider.merge.hB");
        Object doc = pyq.invoke(null, html);
        Method t0 = hq.getDeclaredMethod("t0", hb);
        t0.setAccessible(true);
        Object list;
        try {
            list = t0.invoke(null, doc);
            System.out.println("t0 size=" + ((java.util.List<?>) list).size());
        } catch (Throwable t) { t.printStackTrace(System.out); return; }

        Class<?> f10 = Class.forName("com.github.catvod.spider.merge.f1");
        Object o = f10.getDeclaredConstructor().newInstance();
        Method dT = f10.getDeclaredMethod("dT", int.class, int.class, int.class, int.class);
        dT.setAccessible(true);
        try {
            dT.invoke(o, 1, 2, 24, 0);
            Method b = f10.getDeclaredMethod("b", java.util.List.class);
            b.setAccessible(true);
            b.invoke(o, list);
            String s = (String) f10.getMethod("toString").invoke(o);
            System.out.println("toString len=" + s.length());
            System.out.println(s.substring(0, Math.min(300, s.length())));
        } catch (Throwable t) { t.printStackTrace(System.out); }

        // Now call the real instance method.
        Object inst = hq.getDeclaredConstructor().newInstance();
        try {
            Method m = hq.getMethod("categoryContent", String.class, String.class, boolean.class, HashMap.class);
            Object r = m.invoke(inst, "/hxq/1.html", "1", true, new HashMap<String, String>());
            String s = String.valueOf(r);
            System.out.println("categoryContent len=" + s.length() + " : " + s.substring(0, Math.min(200, s.length())));
        } catch (Throwable t) { t.printStackTrace(System.out); }
    }
}
