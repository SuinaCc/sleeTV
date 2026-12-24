# SleeTV

SleeTV 是一个基于 **Rust + Tauri 2 + React + TypeScript** 的 Windows 桌面影视聚合与播放客户端，参考 TVBox 的产品形态，面向能够自行准备合法授权配置源的技术用户。

> **当前状态：已实现应用代码并完成构建（v1.0.0）。** 已实现 TVBox 配置导入、点播浏览/搜索/详情/播放、本地媒体代理、外部播放器，以及 **Android Spider Runtime**（Android ART 真实运行原始加固 TVBox Spider 插件与 ARM Native 库）与 **JS Spider Runtime**（内置 Node / drpy2）。详见 [饭太硬全量点播源兼容报告](docs/spider-compatibility-report.md)。

## 功能规划

- 多仓配置导入、解析、启停与失败隔离
- 点播分类、海报墙、详情、线路与选集
- HLS / MP4 / 常见直链内置播放
- M3U / M3U8 / TXT 直播源与换台
- 跨已启用仓库的聚合搜索
- 收藏、观看历史与断点续播
- PotPlayer、VLC、mpv、MPC-HC、系统默认及自定义外部播放器
- 2026 现代桌面视觉、深浅主题、高 DPI 适配与克制动效

## 技术与平台

- **目标平台**：Windows 10 19045+ / Windows 11 21H2+，x64
- **运行时**：Tauri 2 + WebView2
- **核心**：Rust、SQLite、reqwest
- **界面**：React、TypeScript、Vite、ArtPlayer、hls.js
- **数据**：保存在 `%APPDATA%\SleeTV`，无账号、无服务端、不上传观看行为

## Spider 运行时（TVBox 兼容）

- **Android Spider Runtime**：宿主 APK `android-host/sleettv-spider-host.apk`（已内嵌进 EXE）运行在 Android 模拟器/设备（雷电模拟器 LDPlayer14，Android 14）中，通过 `DexClassLoader` 加载原始 TVBox 插件（如加固 `spider.bin`），反射调用 CatVod `Init.init` / `Init.getSpider`，暴露 `127.0.0.1:17980` 本地 JSON-RPC。sleeTV 自动完成 adb 探测、模拟器拉起、APK 安装、端口转发、插件推送与生命周期管理（启动/重启/停止）。
- **JS Spider Runtime**：内置 `js-runtime/`（drpy2 + cheerio + crypto-js），由本机 Node.js 18+ 执行，无需额外安装。
- **使用**：导入自己的 TVBox 配置 → 设置 →「Spider 运行时」→ 启动；加固 Guard 站点首次访问有约 1–2 秒解密初始化耗时。首次使用需本机已安装雷电模拟器（或在设置中填写其它 adb 路径/设备序列号）。
- **实测结果**：饭太硬配置 49 个站点（46 个 Guard 站点 + 3 个 JS 蜘蛛）全部可加载，**27 个源端到端可播**（26 个加固 Guard + 1 个 JS），其余受限源均有明确原因。完整表格、修改代码与复现步骤见 [docs/spider-compatibility-report.md](docs/spider-compatibility-report.md)，测试脚本与结果在 `tests/spider-compat/`。

## 合规边界

SleeTV 是**空壳客户端**，不内置影视资源或默认配置源，不提供、不代找、不推荐资源地址。用户需自行准备合法授权的配置源。

项目不复制第三方源码或商标，不绕过 DRM 或付费墙。Android/JS Spider 仅按用户自行导入的配置运行第三方插件，运行在独立宿主进程（模拟器/Node 子进程）中并与主程序隔离；用户应自行确认所使用插件与数据源的合法性。

## 文档

| 文档 | 内容 |
|---|---|
| [饭太硬全量点播源兼容报告](docs/spider-compatibility-report.md) | Android Spider Runtime 实现、全量 49 站点兼容表、打包与使用说明 |
| [完整交付与实施计划](docs/08-完整交付与实施计划.md) | 总体范围、架构、环境与实施里程碑 |
| [项目档案](docs/00-项目档案.md) | 技术决策、风险与待确认事项 |
| [需求与平台选型](docs/01-需求与平台选型.md) | 需求池与兼容边界 |
| [产品定义与 PRD](docs/02-产品定义与PRD.md) | 功能、交互、视觉与验收标准 |
| [技术研发方案](docs/03-技术研发方案.md) | 模块、IPC、数据模型、播放与安全设计 |
| [测试保障方案](docs/04-测试保障方案.md) | 154 条计划用例与质量门禁 |
| [上线发布方案](docs/05-上线发布方案.md) | 安装包、签名、分发与回滚 |
| [运维保障方案](docs/06-运维保障方案.md) | 诊断、备份、崩溃恢复与应急 |
| [增长运营与迭代方案](docs/07-增长运营与迭代方案.md) | 冷启动、反馈与后续版本优先级 |

## 开发前置条件

1. 安装 Rust stable 工具链。
2. 安装 Visual Studio Build Tools 的 C++ 桌面开发工作负载与 Windows SDK。
3. 安装 Node.js 22 与 pnpm。
4. 确认 WebView2 Runtime 可用。
5. 准备自建 mock 配置与自生成 HLS/MP4 合法测试样本。

实现开始前需优先完成两项前置打样：**本地代理 + HLS 播放**、**设计 Token + 首页/播放页样张**。

## 许可证

尚未选择开源许可证。在项目代码与许可证确定前，请勿假定本仓库允许无条件复用。
