/** Standalone check of the unidbg-backed HideUtils bridge (no spider threads involved). */
public class BridgeTest {
    public static void main(String[] args) throws Exception {
        String ext = args.length > 0 ? args[0] : "rfOIzPkSUkANv6AT2prC8aD6+WjK3tPozSUvL572";
        Class<?> h = Class.forName("com.github.catvod.spider.HideUtils");
        long t0 = System.currentTimeMillis();
        String out = (String) h.getMethod("decrypt", String.class).invoke(null, ext);
        System.out.println("decrypt(" + ext.length() + " chars) -> " + out);
        System.out.println("ms=" + (System.currentTimeMillis() - t0));
        String enc = (String) h.getMethod("encrypt", String.class).invoke(null, "hello-world");
        System.out.println("encrypt -> " + enc);
        if (enc != null) {
            String back = (String) h.getMethod("decrypt", String.class).invoke(null, enc);
            System.out.println("roundtrip -> " + back);
        }
        int[] in = new int[]{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16};
        int[] cr = (int[]) h.getMethod("calcResult", int[].class).invoke(null, (Object) in);
        System.out.println("calcResult -> " + (cr == null ? "null" : java.util.Arrays.toString(cr)));
        System.out.println("status=" + com.github.catvod.spider.DexNativeBridge.status());
        System.exit(0);
    }
}
