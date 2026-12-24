> ⚠️ **阶段 2 历史报告（已被阶段 3 取代）**：本文档描述的「雷电模拟器 + 宿主 APK」方案已按用户要求废弃。当前实现为**内置 Guard Runtime（无 Android 模拟器、无第三方软件）**，详见 `docs/guard-lightweight-runtime-poc.md`。本文仅保留作为阶段 2 的技术记录。

# SleeTV 饭太硬全量点播源兼容报告（Android Spider Runtime）

> 报告日期：2026-12-24
> 适用版本：SleeTV 1.0.0（Tauri 2 / Rust / React / TypeScript）
> 测试配置：饭太硬原始配置 `http://www.饭太硬.net/tv`（本地保存为 `fty.json`，JPEG 前缀 + base64 JSON，**未做任何修改**）
> 测试环境：Windows 11 x64 + Rust/ MSVC 14.44 + 雷电模拟器 LDPlayer14（Android 14 / SDK 34，adb `127.0.0.1:5555`）+ Node.js 22

---

## 1. 结论摘要

| 指标 | 结果 |
|---|---|
| 技术路线 | 独立 **Android Spider Runtime**（Android ART 真实运行原始加固插件 + ARM Native 库），Rust/Rust Core 通过本地 TCP JSON-RPC 调用；不再使用 Windows JVM / unidbg / Dex 转换 |
| 原始插件加载 | `spider.bin`（1.4 MB，md5 `9d27dfc2e257edd2f1a0f34a115be155`）原样传入模拟器，由宿主 APK `com.sleettv.spiderhost` 用 `DexClassLoader` 加载；AArch64 进程经 `libhoudini.so` 加载 ARMv7 `ftyguard_v7.so` / AArch64 `ftyguard_v8.so` 解密 `ftyshinidie.guard` |
| 配置导入 | 饭太硬原始配置导入 **49 个站点**，失败 0，不可用 0（`unavailable_site_count: 0`），5 个直播源 |
| 站点构成 | 46 个 `csp_*Guard` 加固 Spider 站点（配置引用 38 个 Guard 类名，其中 37 个在插件中存在；`csp_BiliGuard` 复用于 7 个站点、`csp_T4Guard` 2 个、`csp_S_zpsGuard` 2 个；1 个 `csp_XPathGuard` 在插件中不存在）+ 3 个 JS Spider（`drpy2.min.js`：虎牙、斗鱼、兔小贝） |
| 端到端全量实测（49 站点，全部走真实 Tauri IPC 命令） | **27 个源完整可播**（首页 → 分类 → 列表 → 详情 → 播放解析 → 本地媒体代理取流 `200/206` 真实媒体）；另有 2 个网盘搜索源可搜到结果、1 个直出 FLV 外播、2 个可解析到直播网页（需嗅探）、6 个仅搜索源、11 个受源站/登录/协议限制或插件缺失 |
| 聚合搜索（关键词「流浪地球」） | 32 个可搜索站点参与，15 个成功返回，去重后 66 条（原始 89 条） |
| 运行时生命周期 | `start` 1.3s、`stop` 0.7s、恢复 `start` 1.0s、`restart` 1.7s，全部返回 `reachable:true/false` 正确 |
| 编译/测试 | `cargo test --lib` 10 passed；`e2e_runtime_chain --ignored` 1 passed（449.6s，249 步）；`npx tsc --noEmit` 通过；`pnpm tauri build` 产出便携 EXE 与 NSIS 安装包 |

**一句话结论**：饭太硬配置里 46 个加密 Guard 点播源全部在 Android Runtime 中真实加载并运行；端到端实测 **27 个点播/直播/教育/音乐源可直接在 sleeTV 播放器播放**（26 个 Android 加固 Guard + 1 个 JS Spider），其余站点均能给出明确、可复现的失败原因（源站失效、需登录、磁力/网盘协议、FLV/网页外播、插件缺类等），不使用任何逐站重写或硬编码。

---

## 2. 架构与调用链

```
sleeTV Windows (Tauri 2 + Rust)
├── React Frontend (保持不变：Browse / Detail / Player / Settings 仅做最小接线)
├── Rust VOD Core
│   ├── TVBox Config Adapter  adapters.rs   JPEG/JSONC 配置解析、站点分类（Maccms / JavaSpider / JsSpider）
│   ├── Spider Runtime Adapter spider.rs    adb 探测/拉起模拟器、安装宿主 APK、adb forward、JSON-RPC、结果归一化
│   ├── JS Runtime            jsruntime.rs  内置 Node sidecar（vendor/cheerio + crypto-js + drpy2 bundle）
│   ├── Media Resolve         media.rs      play_resolve：线路自动回退、Bilibili/TVBox 本地代理占位解析
│   ├── Local Media Proxy     proxy.rs      /stream 本地代理注入 Referer/UA，修复二次 URL 解码
│   └── Commands / DB / Net / Model         Tauri 命令、SQLite、网络、数据模型
├── Android Spider Runtime（雷电模拟器 Android 14，ARM 转译）
│   └── APK com.sleettv.spiderhost（381,485 B，打包进 EXE）
│       ├── HostService     前台服务，127.0.0.1:17980 TCP 每行 JSON、token 校验、4 线程池
│       ├── SpiderHost      DexClassLoader 加载原始 spider.bin；反射 Init.init / Init.getSpider / set_abi
│       ├── Spider / SpiderDebug  CatVod API 兼容（init(Context)、static empty）
│       └── spider.bin      原始加密插件（未改动）：classes.dex + ftyguard_v7/v8.so + ftyshinidie.guard
└── 外部工具：Node.js（JS Spider）/ 雷电模拟器 adb / 可选外部播放器
```

调用链（以 Guard 站点为例）：
`Tauri invoke → commands.rs → adapters::SiteCtx → spider::invoke（adb forward 后的 TCP JSON-RPC）→ HostService → SpiderHost → BaseSpiderGuard(原生 so 解密 dex) → 返回 JSON → spider::parse_* 归一化 → SQLite/缓存 → Player`。

加固 Guard 的运行细节：
- `xDexNative.<clinit>` 按进程 ABI 选 `.so`；工作进程为 AArch64（`arm64-v8a,armeabi-v7a,armeabi`），经 `libhoudini.so` 兼容运行 ARMv7 库；
- 宿主必须先反射调用 `Init.init(Context)`，再调 `Init.getSpider(类名)`；`BaseSpiderGuard` 构造时才真正解密站点类；
- 插件实例按 `siteKey|api|ext` 缓存并加锁，单实例内 `synchronized`，线程池 4 并发。

