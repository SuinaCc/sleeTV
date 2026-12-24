package android.database;

public interface Cursor {
    void close();
    int getInt(int a0);
    java.lang.String getString(int a0);
    boolean moveToFirst();
}
