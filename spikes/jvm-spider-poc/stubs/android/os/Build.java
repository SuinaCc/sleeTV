package android.os;

/** Minimal stub mirroring android.os.Build (only what the Guard shell reads). */
public class Build {
    /** Reports an ARM64 device so the Guard picks assets/ftyguard_v8.so. */
    public static final String CPU_ABI = "arm64-v8a";
    public static final String CPU_ABI2 = "";

    public static class VERSION {
        public static final int SDK_INT = 33;
    }
}
