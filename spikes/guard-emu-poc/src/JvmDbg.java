import java.lang.reflect.Method;
public class JvmDbg {
    public static void main(String[] args) throws Exception {
        System.out.println("args=" + java.util.Arrays.toString(args));
        android.app.Application app = new android.app.Application();
        Class<?> c = Class.forName(args[0]);
        Object inst = c.getDeclaredConstructor().newInstance();
        Method init = c.getMethod("init", android.content.Context.class, String.class);
        init.invoke(inst, app, "");
        System.out.println("init done");
        Method m = c.getMethod("categoryContent", String.class, String.class, boolean.class, java.util.HashMap.class);
        Object r = m.invoke(inst, "/hxq/1.html", "1", true, new java.util.HashMap<String,String>());
        System.out.println("len=" + String.valueOf(r).length() + " " + String.valueOf(r).substring(0, Math.min(120, String.valueOf(r).length())));
    }
}
