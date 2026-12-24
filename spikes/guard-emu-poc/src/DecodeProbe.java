import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.List;
import java.util.jar.JarEntry;
import java.util.jar.JarFile;

/** Decode obfuscated strings from the decrypted dex using its own string decoder. */
public class DecodeProbe {
    public static void main(String[] args) throws Exception {
        Class<?> io = Class.forName("com.github.catvod.spider.InitOrigin");
        Field sf = io.getDeclaredField("short");
        sf.setAccessible(true);
        short[] table = (short[]) sf.get(null);

        // find decoder: static String xxx(short[], int, int, int)
        Class<?> decoderClass = null;
        Method decoder = null;
        String jarPath = args.length > 0 ? args[0] : "work/decrypted.jar";
        try (JarFile jf = new JarFile(jarPath)) {
            Enumeration<JarEntry> en = jf.entries();
            while (en.hasMoreElements()) {
                String name = en.nextElement().getName();
                if (!name.endsWith(".class") || name.contains("$")) continue;
                String cn = name.substring(0, name.length() - 6).replace('/', '.');
                try {
                    Class<?> c = Class.forName(cn);
                    for (Method m : c.getDeclaredMethods()) {
                        Class<?>[] pt = m.getParameterTypes();
                        if (Modifier.isStatic(m.getModifiers()) && m.getReturnType() == String.class
                                && pt.length == 4 && pt[0] == short[].class
                                && pt[1] == int.class && pt[2] == int.class && pt[3] == int.class) {
                            m.setAccessible(true);
                            decoderClass = c;
                            decoder = m;
                            break;
                        }
                    }
                    if (decoder != null) break;
                } catch (Throwable ignored) {}
            }
        }
        System.out.println("decoder=" + (decoder == null ? "null" : decoderClass.getName() + "." + decoder.getName()));
        if (decoder == null) return;

        // args: triplets start len key
        List<int[]> triples = new ArrayList<>();
        for (int i = 1; i + 2 < args.length; i += 3) {
            if (i + 2 < args.length)
                triples.add(new int[]{Integer.parseInt(args[i]), Integer.parseInt(args[i + 1]), Integer.parseInt(args[i + 2])});
        }
        for (int[] t : triples) {
            try {
                Object r = decoder.invoke(null, table, t[0], t[1], t[2]);
                System.out.println(t[0] + "," + t[1] + "," + t[2] + " -> " + r);
            } catch (Throwable e) {
                System.out.println(t[0] + "," + t[1] + "," + t[2] + " !! " + e);
            }
        }
    }
}
