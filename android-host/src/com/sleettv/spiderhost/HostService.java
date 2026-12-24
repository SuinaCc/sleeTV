package com.sleettv.spiderhost;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Foreground service that owns the local SpiderHost TCP endpoint.
 *
 * The socket only binds to 127.0.0.1 inside the Android runtime and is reached
 * from Windows through `adb forward tcp:PORT tcp:PORT`; every request must carry
 * the random token passed by the Windows host via the launch intent.
 */
public class HostService extends Service {

    public static final int DEFAULT_PORT = 17980;
    private static final String TAG = "SleeTVHost";

    private static volatile String token = "";
    private ServerSocket server;
    private ExecutorService pool;
    private SpiderHost host;
    private Thread acceptThread;

    public static int portOf(Intent intent) {
        if (intent == null) return DEFAULT_PORT;
        int p = intent.getIntExtra("port", DEFAULT_PORT);
        return (p > 1024 && p < 65535) ? p : DEFAULT_PORT;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getStringExtra("token") != null) {
            token = intent.getStringExtra("token").trim();
        }
        ensureForeground();
        startIfNeeded(portOf(intent));
        return START_STICKY;
    }

    private void ensureForeground() {
        String channelId = "sleettv_host";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                NotificationChannel ch = new NotificationChannel(channelId, "SleeTV Spider Host", NotificationManager.IMPORTANCE_LOW);
                ch.setDescription("TVBox Spider 运行时宿主");
                nm.createNotificationChannel(ch);
            }
        }
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, channelId)
                : new Notification.Builder(this);
        b.setContentTitle("SleeTV Spider Host").setContentText("Spider 运行时正在运行").setSmallIcon(android.R.drawable.stat_notify_sync);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForeground(1, b.build());
        } else {
            startForeground(1, b.getNotification());
        }
    }

    private synchronized void startIfNeeded(int port) {
        if (server != null) return;
        host = new SpiderHost(getApplicationContext());
        // Up to 4 concurrent spider requests (different sites are independent instances);
        // the host map itself serializes per-instance lifecycle/invocation.
        pool = Executors.newFixedThreadPool(4);
        try {
            server = new ServerSocket(port, 16, InetAddress.getByName("127.0.0.1"));
            Log.i(TAG, "Spider host listening on 127.0.0.1:" + port);
        } catch (Exception e) {
            Log.e(TAG, "无法绑定端口 " + port + ": " + e, e);
            return;
        }
        acceptThread = new Thread(new Runnable() {
            @Override
            public void run() {
                acceptLoop();
            }
        }, "sleettv-accept");
        acceptThread.start();
    }

    private void acceptLoop() {
        while (true) {
            try {
                final Socket sock = server.accept();
                pool.execute(new Runnable() {
                    @Override
                    public void run() {
                        handleConnection(sock);
                    }
                });
            } catch (Exception e) {
                if (server == null || server.isClosed()) break;
                Log.w(TAG, "accept 失败: " + e);
            }
        }
    }

    private void handleConnection(Socket sock) {
        try (Socket s = sock) {
            s.setSoTimeout(300000);
            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
            String line = in.readLine();
            if (line == null) return;
            JSONObject resp;
            try {
                JSONObject req = new JSONObject(line);
                String tk = req.optString("token", "");
                if (token.isEmpty() || !token.equals(tk)) {
                    resp = new JSONObject();
                    resp.put("ok", false);
                    JSONObject err = new JSONObject();
                    err.put("kind", "unauthorized");
                    err.put("message", "无效的会话令牌");
                    resp.put("error", err);
                } else {
                    if ("shutdown".equals(req.optString("cmd", ""))) {
                        resp = new JSONObject();
                        resp.put("ok", true);
                        resp.put("data", new JSONObject().put("shutdown", true));
                        // respond first, then stop
                        OutputStream os = s.getOutputStream();
                        os.write((resp.toString() + "\n").getBytes(StandardCharsets.UTF_8));
                        os.flush();
                        new Thread(new Runnable() {
                            @Override
                            public void run() {
                                stopSelf();
                            }
                        }).start();
                        return;
                    }
                    resp = host.handle(req);
                }
            } catch (Exception e) {
                resp = new JSONObject();
                resp.put("ok", false);
                JSONObject err = new JSONObject();
                err.put("kind", "bad_request");
                err.put("message", String.valueOf(e));
                resp.put("error", err);
            }
            OutputStream os = s.getOutputStream();
            os.write((resp.toString() + "\n").getBytes(StandardCharsets.UTF_8));
            os.flush();
        } catch (Throwable t) {
            Log.w(TAG, "连接处理异常: " + t, t);
        }
    }

    @Override
    public void onDestroy() {
        try {
            if (server != null) server.close();
        } catch (Throwable ignored) {
        }
        server = null;
        if (pool != null) pool.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
