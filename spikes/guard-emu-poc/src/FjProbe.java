import java.lang.reflect.Method;

/** Probe fj.t0 split delimiters and mimic its split on candidate URLs. */
public class FjProbe {
    public static void main(String[] args) throws Exception {
        Class<?> fj = Class.forName("com.github.catvod.spider.merge.fj");
        Method arr = null;
        for (Method m : fj.getMethods()) {
            if (m.getParameterCount() == 0 && m.getReturnType() == short[].class) arr = m;
        }
        System.out.println("array getter = " + arr);
        short[] s = (short[]) arr.invoke(null);
        System.out.println("array len = " + s.length);
        Method d1 = null, d2 = null;
        Class<?> c1 = Class.forName("com.github.catvod.spider.\ufed9\ufea1\ufec9\u0628");
        for (Method m : c1.getMethods()) if (m.getParameterCount() == 4 && m.getParameterTypes()[0] == short[].class) d1 = m;
        Class<?> c2 = Class.forName("com.github.catvod.parser.\ufe95\ufecd\u062b\ufe99");
        for (Method m : c2.getMethods()) if (m.getParameterCount() == 4 && m.getParameterTypes()[0] == short[].class) d2 = m;
        System.out.println("d1=" + d1 + " d2=" + d2);
        String x = (String) d1.invoke(null, s, 204, 2, 474);
        String y = (String) d2.invoke(null, s, 206, 1, 612);
        System.out.println("x=[" + x + "] len=" + x.length());
        System.out.println("y=[" + y + "] len=" + y.length());
        String url = "https://apibfzy.com/api.php/provide/vod/";
        String[] a = url.split(x);
        System.out.println("split x parts=" + a.length);
        if (a.length > 1) System.out.println("second=[" + a[1] + "] -> split y parts=" + a[1].split(y).length);
        System.exit(0);
    }
}
