package android.content.pm;

public class Signature {
    private final byte[] data;
    public Signature(byte[] data) { this.data = data == null ? new byte[0] : data; }
    public byte[] toByteArray() { return data; }
    public String toCharsString() {
        StringBuilder sb = new StringBuilder();
        for (byte b : data) sb.append(String.format("%02x", b));
        return sb.toString();
    }
    @Override public int hashCode() { return java.util.Arrays.hashCode(data); }
    @Override public boolean equals(Object o) { return o instanceof Signature && java.util.Arrays.equals(data, ((Signature) o).data); }
}
