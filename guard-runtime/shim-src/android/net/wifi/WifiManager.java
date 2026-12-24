package android.net.wifi;

public class WifiManager {
    public WifiInfo getConnectionInfo() { return new WifiInfo(); }
    public static class WifiInfo {
        public String getSSID() { return "SleeTV"; }
        public String getBSSID() { return "00:00:00:00:00:00"; }
        public String getMacAddress() { return "00:00:00:00:00:00"; }
        public int getIpAddress() { return 0; }
    }
}
