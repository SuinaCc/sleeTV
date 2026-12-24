import java.lang.reflect.Field;
import java.lang.reflect.Method;

/** Probe TM static state: SN construction, decode helpers. */
public class TMProbe {
    public static void main(String[] args) throws Exception {
        Class<?> tm = Class.forName("com.github.catvod.spider.merge.TM");
        Field sn = tm.getField("SN");
        String v = (String) sn.get(null);
        System.out.println("SN.length=" + v.length());
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            if (c < 0x20 || c > 0x7e) sb.append(String.format("\\u%04x", (int) c));
            else sb.append(c);
        }
        System.out.println("SN=" + sb);
        Field yq = tm.getField("yq");
        Object yv = yq.get(null);
        System.out.println("yq=" + yv);
        Field nf = tm.getField("N");
        System.out.println("N=" + nf.get(null));
        Field zf = tm.getField("zH");
        System.out.println("zH=" + zf.get(null));
        Field tf = tm.getField("tF");
        System.out.println("tF=" + tf.get(null));

        // probe decoder \u062d\ufe99\u062c\u0645
        Class<?> dec = Class.forName("com.github.catvod.spider.\u064a\u0645\ufed9\u062c");
        Method m = null;
        for (Method mm : dec.getMethods()) {
            Class<?>[] pt = mm.getParameterTypes();
            if (pt.length == 4 && pt[0] == short[].class) m = mm;
        }
        System.out.println("decoder=" + m);
        short[] arr2 = new short[5];
        arr2[0] = (short) 0xf40b;
        arr2[1] = (short) 0x0b00;
        arr2[2] = 0;
        arr2[3] = 1;
        arr2[4] = 65;
        for (int key : new int[] { 0, 3001 }) {
            Object r = m.invoke(null, arr2, 0, 5, key);
            String s = (String) r;
            StringBuilder b = new StringBuilder();
            for (char c : s.toCharArray()) b.append(String.format("\\u%04x", (int) c));
            System.out.println("key=" + key + " -> " + b);
        }
        System.exit(0);
    }
}