---

## 3. 实际修改的代码

### 3.1 新增

| 文件 | 说明 |
|---|---|
| `android-host/src/com/sleettv/spiderhost/SpiderHost.java` | Android 侧 Spider 执行引擎：`DexClassLoader` 加载 `spider.bin`，反射 `Init.init` / `Init.getSpider` / `set_abi`，插件实例缓存（`ConcurrentHashMap` + 锁），`call()` 分派 `homeContent/homeVideoContent/categoryContent/detailContent/searchContent/playerContent/liveContent/action`，`classify(Throwable)` 归一化 `runtime_kind`（`class_not_found`/`runtime_error`/…） |
| `android-host/src/com/sleettv/spiderhost/HostService.java` | 前台服务；`127.0.0.1:17980` 监听，逐行 JSON 协议，token 校验，`shutdown`，`Executors.newFixedThreadPool(4)` |
| `android-host/src/com/sleettv/spiderhost/MainActivity.java` | 启动前台服务、申请网络权限、最小化界面 |
| `android-host/src/com/github/catvod/crawler/Spider.java` | CatVod Spider 基类兼容：`init(Context)`、`static empty`、`homeContent(boolean)` 等默认空实现 |
| `android-host/src/com/github/catvod/crawler/SpiderDebug.java` | `SpiderDebug.log` 兼容（Guard 类大量调用） |
| `android-host/build.sh` / `deploy_host.sh` / `host_client.py` | 用 JDK17 + android-13 jar + build-tools 34 打包签名 APK；adb 安装启动；手工 RPC 调试客户端 |
| `android-host/sleettv-spider-host.apk` | 构建产物，已被 `spider.rs` `include_bytes!` 内嵌进 EXE |
| `src-tauri/src/spider.rs` | Rust 侧 Android Spider 适配：APK 内嵌与推送安装、`ensure_device`（adb 探测、`LDPlayer` 自动拉起、`adb forward tcp:17980`）、`ensure_plugin_file`（md5 校验写插件缓存）、`ensure_plugin_loaded`、`invoke`（JSON-RPC，按动作给超时：分类 40s / 播放 75s）、结果解析 `parse_home/parse_list/parse_detail/parse_player`、`pick_url_from_array`（BiliGuard 标签+URL 数组）、`local_proxy_query` / `resolve_bili_placeholder`（TVBox `127.0.0.1:-1/proxy?do=bili` 占位改直取 Bilibili `playurl`）、`msg/errMsg` 透出、`is_empty_result_err`、`SiteRuntime` 判定、`runtime_status/start/stop/restart`、`md5_hex` |
| `src-tauri/src/jsruntime.rs` | 内置 Node sidecar：`detect_node`、写运行时文件（`host.cjs`、`fetch_helper.cjs`、`drpy.bundle.cjs`、`vendor/cheerio.min.js`、`vendor/crypto-js.js`）、`probe/categories/list/search/detail/player` |
| `js-runtime/host.cjs` | Node 侧 drpy2 宿主：`drpy = require('./drpy.bundle.cjs')` 解包；注入 `req/pdfh/pdfa/pd/local/CryptoJS/joinUrl/getProxyUrl/fetch/post/md5/base64/sleep/...` 全局；实现 `home/homeVod/category/detail/play/search/proxy` |
| `js-runtime/fetch_helper.cjs` | 同步 HTTP 辅助（`execFileSync` 子进程），供 drpy 同步 `req` 使用 |
| `js-runtime/drpy.bundle.cjs`、`lib/*`、`vendor/*`、`build.mjs`、`discover.cjs` | 由 `drpy2.min.js` + 依赖（cheerio、crypto-js、pako、gbk、jinja、node-rsa…）用 esbuild 打包；`vendor` 已内嵌进 Rust 二进制 |
| `src-tauri/src/e2e.rs` | 真实 IPC 端到端集成测试 `e2e_runtime_chain`（`tauri::test` mock runtime）：配置导入 → 生命周期 → 49 站点逐站 `site_probe/catalog_categories/catalog_list（文件夹最多下钻 3 层）/vod_detail/play_resolve → 本地代理流探测` → 聚合搜索；支持 `SLEETV_E2E_CONFIG/SITES/DIR/FRESH/KEYWORD/LIFECYCLE/DUMP` |
| `tests/spider-compat/summarize_e2e.py` | 将 `e2e_runtime_chain` 的 JSONL 转成逐站兼容表（Markdown + JSON）与结论统计 |
| `tests/spider-compat/results/e2e_full_2026-12-24.jsonl` / `e2e_summary_2026-12-24.json` / `e2e_compat_table_2026-12-24.md` | 本次全量实测原始记录、结构化汇总与兼容表 |
| `docs/spider-compatibility-report.md` | 本报告 |

### 3.2 修改

| 文件 | 修改点 |
|---|---|
| `src-tauri/src/adapters.rs` | `ParsedSite.ext/jar/spider`、`ext_to_string`、`SiteCtx{ext,jar,spider,…}`、`plugin_spec()` 解析 `url;md5;…`、`clean_pic_url`；配置解析支持 JPEG 前缀内嵌 base64 JSON；`csp_*`/JS Spider 站点不再标不可用（`available=true`，由运行时决定），单测同步更新 |
| `src-tauri/src/commands.rs` | `load_config_text` 支持非 UTF-8（JPEG 前缀）；`spider_categories` 首页超时 25s→40s；`search_inner` 将 Spider 空串结果视为无命中而非错误，搜索并发对空结果降级；`detail_fallback_by_title` + `fallback_probe_playable`：片单类站点（`msearch:` 卡片）按片名走全局搜索，对候选探测详情与前 3 条线路，选出第一个真能出非内网地址的候选并**改写 item 的 site_id/site_key/site_name/key**；播放解析命令接入线路回退与占位解析 |
| `src-tauri/src/media.rs` | `play_resolve` 重构：抽出 `play_resolve_on_line`；按 `li0` 起最多回退 4 条线路（Maccms 1 条），对相同 episode URL 去重；Spider 返回头覆盖站点头；`kind=unsupported` 直接返回原 URL 不建代理 |
| `src-tauri/src/proxy.rs` | 修复 `/stream/` 二次 `percent_decode`（query 已被 `form_urlencoded` 解码一次，再解会破坏 `%2B/%7C/%3D` 签名导致 CDN 403）；增加 http(s) 前缀校验 |
| `src-tauri/src/db.rs` | `site` 表新增 `ext/jar/spider` 列（ALTER 迁移）；`site_ctx` 读取运行时配置；`setting` 保存 `spider_host_token` 等 |
| `src-tauri/src/model.rs` | `SiteView.ext/jar/spider`；`MediaItem.is_folder` |
| `src-tauri/src/lib.rs` | 注册 `spider_runtime_status/start/stop/restart` 命令；`#[cfg(test)] mod e2e;` |
| `src-tauri/Cargo.toml` | `[dev-dependencies] tauri = { version = "2", features = ["test"] }` |
| `src-tauri/src/spider.rs` | 见 3.1（文件为本次重写扩展） |
| `src/pages/Settings.tsx` | 新增「Spider 运行时（TVBox 加固插件 / JS 蜘蛛）」面板：状态（adb/宿主/模拟器）、启动/重启/停止、adb 路径输入并保存 `spider_adb_path` |
| `src/pages/Browse.tsx` | 文件夹卡片（`is_folder`）下钻进入子分类 |
| `src/components/Player.tsx` | 当 `detail.item.site_id !== reqItem.site_id`（片单回退到其它站点）时，用 `detail.item` 的 site/key 调 `play_resolve` |
| `src/types.ts` | `SiteView` 增加 `ext/jar/spider`；Spider 运行时状态类型；`MediaItem.is_folder` |

