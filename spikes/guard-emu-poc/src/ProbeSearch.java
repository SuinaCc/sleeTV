import java.lang.reflect.Method;

/** Debug Hanquan search: inspect the raw search page and any swallowed error. */
public class ProbeSearch {
    public static void main(String[] args) throws Exception {
        String key = args.length > 0 ? args[0] : "流浪地球";
        android.app.Application app = new android.app.Application();
        Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
        io.getMethod("init", android.content.Context.class).invoke(null, app);
        Class<?> hq = Class.forName("com.github.catvod.spider.Hanquan");
        io.getMethod("setClass", Class.class).invoke(null, hq);
        Method zH = hq.getDeclaredMethod("zH", String.class);
        zH.setAccessible(true);
        String url = "https://www.jennyhow.com/search.php?searchword=" + java.net.URLEncoder.encode(key, "UTF-8") + "&_idc_pass=abcdef";
        String html = (String) zH.invoke(null, url);
        System.out.println("search zH len=" + html.length());
        System.out.println(html.substring(0, Math.min(500, html.length())));
        Method M = hq.getDeclaredMethod("M", String.class);
        M.setAccessible(true);
        Object r = M.invoke(hq.getDeclaredConstructor().newInstance(), key);
        System.out.println("M -> " + r);
        System.exit(0);
    }
}
