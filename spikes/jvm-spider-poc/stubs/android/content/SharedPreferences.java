package android.content;

/** Minimal stub mirroring android.content.SharedPreferences. */
public interface SharedPreferences {
    Editor edit();
    int getInt(String key, int defValue);
    long getLong(String key, long defValue);

    interface Editor {
        Editor putInt(String key, int value);
        Editor putLong(String key, long value);
        boolean commit();
    }
}
