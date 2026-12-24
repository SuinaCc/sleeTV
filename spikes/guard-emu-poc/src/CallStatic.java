import java.lang.reflect.*;
public class CallStatic {
    public static void main(String[] a) throws Exception {
        android.app.Application app = new android.app.Application();
        Class<?> io=Class.forName("com.github.catvod.spider.InitOrigin");
        io.getMethod("init", android.content.Context.class).invoke(null, app);
        Class<?> c=Class.forName(a[0]);
        Class<?> pt = String.class;
        Method m=c.getMethod(a[1], pt);
        try {
            Object r=m.invoke(null, a.length>2?a[2]:"");
            System.out.println("result="+r);
        } catch (InvocationTargetException e) {
            e.getCause().printStackTrace(System.out);
        }
        System.exit(0);
    }
}
