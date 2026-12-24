package com.sleettv.spiderhost;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.widget.TextView;

public class MainActivity extends Activity {

    private TextView status;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        status = new TextView(this);
        status.setPadding(48, 120, 48, 48);
        status.setTextSize(18f);
        status.setText("SleeTV Spider Host\n正在启动本地 Spider 服务…");
        setContentView(status);

        startHost(getIntent());
        setStatus("SleeTV Spider Host 运行中\n端口: " + HostService.portOf(getIntent()) + "\n仅监听 127.0.0.1，需令牌访问");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        startHost(intent);
        setStatus("SleeTV Spider Host 运行中\n端口: " + HostService.portOf(intent) + "\n令牌已刷新");
    }

    private void startHost(Intent intent) {
        Intent svc = new Intent(this, HostService.class);
        svc.putExtra("token", intent.getStringExtra("token"));
        svc.putExtra("port", HostService.portOf(intent));
        startForegroundService(svc);
    }

    private void setStatus(String text) {
        if (status != null) status.setText(text);
    }
}
