import java.lang.reflect.Method;

/** Compare HideUtils.decrypt(ext) vs TM.KJ(ext). */
public class KjProbe {
    public static void main(String[] args) throws Exception {
        String ext = args[0];
        Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
        io.getMethod("init", android.content.Context.class).invoke(null, new android.app.Application());
        io.getMethod("setClass", Class.class).invoke(null, com.github.catvod.spider.HideUtils.class);
        String d1 = (String) Class.forName("com.github.catvod.spider.HideUtils")
                .getMethod("decrypt", String.class).invoke(null, ext);
        System.out.println("[kj] HideUtils.decrypt len=" + d1.length() + " validTail=" + tail(d1));
        Class<?> tm = Class.forName("com.github.catvod.spider.merge.TM");
        String d2 = (String) tm.getMethod("KJ", String.class).invoke(null, ext);
        System.out.println("[kj] TM.KJ len=" + d2.length() + " validTail=" + tail(d2));
        System.out.println("[kj] equal=" + d1.equals(d2));
        if (!d1.equals(d2)) {
            System.out.println("[kj] KJ tail: " + d2.substring(Math.max(0, d2.length() - 60)));
        }
        System.exit(0);
    }

    static String tail(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = Math.max(0, s.length() - 24); i < s.length(); i++) {
            b.append(String.format("%04x ", (int) s.charAt(i)));
        }
        return b.toString();
    }
}
