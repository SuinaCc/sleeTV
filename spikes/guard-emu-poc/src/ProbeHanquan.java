import java.lang.reflect.Method;
import java.util.Map;

/** Debug helper: invoke Hanquan's private parsing helpers to find where the empty page comes from. */
public class ProbeHanquan {
    public static void main(String[] args) throws Exception {
        Class<?> hq = Class.forName("com.github.catvod.spider.Hanquan");
        Method zH = hq.getDeclaredMethod("zH", String.class);
        zH.setAccessible(true);
        String html = (String) zH.invoke(null, "https://www.jennyhow.com/hxq/1.html");
        System.out.println("zH len=" + html.length());
        if (html.isEmpty()) return;

        Class<?> pt = Class.forName("com.github.catvod.spider.merge.Pt");
        Method yq = pt.getDeclaredMethod("yq", String.class);
        yq.setAccessible(true);
        Object doc;
        try {
            doc = yq.invoke(null, html);
            System.out.println("Pt.yq -> " + (doc == null ? "null" : doc.getClass().getName()));
        } catch (Throwable t) {
            System.out.println("Pt.yq FAILED:");
            t.printStackTrace(System.out);
            return;
        }
        Method t0 = hq.getDeclaredMethod("t0", doc.getClass());
        t0.setAccessible(true);
        try {
            Object list = t0.invoke(null, doc);
            System.out.println("t0 -> " + list);
        } catch (Throwable t) {
            System.out.println("t0 FAILED:");
            t.printStackTrace(System.out);
        }
    }
}