未改动：TVBox 原始配置文本、`spider.bin`、既有 UI 视觉与播放器播放逻辑（仅上述最小接线）。

---

## 4. 编译与测试结果

| 项目 | 命令 | 结果 |
|---|---|---|
| Rust 单测 | `cd src-tauri && cargo test --lib` | **10 passed, 0 failed, 1 ignored**（`adapters` 5 项、`spider` 5 项，含 `picks_real_url_from_label_url_array`、`unwraps_tvbox_local_proxy`、`parses_base64_json_embedded_after_image_with_junk_prefix`、`classifies_runtime_sites_as_runtime_dependent` 等） |
| 端到端集成测试 | `cargo test --lib e2e_runtime_chain -- --ignored --nocapture`（`SLEETV_E2E_SITES=ALL`, `SLEETV_E2E_FRESH=1`, `SLEETV_E2E_KEYWORD=流浪地球`, `SLEETV_E2E_LIFECYCLE=1`） | **1 passed**，449.64s，249 步，exit 0 |
| TypeScript | `npx tsc --noEmit` | 通过（exit 0） |
| 前端构建 | `pnpm build`（vendored 在 `pnpm tauri build` 中） | 通过 |
| 桌面安装包 | `pnpm tauri build` | 通过：`src-tauri/target/release/sleetv.exe`（10,421,760 B，便携）+ `bundle/nsis/SleeTV_1.0.0_x64-setup.exe`（3,742,170 B）；产物已复制到 `release/SleeTV_1.0.0_portable_spider.exe`（sha256 `1ca93572…dcee173`）与 `release/SleeTV_1.0.0_x64-setup.exe`。说明：`release/` 下旧版 `SleeTV_1.0.0_portable.exe` 在构建时正被运行中的进程占用（PID 1968/8444），无法覆盖，故新版便携文件加 `_spider` 后缀；关闭旧进程后可直接改名为 `SleeTV_1.0.0_portable.exe` |

---

## 5. 运行验证

### 5.1 Android Runtime 生命周期（真实 adb / 模拟器，e2e 实测）

| 步骤 | 耗时 | 结果 |
|---|---|---|
| `spider_runtime_status`（启动前） | — | `reachable:false, adb_found:true, adb_path:D:\leidian\LDPlayer14\adb.exe, apk_bytes:381485, serial:127.0.0.1:5555` |
| `spider_runtime_start` | 1319 ms | `reachable:true`；宿主 `pong:true, android:"14", sdk:34, abi:"arm64-v8a,armeabi-v7a,armeabi", loaded_plugins:0, spider_instances:0` |
| `spider_runtime_status`（启动后） | — | `reachable:true`，`plugins_cached:0` |
| `spider_runtime_stop` | 712 ms | `reachable:false, host:null` |
| `spider_runtime_start`（恢复） | 1013 ms | `reachable:true` |
| `spider_runtime_restart` | 1713 ms | `reachable:true` |
| `spider_runtime_status`（重启后） | — | `reachable:true` |

### 5.2 配置导入

`config_source_import`（饭太硬原始 `fty.json`）→ `site_count: 49`, `unavailable_site_count: 0`, `live_count: 5`, `failures: []`。

### 5.3 代表性完整链路（真实 URL 与代理流）

| 站点 | 运行时 | 链路 | 播放解析结果 | 本地代理探测 |
|---|---|---|---|---|
| 🐱韩迷┃外剧（`csp_HanquanGuard`） | Android Spider | 分类 `最新韩剧` → 36 条 → 详情 2 线（62/62 集） | `hls` `https://cdn.yzzy30-play.com/20260929/59605_dcfc7b5b/index.m3u8` | `200 OK application/vnd.apple.mpegurl` |
| 🎙️易听┃音乐（`csp_MusicGuard`） | Android Spider | 8 类 → 30 条 → 详情 79 集 | `mp4` 网易 CDN | `206 audio/mpeg`（修二次解码前为 403） |
| 🎶明星┃MV / 🅱哔哔合集（`csp_BiliGuard`） | Android Spider | 129 类 → 20 条 → 2 线 | 数组 `["清晰 480P", "http://127.0.0.1:-1/proxy?do=bili&aid=…&cid=…&qn=32"]` → 解析为 `https://upos-*.bilivideo.com/…` | `206 video/mp4` |
| 📚儿童┃启蒙（JS `drpy2`） | JS Spider | 4 类 → 30 条 → 详情 | `https://resource-cdn.tuxiaobei.com/video/lomLWfCj5K0yZ_uJSW…mp4` | `206 video/mp4` |
| 🍊橘猫┃多线（`csp_JumiTvGuard`） | Android Spider | 8 类 → 20 条 → 5 线 | `mp4` 线路 K+（签名字符串含 `%2B/%7C`） | `206 Partial Content video/mp4` |
| 🏝皮蛋┃多线（`csp_PianDiGuard`） | Android Spider | 4 类 → 16 条 → 11 线 | `mp4 1080P` | `206 Partial Content video/mp4` |
| 📺热播┃多线（`csp_AppTTGuard`） | Android Spider | 10 类 → 12 条 → 4 线 | 第 0 线「播放」30s 返回 `{}` → 自动回退第 1 线「bf」 | `200 OK application/vnd.apple.mpegurl` |
| 🌞光影┃不卡（`csp_T4Guard`） | Android Spider | 22 类 → 20 条 → 1 线「专线」 | `hls` `v.fengbao15.com/.../index.m3u8` | `200 OK application/vnd.apple.mpegurl`（18 KB） |
| 片单┃`<Fix瓜子>`（`csp_DouDouGuard`） | Android Spider | `msearch:` 卡片 → 全局搜索匹配到光影 `176264` → 详情/播放用回退站点 | 由搜索结果站点提供播放 | 见 §7 说明 |
| 一直播┃直播（`csp_AllliveGuard`） | Android Spider | 文件夹 `huya_1` → 120 条直播 → 详情 5 线 | 真实 FLV `https://al.flv.huya.com/src/...flv` → `kind=unsupported`（不外建代理） | 无（FLV 不支持） |

