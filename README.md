# SleeTV

SleeTV 是一个基于 **Rust + Tauri 2 + React + TypeScript** 的 Windows 桌面影视聚合与播放客户端，参考 TVBox 的产品形态，面向能够自行准备合法授权配置源的技术用户。

**一个 `SleeTV.exe` 即可运行**：内置轻量 Guard Runtime 与 JS Spider Runtime，无需第三方模拟器、无需 Android 桌面、无需手动安装 APK。

## 特性

- **TVBox 配置导入**：多仓配置导入、解析、启停与失败隔离
- **点播浏览**：分类、海报墙、详情、线路与选集
- **播放**：HLS / MP4 / 常见直链内置播放，支持 UA / Referer 注入与 m3u8 重写
- **直播**：M3U / M3U8 / TXT 直播源与换台
- **搜索**：跨已启用仓库的聚合搜索
- **个人数据**：收藏、观看历史与断点续播
- **外部播放器**：PotPlayer、VLC、mpv、MPC-HC、系统默认及自定义播放器
- **界面**：现代桌面视觉、深浅主题、高 DPI 适配
- **本地优先**：数据保存在 `%APPDATA%\SleeTV`，无账号、无服务端、不上传观看行为

## 内置 Spider 运行时

### Guard Runtime（加固 TVBox Spider，免模拟器）

面向饭太硬等 `csp_*Guard` 加固插件（加密 Dex + ARM Native 解密器）：

- 不启动任何 Android 模拟器或 Android 桌面，不安装宿主 APK，不依赖 adb / 第三方软件
- 首次访问 Guard 站点时，应用自动解压内置组件（约 53.6 MB）并启动本机 JVM 侧车进程
- 流程：`unidbg` 指令级模拟壳的 native 解密方法还原出 `classes.dex` → 修补后的 `dex2jar` 翻译为 JVM 字节码 → 宿主机 JVM 加载并反射调用 Spider 接口，Android / CatVod API 由内置 shim 提供
- 解密结果按插件缓存，二次进入直接命中缓存（约 0.15 秒）
- 资源占用：GuardHost 加载插件后进程内存约 88 MB

### JS Runtime（drpy / drpy2）

- 内置 `drpy2`、`cheerio`、`crypto-js` 打包产物，由本机 Node.js 子进程执行
- Node 路径可在设置中指定；检测顺序包括程序数据目录下的 `js_runtime/node.exe` 与系统常见安装位置

### 本地媒体代理

- 内置本地代理处理播放请求，按站点注入请求头、重写 m3u8 分片地址，并兼容部分特殊占位播放地址

## 兼容情况

以饭太硬配置的 46 个 `csp_*Guard` 站点批量实测（v3）：

| 结果 | 数量 |
|---|---|
| 直接解析出真实可播放地址 | 14 |
| 可完整运行但未直接返回可播地址（B 站系公开 API 波动等） | 9 |
| 可到详情、播放为空 | 5 |
| 详情为空 | 3 |
| 列表为空 | 8 |
| 首页为空 | 6 |
| 仅磁力 | 1 |

全部 46 个站点均能被真实加载并返回可复现状态，无「无法加载 / 运行时缺失」类失败；其余空项多为站点端接口变化或风控所致，可继续逐站适配。

## 运行与构建

### 直接运行

使用构建产物（如 `release/` 下的便携版或安装包）启动即可，首次访问 Guard 站点时自动准备运行时组件。

### 从源码构建

环境要求：

1. Rust stable 工具链
2. Visual Studio Build Tools（C++ 桌面开发工作负载）与 Windows SDK
3. Node.js 22 与 pnpm
4. WebView2 Runtime

```bash
pnpm install
pnpm tauri dev      # 开发模式
pnpm tauri build    # 构建 release 与 NSIS 安装包
```

Guard Runtime 的内嵌包已提交在 `src-tauri/resources/guard-runtime.zip`；如需重建运行时组件，可运行 `guard-runtime/tools/build_runtime.py`（依赖本机 JDK 与 `guard-runtime/lib/` 下的库）。

## 项目结构

```
src/                     React + TypeScript 前端（页面、组件、样式、状态）
src-tauri/               Tauri 2 / Rust 后端
  src/adapters.rs        TVBox 配置解析与站点分类
  src/spider.rs          Guard Runtime 生命周期、内嵌包解压、本地 JSON-RPC、结果归一化
  src/jsruntime.rs       drpy JS Spider 运行时
  src/media.rs / proxy.rs 本地媒体代理与地址改写
  src/commands.rs / db.rs / net.rs / core.rs
  resources/guard-runtime.zip  内嵌运行时组件
guard-runtime/           GuardHost 源码、Android/CatVod shim、unidbg 桥、构建脚本
js-runtime/              JS Spider 运行时（drpy2 打包与宿主脚本）
spikes/                  技术验证原型（unidbg 解密、JVM 运行等）
tests/                   端到端兼容测试脚本与结果
```

## 合规边界

SleeTV 是**空壳客户端**，不内置影视资源或默认配置源，不提供、不代找、不推荐资源地址。用户需自行准备合法授权的配置源。

项目不复制第三方源码或商标，不绕过 DRM 或付费墙。Guard / JS Spider 仅按用户自行导入的配置运行第三方插件，运行在独立侧车进程中并与主程序隔离；用户应自行确认所使用插件与数据源的合法性。

## 许可证

本项目采用 [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)，Copyright (c) 2026 SuinaCc。该许可证为源码可用许可证，不属于 OSI 认可的开源许可证；GitHub 会归类为 Other。
