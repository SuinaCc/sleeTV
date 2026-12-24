package android.content;

import java.util.Map;
import java.util.Set;

public interface SharedPreferences {
    Editor edit();
    int getInt(String key, int defValue);
    long getLong(String key, long defValue);
    float getFloat(String key, float defValue);
    boolean getBoolean(String key, boolean defValue);
    String getString(String key, String defValue);
    Set<String> getStringSet(String key, Set<String> defValues);
    Map<String, ?> getAll();
    boolean contains(String key);

    interface Editor {
        Editor putInt(String key, int value);
        Editor putLong(String key, long value);
        Editor putFloat(String key, float value);
        Editor putBoolean(String key, boolean value);
        Editor putString(String key, String value);
        Editor putStringSet(String key, Set<String> values);
        Editor remove(String key);
        Editor clear();
        boolean commit();
        void apply();
    }
}