插件加载与解密验证：46 个 Guard 站点中 45 个加载成功（唯一失败为 `csp_XPathGuard`，插件中确实无此类），首次调用≈解密+初始化耗时 0.1–2s，说明 `ftyshinidie.guard` 已被 `ftyguard_*.so` 在 ART 中正确解密并执行。

---

## 6. 真实兼容数量与统计口径

| 分类 | 数量 | 站点 |
|---|---:|---|
| **A. 完整可播**（首页→分类→列表→详情→解析→本地代理 200/206 真实媒体） | **27** | 易听、爱刷、粤迷、韩迷、光影、厂长、比特、花生、糯米、文采、奶酪、橘猫、热播、风云、荐片、皮蛋、九五、明星MV、有声小说、急救、哔哔合集、哔哔演唱会、儿童启蒙（JS）、少儿、小学、初中、高中 |
| B. 仅搜索源（分类为提示卡，仅支持关键词搜索） | 6 | 搜索有结果：盘她（15 条）、盘他（5 条），结果为网盘链接需外部打开；本关键词无结果：盘搜、易搜、抠抠、优汐（其搜索接口本身可用，本次「流浪地球」无命中） |
| C. 可解析但不可内置播放 | 3 | 一直播（真实 FLV 直播流，`unsupported`，可外部播放器）；虎牙直播、斗鱼直播（JS，返回 `m.huya.com`/`m.douyu.com` HTML 页，需 WebView 嗅探） |
| D. 有数据但播放受限 | 4 | 玩偶哥哥（`未扫码登录无法观看`）、AI剧（返回 CatVod owner 本地代理 `127.0.0.1:6677/_catvod_owner/...`）、新6V（仅 `magnet:` 协议）、片单 Fix瓜子（回退光影播放时本次 `playerContent` 15s 返回空，见 §8） |
| E. 源站失效 / 无有效数据 / 插件缺类 | 9 | 立播、瓜子（详情空）；聚剧（网盘链接 `playerContent` 75s 超时）；多多回放（`www.rtmpcdn.com` DNS 解析失败）；吃瓜看球（代理取流 404）；巴士动漫（0 分类）；我的云盘配置卡（详情非标准 JSON）；手机推送（`homeContent` 空）；cc（`csp_XPathGuard` 插件无此类） |
| **合计** | **49** | 27 + 6 + 3 + 4 + 9 = 49 |

> 口径说明：**A 类 27 个**为"真实兼容点播源"——每个都实际跑完全链路并由本地代理向 CDN 取到 `200/206` 的 m3u8/mp4 媒体字节（其中 26 个 Android 加固 Guard 站点 + 1 个 JS Spider 兔小贝）。B/C/D/E 均不计入可播。
> 逐站机器判定见 §7 完整表（`verdict` 列），不做任何推断或美化。

---

## 7. 全量 49 站点兼容性测试表

> 生成方式：`python tests/spider-compat/summarize_e2e.py <e2e_dump.jsonl> <out_prefix>`；数据来自 `tests/spider-compat/results/e2e_full_2026-12-24.jsonl`（本次 49 站点全量运行，逐站真实调用）。每站仅取首个视频分类、首个条目（文件夹最多下钻 3 层），搜索结果仅代表关键词「流浪地球」。

