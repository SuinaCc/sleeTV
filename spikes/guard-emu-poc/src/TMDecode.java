import java.lang.reflect.Field;
import java.lang.reflect.Method;

/** Decode the three reflective method names that TM looks up on InitOrigin.i. */
public class TMDecode {
    public static void main(String[] args) throws Exception {
        Class<?> tm = Class.forName("com.github.catvod.spider.merge.TM");
        Field f = tm.getDeclaredField("short");
        f.setAccessible(true);
        short[] table = (short[]) f.get(null);

        // (encrypt)  \ufe8e\ufed5\u0627\u064a.\ufeed\u0648\ufea1\u0645(short, 916, 7, 1891)
        invoke("com.github.catvod.spider.merge.\uFE8E\uFED5\u0627\u064A", "\uFEED\u0648\uFEA1\u0645", table, 916, 7, 1891);
        // (calcResult) \u0644\u0633\u0646\u0641.\ufeed\u064a\u062e\ufeb1(short, 991, 10, 2900)
        invoke("com.github.catvod.parser.\u0644\u0633\u0646\u0641", "\uFEED\u064A\u062E\uFEB1", table, 991, 10, 2900);
        // (decrypt) \u0627\ufeab\ufead\u062d.\u0641\u0631\ufee1\u0635(TM.short, 1021, 7, 2873)
        invoke("com.github.catvod.spider.\u0627\uFEAB\uFEAD\u062D", "\u0641\u0631\uFEE1\u0635", table, 1021, 7, 2873);
    }

    static void invoke(String cls, String method, short[] table, int start, int len, int key) {
        try {
            Class<?> c = Class.forName(cls);
            Method m = c.getDeclaredMethod(method, short[].class, int.class, int.class, int.class);
            m.setAccessible(true);
            String r = (String) m.invoke(null, table, start, len, key);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < r.length(); i++) {
                char ch = r.charAt(i);
                if (ch < 128) sb.append(ch);
                else sb.append(String.format("\\u%04X", (int) ch));
            }
            System.out.println(cls + " " + start + "," + len + "," + key + " -> len=" + r.length() + " name=" + sb);
        } catch (Throwable t) {
            System.out.println("ERR " + cls + ": " + t);
            Throwable cause = t.getCause();
            if (cause != null) cause.printStackTrace(System.out);
        }
    }
}
