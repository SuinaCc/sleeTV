package dalvik.system;

/** Minimal stub mirroring dalvik.system.DexClassLoader. */
public class DexClassLoader extends ClassLoader {
    public DexClassLoader(String dexPath, String optimizedDirectory, String librarySearchPath, ClassLoader parent) {
        super(parent);
    }
}
