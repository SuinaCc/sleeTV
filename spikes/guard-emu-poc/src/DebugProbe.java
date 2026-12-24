import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.Map;

/** Debug helper: call XM.G / XM.N directly to surface swallowed exceptions. */
public class DebugProbe {
    public static void main(String[] args) throws Exception {
        String url = args.length > 0 ? args[0] : "https://www.jennyhow.com/hxq/1.html";
        Class<?> xm = Class.forName("com.github.catvod.spider.merge.XM");
        Method n = xm.getDeclaredMethod("N");
        n.setAccessible(true);
        try {
            Object client = n.invoke(null);
            System.out.println("XM.N() = " + client);
        } catch (Throwable t) {
            t.printStackTrace(System.out);
        }
        Method g = xm.getDeclaredMethod("G", String.class, Map.class);
        g.setAccessible(true);
        Map<String, String> headers = new HashMap<>();
        headers.put("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
        headers.put("Referer", "https://www.jennyhow.com");
        try {
            Object body = g.invoke(null, url, headers);
            String s = String.valueOf(body);
            System.out.println("XM.G len=" + s.length());
            System.out.println(s.substring(0, Math.min(400, s.length())));
        } catch (Throwable t) {
            t.printStackTrace(System.out);
        }
    }
}
