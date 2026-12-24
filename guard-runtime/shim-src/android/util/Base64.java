package android.util;

public class Base64 {
    public static final int DEFAULT = 0;
    public static final int NO_PADDING = 1;
    public static final int NO_WRAP = 2;
    public static final int CRLF = 4;
    public static final int URL_SAFE = 8;
    public static final int NO_CLOSE = 16;

    private static java.util.Base64.Encoder enc(int flags) {
        java.util.Base64.Encoder e = (flags & URL_SAFE) != 0 ? java.util.Base64.getUrlEncoder() : java.util.Base64.getEncoder();
        if ((flags & NO_PADDING) != 0) e = e.withoutPadding();
        return e;
    }
    private static java.util.Base64.Decoder dec(int flags) {
        return (flags & URL_SAFE) != 0 ? java.util.Base64.getUrlDecoder() : java.util.Base64.getDecoder();
    }
    public static String encodeToString(byte[] input, int flags) { return enc(flags).encodeToString(input); }
    public static String encodeToString(byte[] input, int offset, int len, int flags) {
        byte[] copy = new byte[len];
        System.arraycopy(input, offset, copy, 0, len);
        return enc(flags).encodeToString(copy);
    }
    public static byte[] encode(byte[] input, int flags) { return enc(flags).encode(input); }
    public static byte[] decode(String str, int flags) {
        try { return dec(flags).decode(str); } catch (IllegalArgumentException e) { return dec(flags).decode(str.replaceAll("\\s", "")); }
    }
    public static byte[] decode(byte[] input, int flags) { return decode(new String(input), flags); }
    public static byte[] decode(byte[] input, int offset, int len, int flags) {
        return decode(new String(input, offset, len), flags);
    }
}