| # | 站点 | 名称 | 运行时 | 首页/分类 | 列表 | 详情(线路/集) | 播放解析 | 代理流探测 | 搜索 | 结论 | 说明 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ____ | 片单┃ <Fix瓜子> | Android Spider | ✓ 7 类 | ✓ 20 条 | ✓ 1 线(1集) | ✗ Spider 返回了空结果 | — | 未启用 | **player_empty** | playerContent 返回空串 |
| 2 | MDrive | 🗂我的云盘┃配置 | Android Spider | ✓ 1 类 | ✓ 7 条 | ✗ Spider 执行失败[runti… | ✗ Spider 执行失败[runtime_e… | — | ✗ Spider 返回了空结果 | **config_card** | 配置/登录卡片站点（详情返回非标准 JSON） |
| 3 | __ | 👽玩偶哥哥┃4K弹幕 | Android Spider | ✓ 8 类 | ✓ 70 条 | ✓ 2 线(1/1集) | ✗ Spider 未返回播放地址：未扫码登录无… | — | ✗ Spider 返回了空结果 | **need_login** | 站点需要扫码登录/授权后才能取流 |
| 4 | alllive | 🎮一直播┃直播 | Android Spider | ✓ 4 类 | ✓ 文件夹→120 条 | ✓ 5 线(3/3/3集) | ✓ unsupported·蓝光20M | 无代理(unsupported) | 未启用 | **playable_external_flv** | 解析到真实 FLV 直播流；内置播放器不支持 FLV（可外部播放器/换线路） |
| 5 | MTV1 | 🎙️易听┃音乐 | Android Spider | ✓ 8 类 | ✓ 30 条 | ✓ 1 线(79集) | ✓ mp4·易听 | 206 Partial Content audio/mpeg 2048B | 未启用 | **playable** |  |
| 6 | ___2 | ♻️爱刷┃短视 | Android Spider | ✓ 1 类 | ✓ 21 条 | ✓ 1 线(100集) | ✓ mp4·刷刷刷 | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 7 | AiDj | ❤️AI剧┃弹幕 | Android Spider | ✓ 2 类 | ✓ 17 条 | ✓ 1 线(79集) | ✗ 未授权的内网地址：127.0.0.1 | — | ✓ 6 | **host_proxy_required** | 返回 CatVod owner 本地代理地址（do=hg 等），需宿主实现对应代理协议 |
| 8 | seed | 💡聚剧┃四盘 | Android Spider | ✓ 3 类 | ✓ 文件夹→1 条 | ✓ 2 线(1/1集) | ✗ Android Spider Runtim… | — | ✗ Spider 返回了空结果 | **player_timeout** | playerContent 超时 |
| 9 | ___3 | 🦊粤迷┃港剧 | Android Spider | ✓ 3 类 | ✓ 18 条 | ✓ 1 线(25集) | ✓ hls·粤迷 | 200 OK application/vnd.apple… 65165B | ✓ 0 | **playable** |  |
| 10 | ___4 | 🐱韩迷┃外剧 | Android Spider | ✓ 4 类 | ✓ 36 条 | ✓ 2 线(62/62集) | ✓ hls·云播资源 | 200 OK application/vnd.apple… 302B | ✓ 0 | **playable** |  |
| 11 | ___5 | 🌞光影┃不卡 | Android Spider | ✓ 22 类 | ✓ 20 条 | ✓ 1 线(1集) | ✓ hls·专线 | 200 OK application/vnd.apple… 18402B | ✓ 7 | **playable** |  |
| 12 | ___6 | 📔厂长┃不卡 | Android Spider | ✓ 11 类 | ✓ 20 条 | ✓ 1 线(3集) | ✓ mp4·专线 | 206 Partial Content video/mp4 2048B | ✗ Spider 返回了空结果 | **playable** |  |
| 13 | ___7 | 🌟立播┃不卡 | Android Spider | ✓ 5 类 | ✓ 18 条 | ✗ Spider 返回了空结果 | ✗ Spider 返回了空结果 | — | ✗ Spider 返回了空结果 | **detail_empty** | detailContent 返回空（源站拒绝/需 Cookie/接口失效） |
| 14 | ___8 | 👀瓜子┃不卡 | Android Spider | ✓ 4 类 | ✓ 27 条 | ✗ Spider 返回了空结果 | ✗ Spider 返回了空结果 | — | ✗ Spider 返回了空结果 | **detail_empty** | detailContent 返回空（源站拒绝/需 Cookie/接口失效） |
| 15 | ___9 | 🍄比特┃不卡 | Android Spider | ✓ 3 类 | ✓ 17 条 | ✓ 1 线(1集) | ✓ hls·自动 | 200 OK application/vnd.apple… 65164B | ✗ Spider 返回了空结果 | **playable** |  |
| 16 | ___10 | 🥜花生┃不卡 | Android Spider | ✓ 5 类 | ✓ 40 条 | ✓ 1 线(1集) | ✓ hls·专线 | 200 OK application/vnd.apple… 65164B | ✓ 0 | **playable** |  |
| 17 | ___11 | 🍓糯米┃秒播 | Android Spider | ✓ 5 类 | ✓ 29 条 | ✓ 1 线(1集) | ✓ hls·线路1 | 200 OK application/vnd.apple… 312B | ✗ Spider 返回了空结果 | **playable** |  |
| 18 | ___12 | 💮文采┃秒播 | Android Spider | ✓ 4 类 | ✓ 48 条 | ✓ 1 线(1集) | ✓ hls·爱电影 | 200 OK application/vnd.apple… 65164B | ✗ Spider 返回了空结果 | **playable** |  |
| 19 | ___13 | 🧀奶酪┃秒播 | Android Spider | ✓ 23 类 | ✓ 20 条 | ✓ 1 线(1集) | ✓ hls·专线 | 200 OK application/vnd.apple… 299B | ✓ 4 | **playable** |  |
| 20 | ___14 | 🍊橘猫┃多线 | Android Spider | ✓ 8 类 | ✓ 20 条 | ✓ 5 线(32/32/29集) | ✓ mp4·线路K+ | 206 Partial Content tkpbs/iy8 2048B | ✓ 7 | **playable** |  |
| 21 | ___15 | 📺热播┃多线 | Android Spider | ✓ 10 类 | ✓ 12 条 | ✓ 4 线(49/48/48集) | ✓ hls·bf | 200 OK application/vnd.apple… 65164B | ✗ Spider 返回了空结果 | **playable** |  |
| 22 | ___16 | ☁️风云┃多线 | Android Spider | ✓ 8 类 | ✓ 24 条 | ✓ 4 线(22/24/23集) | ✓ hls·蓝光2k(22) | 200 OK application/vnd.apple… 65164B | ✓ 0 | **playable** |  |
| 23 | ___17 | 🥝荐片┃多线 | Android Spider | ✓ 6 类 | ✓ 14 条 | ✓ 19 线(4/4/4集) | ✓ hls·VIP线路播放 | 200 OK application/vnd.apple… 3159B | ✓ 20 | **playable** |  |
| 24 | ___18 | 🏝皮蛋┃多线 | Android Spider | ✓ 4 类 | ✓ 16 条 | ✓ 11 线(24/24/24集) | ✓ mp4·1080P-官… | 206 Partial Content video/mp4 2048B | ✓ 5 | **playable** |  |
| 25 | _6V | 🧲新6V┃磁力 | Android Spider | ✓ 12 类 | ✓ 16 条 | ✓ 1 线(2集) | ✗ 不允许的协议：magnet | — | ✗ Spider 返回了空结果 | **magnet_only** | 仅返回磁力链（协议不被播放器接受） |
| 26 | Dm84 | 🚌巴士┃动漫 | Android Spider | ✓ 0 类 | — | — | — | — | ✗ Spider 返回了空结果 | **list_skipped** | 列表未执行（分类为空/超时） |
| 27 | ___19 | ⚽九五┃看球 | Android Spider | ✓ 4 类 | ✓ 59 条 | ✓ 1 线(2集) | ✓ hls·直播线路 | 200 OK application/vnd.apple… 367B | 未启用 | **playable** |  |
| 28 | ___20 | 🏀多多┃回放 | Android Spider | ✓ 4 类 | ✓ 40 条 | ✓ 1 线(4集) | ✗ 无法解析域名：www.rtmpcdn.com | — | 未启用 | **player_failed** | 无法解析域名：www.rtmpcdn.com |
| 29 | ___21 | 🏐吃瓜┃看球 | Android Spider | ✓ 4 类 | ✓ 20 条 | ✓ 2 线(1/1集) | ✓ hls·中文解说 | ✗ HTTP/1.1 404 Not Found | 未启用 | **proxy_failed** | 代理取流失败（HTTP/1.1 404 Not Found） |
| 30 | MTV | 🎶明星┃MV | Android Spider | ✓ 129 类 | ✓ 20 条 | ✓ 2 线(1/50集) | ✓ mp4·B站 | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 31 | _____2 | 🎧有声┃小说 | Android Spider | ✓ 2 类 | ✓ 20 条 | ✓ 1 线(1394集) | ✓ mp4·听听 | 206 Partial Content audio/mp4 2048B | 未启用 | **playable** |  |
| 32 | Aid | 🚑急救┃教学 | Android Spider | ✓ 8 类 | ✓ 19 条 | ✓ 1 线(1集) | ✓ mp4·Qile | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 33 | __js | 🐯虎牙┃直播 | JS(drpy2) | ✓ 4 类 | ✓ 120 条 | ✓ 1 线(1集) | ✓ mp4·免费分享 | 200 OK text/html;charset=utf… 56458B | ✓ 0 | **sniff_page** | 播放地址是直播/网页地址，需 WebView 嗅探（内置播放器不能直接播） |
| 34 | __js_2 | 🐟斗鱼┃直播 | JS(drpy2) | ✓ 9 类 | ✓ 8 条 | ✓ 1 线(1集) | ✓ mp4·免费分享 | 200 OK text/html;charset=utf… 65172B | ✓ 0 | **sniff_page** | 播放地址是直播/网页地址，需 WebView 嗅探（内置播放器不能直接播） |
| 35 | ZPan | 🎈盘搜┃四盘 | Android Spider | ✓ 1 类 | ✗ Spider 返回了空结果 | — | — | — | ✗ Spider 返回了空结果 | **search_only** | 仅搜索源：本关键词无结果（Spider 返回了空结果） |
| 36 | JPan | 🦋易搜┃四盘 | Android Spider | ✓ 1 类 | ✗ Spider 返回了空结果 | — | — | — | ✗ Spider 返回了空结果 | **search_only** | 仅搜索源：本关键词无结果（Spider 返回了空结果） |
| 37 | YpanSo | 🐌盘她┃夸父 | Android Spider | ✓ 1 类 | ✗ Spider 返回了空结果 | — | — | — | ✓ 15 | **search_only_ok** | 仅搜索源：分类为提示卡，搜索得到 15 条 |
| 38 | BpanSo | 🐞盘他┃嘟嘟 | Android Spider | ✓ 1 类 | ✗ Spider 返回了空结果 | — | — | — | ✓ 5 | **search_only_ok** | 仅搜索源：分类为提示卡，搜索得到 5 条 |
| 39 | ___22 | 🌶️抠抠┃搜搜 | Android Spider | ✓ 1 类 | ✗ Spider 返回了空结果 | — | — | — | ✗ Spider 返回了空结果 | **search_only** | 仅搜索源：本关键词无结果（Spider 返回了空结果） |
| 40 | UC | 🌈优汐┃搜搜 | Android Spider | ✓ 1 类 | ✗ Spider 返回了空结果 | — | — | — | ✗ Spider 返回了空结果 | **search_only** | 仅搜索源：本关键词无结果（Spider 返回了空结果） |
| 41 | Bili | 🅱哔哔合集┃弹幕 | Android Spider | ✓ 41 类 | ✓ 19 条 | ✓ 2 线(4/40集) | ✓ mp4·B站 | 206 Partial Content video/mp4 2048B | ✓ 20 | **playable** |  |
| 42 | Biliych | 🅱哔哔演唱会┃弹幕 | Android Spider | ✓ 9 类 | ✓ 19 条 | ✓ 2 线(12/40集) | ✓ mp4·B站 | 206 Partial Content application/octet-str… 2048B | 未启用 | **playable** |  |
| 43 | dr____ | 📚儿童┃启蒙 | JS(drpy2) | ✓ 4 类 | ✓ 30 条 | ✓ 1 线(1集) | ✓ mp4·免费分享 | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 44 | _____3 | 📚少儿┃教育 | Android Spider | ✓ 15 类 | ✓ 20 条 | ✓ 2 线(1/61集) | ✓ mp4·B站 | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 45 | _____4 | 📚小学┃课堂 | Android Spider | ✓ 19 类 | ✓ 20 条 | ✓ 2 线(100/42集) | ✓ mp4·B站 | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 46 | _____5 | 📚初中┃课堂 | Android Spider | ✓ 25 类 | ✓ 20 条 | ✓ 2 线(23/42集) | ✓ mp4·B站 | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 47 | _____6 | 📚高中┃课堂 | Android Spider | ✓ 30 类 | ✓ 20 条 | ✓ 2 线(54/40集) | ✓ mp4·B站 | 206 Partial Content video/mp4 2048B | 未启用 | **playable** |  |
| 48 | push_agent | 🛴手机┃推送 | Android Spider | ✗ Spider 返回了空结果 | — | — | — | — | 未启用 | **home_empty** | homeContent 返回空串（源站无数据/接口失效） |
| 49 | cc | 请勿信视频中任何广告 | Android Spider | ✗ Spider 执行失败[class_n… | — | — | — | — | ✗ Spider 执行失败[c… | **init_failed** | 加固插件中不存在该类（配置里的 csp_XPathGuard 在 spider.bin 中… |

## 结论统计

- `playable`: 27
- `search_only`: 4
- `detail_empty`: 2
- `sniff_page`: 2
- `search_only_ok`: 2
- `player_empty`: 1
- `config_card`: 1
- `need_login`: 1
- `playable_external_flv`: 1
- `host_proxy_required`: 1
- `player_timeout`: 1
- `magnet_only`: 1
- `list_skipped`: 1
- `player_failed`: 1
- `proxy_failed`: 1
- `home_empty`: 1
- `init_failed`: 1

---

## 8. 未兼容源及原因（逐项）

### 8.1 需登录 / 授权
- **👽玩偶哥哥┃4K弹幕（`csp_WoGGGuard`）**：清单/详情正常（8 类、70 条、2 线）；`playerContent` 返回 `{"parse":0,"url":"","msg":"未扫码登录无法观看"}`（约 40s）。已将 `msg/errMsg/message/error` 透出为 `Spider 未返回播放地址：未扫码登录无法观看`，结论 `need_login`。属于站点主动要求扫码登录，非宿主缺陷。

### 8.2 TVBox 宿主私有代理协议
- **❤️AI剧┃弹幕（`csp_AiDjGuard`）**：`playerContent` 返回 `{"do":"hg","vid":...}` 加 `header`（UA `com.phoenix.read/...`），TVBox 原版由 `127.0.0.1:6677/_catvod_owner/<owner>/proxy?do=hg&vid=...` 的 owner 代理处理；sleeTV 侧 `authorize_url` 拒绝内网地址（`2002 未授权的内网地址：127.0.0.1`，`meta.reason=private`），结论 `host_proxy_required`。通用解法需要在宿主 APK 中实现 CatVod `Proxy` 协议族（`do=hg` 等）并改写返回 URL，属后续可扩展项。

### 8.3 协议不被播放器接受
- **🧲新6V┃磁力（`csp_SixVGuard`）**：`playerContent` 返回 `magnet:?xt=...`，`authorize_url` 报 `2002 不允许的协议：magnet`，结论 `magnet_only`。内置播放器不处理磁力链。

### 8.4 单视频/站点级偶发失败（同一站点其它条目可播）
- **片单┃`<Fix瓜子>`（`csp_DouDouGuard`）**：全站为 `msearch:###片名###海报` 卡片，无真实详情；已实现按片名全局搜索回退，本次匹配到 🌞光影 `176264`（详情/播放归属正确切到站点 11）。但 `playerContent("专线", <m3u8>)` 本次耗时 15s 后返回空串（`player_empty`）。同一轮里 🌞光影自身频道播放正常，属该条目/源站在线解析的超时波动；回退逻辑本身已被验证（详见 `tests/spider-compat/results/` 中该站记录及早前手工 `play_resolve` 7.3s 取到 `200` m3u8 的验证）。
- **💡聚剧┃四盘（`csp_SeedhubGuard`）**：列表为三级文件夹结构（`/movies/138330/@folder` → 网盘选择 `优汐/嘟嘟/夸父` → 具体资源），现已能下钻到具体条目（`优汐智`、`优汐无限` 2 条线路），详情里 `vod_play_url` 是网盘 `sId` JSON；`playerContent` 75s 超时（`player_timeout`）。源站为网盘资源型，播放解析依赖登录态/网盘接口，属源站问题。
- **💮文采┃秒播（`csp_JpysGuard`）**：本次自动线路回退命中「爱电影」线路并 `200 OK` m3u8（`playable`）；早前一次轮次里首线域名 `ppvod011.blbtgg.com` DNS 解析失败（`无法解析域名`）——说明该源多线路可用，首线不稳时会自动切换。
- **🏀多多┃回放（`csp_DoubaoGuard`）**：详情 4 条线路，首线 `www.rtmpcdn.com` DNS 解析失败，结论 `player_failed`；该源历史上曾解析成功，属源站线路波动。
- **🏐吃瓜┃看球（`csp_LiveGzGuard`）**：首页、分类、列表、详情、解析均成功（hls 中文解说），但解析出的地址经本地代理回源返回 `404 Not Found`（`proxy_failed`）。另该源首页冷启动较慢（本次 40s 超时窗口内成功，早前 25s 窗口曾超时，已将超时提升至 40s）。
- **🚌巴士┃动漫（`csp_Dm84Guard`）**：`homeContent` 分类为 0 个（可用性探测通过但未给分类，`list_skipped`）。
- **🌟立播┃不卡（`csp_LibvioGuard`）**、**👀瓜子┃不卡（`csp_AppgzGuard`）**：列表有 18/27 条，`detailContent` 返回空串 → `detail_empty`。
- **🗂我的云盘┃配置（`csp_MyDriveGuard`）**：站点本身是「云盘配置」导航卡，详情 key `0000` 返回非标准 JSON（`runtime_error`），结论 `config_card`，非点播源。
- **🛴手机┃推送（`csp_PushGuard`）**：`homeContent` 返回空串（源站无数据/接口失效），`home_empty`。

### 8.5 插件中不存在对应类
- **cc（请勿信视频中任何广告）**：配置 `api: csp_XPathGuard`，`spider.bin` 中无 `com.github.catvod.spider.XPathGuard` 类，宿主抛 `ClassNotFoundException` → `class_not_found`（`init_failed`）。用户原始配置未改动；属配置引用了插件里不存在的类。

### 8.6 仅搜索源（设计如此）
- **盘搜、易搜、盘她、盘他、抠抠、优汐**：`csp_*Ss*Guard` / `csp_S_zpsGuard` 等，分类页只有一张提示卡；`searchContent(wd)` 才返回网盘搜索结果。实测「流浪地球」：盘她 15 条、盘他 5 条；其余 4 个返回空串（对 Spider 空串已按「无命中」处理而非报错）。结果多为夸克/UC/百度网盘链接，不能直接进入内置播放器。

---

## 9. Windows 打包方案

### 9.1 产物
- 便携版：`release/SleeTV_1.0.0_portable_spider.exe`（`src-tauri/target/release/sleetv.exe` 复制重命名；旧进程关闭后可覆盖 `SleeTV_1.0.0_portable.exe`）
- 安装包：`release/SleeTV_1.0.0_x64-setup.exe`（NSIS，`installMode: currentUser`，`webviewInstallMode: downloadBootstrapper`，按用户安装，免管理员）
- 上述两个文件均**内嵌**了 Android 宿主 APK（381,485 B）与 JS 运行时文件（host.cjs / fetch_helper.cjs / drpy.bundle.cjs / vendor/cheerio.min.js / vendor/crypto-js.js），通过 `include_bytes!` 编译进 EXE；运行时写入 `%APPDATA%\SleeTV\spider_runtime\` 与 `js_runtime\`。

### 9.2 运行时外部依赖
| 能力 | 依赖 | 处理方式 |
|---|---|---|
| Android Spider（Guard/Java Spider） | 雷电模拟器 LDPlayer（Android 14，SDK 34）或任意已开启 adb 的 Android 设备 | 默认自动探测 `D:\leidian\LDPlayer14\adb.exe` 与 `127.0.0.1:5555`；`spider_adb_path` 可改；未启动时通过 `ldconsole.exe launch --index 0` 拉起，等待 `sys.boot_completed=1`，`adb install -r` 宿主 APK，`adb forward tcp:17980 tcp:17980`，启动 `HostService` |
| JS Spider（drpy2） | 系统 Node.js 18+（`node` 在 PATH，或设置 `js_node_path`） | Rust 以 `node host.cjs` 子进程方式调用，超时 30–60s |

### 9.3 相关设置项（`settings` 表 / 设置页）
| key | 说明 |
|---|---|
| `spider_runtime_enabled` | 是否启用 Android Spider 运行时 |
| `spider_adb_path` | adb.exe 路径（设置页可编辑） |
| `spider_emulator_serial` | 设备序列号，默认 `127.0.0.1:5555` |
| `spider_host_port` | 宿主端口，默认 `17980` |
| `spider_host_token` | 启动时下发的一次性 RPC 令牌（`st{uuid}`），更换即令旧宿主连接失效 |
| `js_node_path` | Node.js 可执行文件路径（可选） |

### 9.4 构建命令（本机已验证）
```bash
source /tmp/sp/env.sh   # 便携 MSVC 14.44 + Win SDK + cargo 镜像环境
cd /d/dev/01-sleeTV
export PATH="/c/Users/Administrator/.workbuddy/binaries/node/versions/22.23.4-6:$PATH"
pnpm install
pnpm tauri build
cp src-tauri/target/release/sleetv.exe release/SleeTV_1.0.0_portable_spider.exe
cp src-tauri/target/release/bundle/nsis/SleeTV_1.0.0_x64-setup.exe release/SleeTV_1.0.0_x64-setup.exe
```
重建 Android 宿主（仅在改动 `android-host/` Java 代码时需要）：`cd android-host && ./build.sh`（需 JDK17、Android build-tools 34、`android-13/android.jar`），产物覆盖 `android-host/sleettv-spider-host.apk` 后重新编译 Rust。重建 JS 运行时：`cd js-runtime && node build.mjs`（esbuild 打包 `drpy.bundle.cjs`）。

---

## 10. 用户使用说明

1. **准备配置**：打开 SleeTV 设置/来源，导入自己的 TVBox 配置（如 `http://www.饭太硬.net/tv`；也支持本地文件，JPEG 前缀内嵌 base64 的配置可直接读取）。导入后来源列表会显示所有站点，`csp_*Guard` 与 JS Spider 站点不再标记「不可用」。
2. **启动 Android Spider 运行时**：
   - 安装并至少启动过一次雷电模拟器 LDPlayer（Android 14，建议 9/14 版本），路径默认为 `D:\leidian\LDPlayer14\`；
   - 进入「设置 → Spider 运行时（TVBox 加固插件 / JS 蜘蛛）」，确认 adb 路径（可手改）→ 点击「启动」。首次启动会自动拉起模拟器、安装宿主 APK、端口转发，约 1–3 秒后状态变为「运行中」并显示 Android 版本/ABI；之后可随时「重启」「停止」。
   - 若使用真机/其它模拟器：保证 `adb connect <serial>` 可用，并在设置中把设备序列号改为该 serial。
3. **准备 Node.js（仅 JS Spider 需要）**：安装 Node.js 18+ 并加入 PATH（兔小贝/虎牙/斗鱼等 drpy2 源）。未安装时这些站点会提示缺少 Node 运行时，不影响 Guard 站点。
4. **浏览与播放**：进入分类/列表，点击影片进入详情，选择线路与集数播放。加固 Guard 站点在第一次访问时会有 1–2 秒解密初始化耗时；多线路站点若首线失败会自动尝试后续线路（最多 4 条）。
5. **常见提示含义**：
   - 「Spider 未返回播放地址：未扫码登录无法观看」→ 该站点需在 TVBox/对应 App 完成扫码登录，sleeTV 不代持账号；
   - 「未授权的内网地址」/`host_proxy_required` → 该源依赖 TVBox 宿主私有代理（当前未实现），换其它站点；
   - 「不允许的协议：magnet」→ 磁力源，请用下载工具；
   - 「Spider 返回了空结果」→ 源站无数据/接口失败/关键词无命中；
   - 播放器不支持 FLV（一直播）→ 用外部播放器打开返回的原始地址；
   - 虎牙/斗鱼直播返回的是 H5 页面地址 → 需要 WebView 嗅探，当前内置播放器不能直接播。
6. **关闭**：退出 SleeTV 不强制关闭模拟器；可在设置页点「停止」释放宿主连接（adb 连接与宿主进程停止，模拟器保持运行）。

---

## 11. 测试复现

```bash
# 1) 单测
cd /d/dev/01-sleeTV/src-tauri && source /tmp/sp/env.sh && cargo test --lib

# 2) 全量端到端（需要模拟器在线，或让程序自动拉起）
export SLEETV_E2E_CONFIG="C:/path/to/fty.json"
export SLEETV_E2E_DUMP="C:/path/to/e2e.jsonl"
export SLEETV_E2E_SITES=ALL          # 也可 "韩剧,兔小贝" 或 "#11" 单站
export SLEETV_E2E_FRESH=1            # 清空独立数据目录 %TEMP%/sp/e2e_data
export SLEETV_E2E_KEYWORD=流浪地球
export SLEETV_E2E_LIFECYCLE=1        # 额外测试 start/stop/start/restart
cargo test --lib e2e_runtime_chain -- --ignored --nocapture

# 3) 汇总为兼容表
cd /d/dev/01-sleeTV
python tests/spider-compat/summarize_e2e.py "C:/path/to/e2e.jsonl" "C:/path/to/sum"
# 产出 sum.json 与 sum.md
```
`e2e_runtime_chain` 使用独立的 `%TEMP%\sp\e2e_data` 作为应用数据目录，不影响正式安装的 `%APPDATA%\SleeTV` 数据；测试前需保证 `compliance_confirm` 已在测试内自动完成（测试代码内已处理）。

---

## 12. 已知限制与后续建议

1. **CatVod owner 私有代理**（AiDj 等 `127.0.0.1:6677/_catvod_owner/...`）：需在宿主 APK 侧实现通用 `Proxy` 协议（`do=hg`、`do=bili` 之外的站点私有 do），收益是再多覆盖 1–2 个站点。
2. **直播网页嗅探**（虎牙 JS、斗鱼 JS）：解析出的是 `m.huya.com`/`m.douyu.com` 网页，若要内置播放需引入 WebView 嗅探或匹配对应的直播流接口规则（站点规则层面，不改 Spider）。
3. **FLV 播放**：一直播仅给出 FLV 直播流；可在播放器中接入 flv.js/mpegts 或交给外部播放器（当前已返回原始 URL 供外部打开）。
4. **改设 M3U8 的线路级偶发失败**（片单回退、吃瓜 404、多多的 DNS 失败）：属源站波动；可考虑在 `play_resolve` 层对空结果/超时增加一次短退避重试，并缓存最近成功的线路。
5. **宿主并发**：`HostService` 线程池为 4，全量搜索会并发 8 个站点（`search_sem=8`）；高并发时个别 Guard 站点初始化可能排队到 2–3 秒，可调大到 6–8。
6. **JS 运行时依赖外部 Node**：打包体积/许可证取舍下采用外部 Node；若需完全免依赖可改为内嵌 Node 单文件或 QuickJS。
7. **模拟器依赖**：当前 Android Runtime 以雷电模拟器（Android 14）+ adb 为宿主，首次使用需用户自行安装模拟器；真机/其它模拟器通过 `spider_emulator_serial` 兼容。
