import java.lang.reflect.*;
public class ProbeT4 {
    public static void main(String[] a) throws Exception {
        android.app.Application app = new android.app.Application();
        Class<?> io=Class.forName("com.github.catvod.spider.InitOrigin");
        io.getMethod("init", android.content.Context.class).invoke(null, app);
        Class<?> c=Class.forName("com.github.catvod.spider.T4");
        io.getMethod("setClass", Class.class).invoke(null, c);
        Object inst=c.getDeclaredConstructor().newInstance();
        String ext=a.length>0?a[0]:"rfOIzPkSUkANv6AT2prC8aD6+WjK3tPozSUvL572";
        c.getMethod("init", android.content.Context.class, String.class).invoke(inst, app, ext);
        System.out.println("--- fields after init ---");
        for (Field f: c.getDeclaredFields()) {
            f.setAccessible(true);
            if (java.lang.reflect.Modifier.isStatic(f.getModifiers())) continue;
            Object v=f.get(inst);
            String s=String.valueOf(v);
            if (s.length()>200) s=s.substring(0,200);
            System.out.println(f.getName()+" = "+s);
        }
        System.exit(0);
    }
}
