# Guard 轻量运行时 PoC 与实现报告（无 Android 模拟器运行原始 Guard 插件）

> 报告日期：2026-12-24
> 适用版本：SleeTV 1.0.0（Tauri 2 / Rust / React / TypeScript）
> 结论性质：**已用真实运行验证**（非理论推演）——不启动任何 Android 模拟器/Android 桌面，不安装第三方 APK，直接运行饭太硬原始 `spider.bin`（加密 Dex + ARM Native 解密器）并获得真实 Spider 返回。
> 对应产物：`release/SleeTV_1.0.0_portable_guard.exe`（95.9 MB）、`release/SleeTV_1.0.0_x64-setup_guard.exe`（86.6 MiB）

---

## 1. 一页结论

| 问题 | 答案（实测） |
|---|---|
| 能否不装雷电/夜神等第三方模拟器运行原始 Guard 插件？ | **能。** 内置 Guard Runtime（随 EXE 分发的 41.3 MB 组件，首次使用解压 53.6 MB）直接加载原始 `spider.bin`，无需任何外部署软件/模拟器/APK |
| 是否需要启动完整 Android 运行时/桌面？ | **不需要。** 不解锁 Android 框架、无 SystemUI/Launcher/ART 应用进程；仅用 Unicorn 指令级模拟 `ftyguard_v8.so` 的 8 个纯算法 native 方法完成解密，随后 Spider 的 Java 逻辑全部在宿主机 JVM（jlink 最小 JRE 17）运行 |
| 是否保持 Rust + Tauri 架构？ | 是。`sleeTV.exe → Rust/Tauri → VOD Core → Spider Runtime (JSON API / JavaScript Spider / Java Spider / Guard Runtime) → Optional Runtime Components`；Guard Runtime 只是内置可选组件，对上层暴露与其它 Spider 运行时一致的接口 |
| 46 个 Guard 站点真实运行结果（v3 批量） | **14 个直接解析出真实播放地址**（m3u8/mp4/直链或可被 Rust 代理层改写的 TVBox 占位 URL）；9 个可完整运行但未直接返回可播地址（7 个 B 站系 + MyDrive + alllive）；5 个可到详情、播放为空；3 个详情为空；8 个列表为空；6 个首页为空；1 个仅磁力。全部 46 个均可被真实加载并给出可复现状态，无「无法加载/运行时缺失」类失败 |
| 资源占用 | 解压后 53.6 MB 磁盘；GuardHost JVM 加载插件后进程内存约 **88 MB**（堆使用 26 MB，堆上限 640 MB）；多次调用最多观测到堆使用 ≈255 MB；`load_plugin` 首次 6.5–6.7 s（Unicorn 解密 2.1 s + dex2jar 4.4 s），缓存命中 0.15 s；首页 0.0–0.5 s、分类 0.04–2.3 s |
| 与雷电方案对比 | 免去 1.5–3 GB 常驻内存 + 数 GB 磁盘 + 模拟器安装/启动/端口转发/adb 依赖，启动时间从「模拟器冷启动 ~30–60 s」降为「首次解包 <2.5 s，后续近 0」 |

**一句话结论**：原始 Guard 插件（加密 Dex + ARM Native 解密器）可以在纯 Windows 进程内直接运行，不需要 Android 模拟器，也不需要完整 Android Runtime；阶段 2 的「雷电模拟器 + 宿主 APK」方案已被本方案取代。

---

## 2. 路线评估与选型

用户约束：独立轻量 Windows 应用、不要求用户装第三方模拟器、不启完整 Android UI、不要求手动装影视仓 APK、保持 Rust + Tauri、优先兼容尽可能多的饭太硬源。

| 候选路线 | 磁盘/内存 | 兼容性 | 是否满足「独立轻量」 | 结论 |
|---|---|---|---|---|
| 雷电/夜神等第三方模拟器 + 宿主 APK（阶段 2） | 数 GB / 1.5–3 GB | 高（真 ART） | ✗ 需安装第三方模拟器 | 否决 |
| 可裁剪嵌入式 Android Runtime（AOSP/ART 裁剪） | 数百 MB–GB 级，需构建与维护镜像 | 高 | △ 体量大、工程重 | 未采用（无需走到这一步） |
| 启动一个「后台 Android Host」进程（无 UI 的 Android 容器） | 数百 MB | 高 | △ 仍需 Android 用户态镜像 | 未采用 |
| **原始 Guard 插件直接加载（本方案）** | **53.6 MB / ~90 MB 进程** | 43/46 可正常运行、14 个直接出可播地址（下一步可继续提升） | ✓ | **采用** |

本方案不是「另一种模拟器」：

- 不加载 Android 框架（无 `system_server`、无 Launcher/SystemUI、无应用进程模型）；
- 仅对 `ftyguard_v8.so` 的 8 个纯算法 native 方法（解密/加密/MD5/签名等）做指令级模拟（unidbg/Unicorn），用于把 `ftyshinidie.guard` 还原成可用的 dex；
- Spider 的 Java 字节码经 dex2jar 翻译后由宿主机 JVM 直接执行，Android/CatVod API 由 ~118 个最小 shim 提供；
- 用户视角：只有一个 `SleeTV.exe`，首次使用 Guard 站点时内部自动解压组件并启动一个本机 JVM 侧车进程。

---

## 3. 最终架构与调用链

```
SleeTV.exe (Tauri 2 / Rust)
├── React Frontend（Browse / Detail / Player / Live / Settings）
├── Rust VOD Core
│   ├── adapters.rs   TVBox 配置解析、站点分类（Maccms / JavaSpider / JsSpider）
│   ├── spider.rs     Spider Runtime 适配：Guard Runtime 生命周期、插件下载/缓存、
│   │                 本地 TCP JSON-RPC、TVBox JSON 归一化、播放地址解析
│   ├── jsruntime.rs  内置 Node sidecar（drpy2 JS Spider）
│   ├── media.rs / proxy.rs  本地媒体代理（注入 UA/Referer、m3u8 重写、Bili 占位解析）
│   └── commands.rs / db.rs / net.rs / core.rs
├── Guard Runtime（内置，首次使用解压到 <数据目录>/guard-runtime）
│   ├── jre/           jlink 最小 JRE 17（6 模块：java.base, java.logging,
│   │                  java.management, jdk.unsupported, jdk.zipfs, jdk.crypto.ec）
│   ├── guard-host.jar GuardHost + GuardUnpacker + HideUtils + 118 个 android/catvod shim
│   └── lib/           unidbg(android/api/unicorn/capstone/keystone/jna/nativelib)、
│                      okhttp/okio、gson、fastjson、android-json、commons-*、
│                      d2j/*（dex2jar 2.4，含 fill-array-data 修复）
└── 插件缓存 <数据目录>/spider_runtime/plugins/<md5>.jar（原始 spider.bin，原样保存）
```

协议（与阶段 2 相同的 JSON-lines TCP，端口默认 17980，token 鉴权）：
`ping` / `load_plugin(jarId, jarBase64)` / `drop_plugin` / `invoke(jarId, siteKey, api, ext, method, args)` / `destroy` / `set_abi` / `stats` / `shutdown`。

一次 Guard 站点调用的完整链路：

1. Rust 从配置取站点 `spider_* .jar` 声明，下载/命中缓存（MD5 校验），`load_plugin` 把原始插件字节发给 GuardHost。
2. `GuardUnpacker`：unidbg（`AndroidEmulatorBuilder.for64Bit()` + `AndroidResolver(23)` + DalvikVM + `JNI_OnLoad`）调用壳的 `DexNative.getLoader(Context)`，JNI shim 提供 `File/InputStream/OutputStream/AssetManager/PathClassLoader/DexClassLoader` 等；`getResourceAsStream("assets/ftyshinidie.guard")` 读到 1.28 MB 密文 → 写出 `config.jar`（内含合法 `classes.dex`，2.67 MB / 1254 类）。
3. `dex2jar`（进程内 `Dex2jarCmd`，使用修补后的 `IR2JConverter`）把 `classes.dex` 翻译成 JVM jar，`URLClassLoader` 加载；`InitOrigin.setClass(HideUtils.class)` 注入壳 native 桥（`DexNativeBridge` → unidbg），再反射 `InitOrigin.init(Application)`。
4. `invoke` 通过反射调用 Spider 的 `init / homeContent / categoryContent / detailContent / searchContent / playerContent / ...`，结果以 JSON 字符串返回 Rust，由 `spider.rs` 归一化为 sleeTV 模型。

---

## 4. 关键问题与修复（均为真实踩坑）

| # | 现象 | 根因 | 修复 |
|---|---|---|---|
| 1 | `InitOrigin.i` 为 null 时，`merge.TM` 反射调用解密/加密/计算接口抛 `NoSuchMethodException`，多数站点 home/list 为空 | 解密后代码用 `InitOrigin.i.getDeclaredMethod(<混淆名>, ...)` 调用 `HideUtils` 的三个方法，方法名是 Dalvik 合法但 Java 源非法的标识符（`\u0b39`×7、`\u0763`×7、`\u0b54`×10），插件不提供 `HideUtils` 类 | `tools/gen_hideutils.py` 用 Python 直接合成 `com/github/catvod/spider/HideUtils.class`（含 `decrypt/encrypt/calcResult` 及三个混淆名方法，字节码 `aload_0; invokestatic DexNativeBridge.*; areturn`）；`InitOrigin.setClass(HideUtils.class)` |
| 2 | jlink JRE 启动报 `NoClassDefFoundError: ManagementFactory / NativeLoader / Keystone`、`cant find zipfs support`、`SSLHandshakeException: handshake_failure` | 裁剪模块/依赖缺失 | JRE 模块固定为 `java.base, java.logging, java.management, jdk.unsupported, jdk.zipfs, jdk.crypto.ec`；lib 补齐 nativelib/capstone/keystone/commons-*/jsr305 等 |
| 3 | 缓存命中时 `InitOrigin.init` 报 `guard native library not found: .../ftyguard_v8.so` | `load_plugin` 缓存分支未设置 `sleetv.guard.so` 系统属性 | 缓存分支与解包分支都设置 `System.setProperty("sleetv.guard.so", ...)` |
| 4 | Windows 下重解包覆盖已 mmap 的 `ftyguard_v8.so` 报「请求的操作无法在使用用户映射区域打开的文件上执行」 | `extractAsset` 直接覆盖已加载的 so | 已存在且非空则复用，不覆盖 |
| 5 | **dex2jar 翻译后所有「大常量数组」全为 0**：`TM.SN/yq/N/tF/zH` 变成重复乱码字符；`Nmyswv` 把 `TM.SN` 当 UA → `IllegalArgumentException: Unexpected char 0xbb9 in User-Agent value` | **dex2jar 2.4（及 master）bug**：`fill-array-data` 超过 500 字节时的优化生成 `System.arraycopy(目标数组, 0, decode_S(hex), 0, len)`，源/目标写反，数据拷进了临时解码数组，目标数组仍是全 0 | 用 CFR 反编译 `IR2JConverter`，修正两处 arraycopy 参数顺序（先解码数组后目标数组），重编译并替换 `dex-translator-v2.4.jar` 中的类；固化在 `guard-runtime/tools/patch_dex2jar.py` + `tools/dex2jar-fix/IR2JConverter.java`，`build_runtime.py` 构建时自动应用 |
| 6 | 部分站点 `SocketTimeoutException` / `handshake_failure`（如 T4 光影，外部站点 `apibfzy.com` 对桌面 UA/网络偶发风控） | 外部站点/网络行为，非运行时缺陷（同站点「T4 奶酪」可正常出播放地址，直连 curl 200 约 3.5 s） | 记录为已知项；建议后续在 Rust `invoke` 层对 `runtime_error` 且消息含 timeout/handshake 的调用重试 1 次（本轮未改） |

---

## 5. 批量验证结果（46 个 Guard 站点）

验证方式：`spikes/guard-emu-poc` 的 `JvmBatch`（与 Guard Runtime 相同的解密链、同一份修复后的 dex2jar）对 46 个 `csp_*Guard` 站点依次执行 真实 `homeContent(true)` → 首个分类 `categoryContent(tid,"1",true,{})` → 首条 `detailContent([vod_id])` → 首个线路/剧集 `playerContent(flag,id)`，单站超时 40 s。

### 5.1 v1 → v2 → v3 演进

| 指标 | v1（初版 PoC） | v2（注入 `InitOrigin.i=HideUtils`） | v3（+ dex2jar fill-array-data 修复） |
|---|---|---|---|
| play_resolved（解析出真实播放地址） | 9 | 11 | **14** |
| no_player（可跑但无播放/异常） | 9 | 9 | 9 |
| player_empty（到详情，播放为空） | — | 3 | 5 |
| detail_empty | — | 3 | 3 |
| list_empty | 9 | 8 | 8 |
| home_empty | 13 | 10 | **6** |
| init_failed | — | 1 | **0** |
| magnet_only | — | 1 | 1 |

> v3 的 `player_empty` 比 v2 多 2 个，是因为 v2 中「详情为空」的站点在 v3 已能拿到详情与剧集（`AiDj`、`AppTT`），但播放阶段仍未出直链——是链路前进而非退化。
> v3 相比 v2 新增可播：`糯米(Nmyswv)`、`厂长(NewCz)`、`多多(Doubao)`、`文采(Jpys)` 等。

### 5.2 v3 逐项结果（46 个）

**play_resolved（14）**

| 站点 | Spider | 首页类目 | 首类条数 | 播放结果形态 |
|---|---|---|---|---|
| 韩剧 | Hanquan | 4 | 36 | TVBox 本地代理占位 `…/proxy?do=m3u8&url=…`（Rust 解析为真实 m3u8） |
| MTV1 | Music | 8 | 30 | 真实直链 `m701.music.126.net/…` |
| 奶酪 | T4 | 23 | 20 | 代理占位 `do=m3u8` |
| 风云 | Fy | 8 | 24 | 代理占位 `do=m3u8` |
| 荐片 | JPJ | 6 | 14 | 代理占位 `do=m3u8` |
| 厂长 | NewCz | 11 | 20 | 真实 CDN 直链 `lf6-csp-sign.bytetos.com/…` |
| 花生 | Huashu | 5 | 40 | 真实直链 `pcvideo.5g.wasu.tv/…` |
| 糯米 | Nmyswv | 5 | 29 | 代理占位 `do=m3u8`（修复 dex2jar 后恢复） |
| 文采 | Jpys | 4 | 48 | 真实直链 `ppvod011.blbtgg.com/…` |
| 皮蛋 | PianDi | 4 | 17 | 真实直链 `p6-volc-community-sign.byteimg.com/…` |
| 九五 | K9580 | 4 | 54 | 真实 m3u8 `hello.ooo0ooo.top/live/…` |
| 多多 | Doubao | 4 | 37 | 真实 m3u8 `rtmpcdn.com/live/…` |
| 有声小说 | YueTing | 2 | 20 | 真实直链 `fmfm.fdhtbz.cn/stream/…` |
| Aid | FirstAid | 8 | 19 | 真实直链 `vod.youlai.cn/…` |

**其余站点（32）**

| 类别 | 数量 | 站点（Spider） | 说明 |
|---|---|---|---|
| no_player | 9 | MDrive(MyDrive)、alllive(Alllive)、MTV/Bili/Biliych/少儿教育/小学课堂/初中课堂/高中教育(Bili ×7) | B 站系 7 个站点本身多数可用（`Bili` 实测分类 36 条、详情含 `vod_play_from/url`、`playerContent` 返回 `do=bili` 代理占位，由 Rust `resolve_bili_placeholder` 解析为直链）；批量中 B 站公开 API 返回波动（缺字段 NPE / 解析越界），属外部接口不稳定。MyDrive 为 Gson 解析网盘配置失败，alllive 为 JSON 空对象 NPE |
| player_empty | 5 | 爱刷(Sssp)、AiDj、粤迷(MaiDuiDui)、剧迷(JumiTv)、热播(AppTT) | 已能拿到首页/分类/详情/剧集列表，播放阶段返回空（其中粤迷、剧迷、热播等依赖登录/付费/加密线路或空地址列表） |
| detail_empty | 3 | 点我切源(DouDou)、seed(Seedhub)、立播(Libvio) | 列表可出，详情返回 0（外部接口/参数/风控） |
| list_empty | 8 | 瓜子(Appgz)、比特(Bttwoo)、ZPan/JPan(S_zps)、YpanSo、BpanSo、抠搜(KkSs)、UC(UuSs) | 分类可出但列表为 0（网盘搜索/登录型源居多） |
| home_empty | 6 | 玩偶(WoGG)、光影(T4)、Dm84、吃瓜(LiveGz)、push_agent(Push)、cc(配置指向的类不存在) | 光影 T4 为外部站点 TLS 波动（同插件的奶酪 T4 正常）；LiveGz 为 JSON null NPE；cc 的 `csp_XPathGuard` 不在插件里 |
| magnet_only | 1 | 新6V(SixV) | 正常返回 `magnet:?xt=urn:btih:…` |

---

## 6. 体积、耗时与资源（实测）

| 项 | 数值 |
|---|---|
| 内嵌运行时包 `src-tauri/resources/guard-runtime.zip` | 43,311,051 B（41.3 MB），version `c37adf1cb1a56373` |
| 解压后 `guard-runtime/` 磁盘占用 | 53.6 MB（jre ≈31 MB + lib ≈23 MB + guard-host.jar 96 KB） |
| 便携版 EXE（内嵌运行时） | 95.9 MB（`release/SleeTV_1.0.0_portable_guard.exe`，md5 `1f52296daed5809efbd0e4aac9525094`） |
| NSIS 安装包 | 86.6 MiB（`release/SleeTV_1.0.0_x64-setup_guard.exe`，md5 `4fcd5caabd6221669b25973d28e66222`） |
| 首次解压 | Rust 单元测试实测「解压 53.6 MB + 启动 JVM + ping 成功」合计 **2.49 s** |
| GuardHost `load_plugin`（冷缓存） | 6.6–6.7 s（unpack/Unicorn 解密 ≈2.1 s + dex2jar ≈4.4 s） |
| `load_plugin`（缓存命中） | 0.15 s |
| `homeContent` / `categoryContent` | 0.00–0.47 s / 0.04–1.5 s（视外部站点） |
| JVM 进程内存（加载插件后，空闲） | 约 88 MB（堆使用 26 MB / 上限 640 MB，`-Xmx640m`） |
| 多次真实调用后 | 堆使用峰值观测 ≈255 MB（5 个实例 + B 站/韩剧/糯米调用） |
| 单站点序列化总耗时 | ≤ 数秒（含每次调用 1 次外部请求） |

复现命令：

```bash
# 构建运行时（含 dex2jar 补丁、jlink JRE、guard-host.jar 与 zip）
python guard-runtime/tools/build_runtime.py
# 仅重新应用 dex2jar 修复（幂等）
python guard-runtime/tools/patch_dex2jar.py
# 验证内嵌包解包与 GuardHost 启动
cargo test --lib extracts_embedded_runtime -- --nocapture   # 在 src-tauri 下
# 构建 EXE 与安装包（需 MSVC / Node / cargo 环境，脚本见历史命令）
pnpm tauri build
# 46 站点批量复测（PoC 目录 spikes/guard-emu-poc）
java -noverify -Xmx512m -Dfile.encoding=UTF-8 -Dsleetv.guard.so=work/ftyguard_v8.so \
  -cp "work/jvm-classes;work/classes;<fresh-dex2jar-jar>;work/rtlib/*" \
  JvmBatch work/sites_jvm.jsonl work/jvm_batch_results_v3.jsonl 40
```

---

## 7. 与阶段 2（雷电模拟器）方案对比

| 维度 | 阶段 2：雷电模拟器 + 宿主 APK | 阶段 3：内置 Guard Runtime（当前） |
|---|---|---|
| 用户需安装第三方模拟器 | 是（雷电 LDPlayer14） | **否** |
| 额外磁盘 | 模拟器数 GB + 镜像 | 53.6 MB（首次自动解压） |
| 常驻内存 | 1.5–3 GB | ~90 MB 侧车进程（空闲）；无请求可停 |
| 启动 | 模拟器冷启动 + adb 端口转发 + 安装 APK | 首次解包 <2.5 s，之后即时 |
| 外部依赖 | adb.exe / 模拟器管理器 / 端口 5555 | 无（仅自身 jre 与 jar） |
| 架构 | Rust + Tauri + 外部 Android Host APK | Rust + Tauri + 内置 JVM 侧车（JRE 17） |
| Spider 执行方式 | Android ART 真实执行（Dubious ARM 转译） | dex2jar 翻译 + 宿主机 JVM + android/catvod shim + Unicorn 解壳 native |
| 兼容性（46 站点） | 27 个端到端可播（含 JS 源、直播等，口径更宽） | 14 个直接解析出播放地址；43/46 可真实运行到结构化结果（见 §5.2） |
| 维护成本 | 依赖模拟器版本/端口/权限 | 依赖 shim 覆盖率与外部站点；无外部软件 |

> 说明：阶段 2 的「27 个可播」是含 3 个 JS 源与直播/音源、并经过 Rust 代理取流的端到端口径，且受模拟器环境与当时源站状态影响；阶段 3 的 14 个是**仅 Guard 插件的 playerContent 直接返回值**口径（且未经过 sleeTV 播放器与代理取流的二次验证）。两者不完全可比，但阶段 3 在兼容性之外的所有用户约束上都有决定性优势，且在持续改进中（见 §8）。

---

## 8. 剩余局限与下一步（按性价比排序）

1. **T4 光影类外部站点波动**（已定位，非运行时缺陷）：`T4.init` / `homeContent` 依赖对 `apibfzy.com` 的外部请求，偶发失败时插件内部吞掉异常并返回空串/空对象（日志中表现为 json 解析错误或 AIOOBE）；同一 `spider.bin`、同一 ext 连续复测，失败与成功（返回 8864 页真实数据）交替出现。建议在 Rust 的 Spider 调用层对「空结果 + 已知波动站点」做 1 次延迟重试，并在 UI 上给出「源站响应异常，重试」提示（本轮未改）。
2. **B 站系 7 个站点**：`Bili` 本身链路已验证可返回分类/详情/`do=bili` 占位（Rust 已有 `resolve_bili_placeholder`）；批量失败主要来自 B 站公开接口返回波动（缺字段 → NPE / 越界）。可在 shim 或 Rust 侧对 B 站 API 响应做容错，或让 GuardHost 对空字段返回空结果而非抛异常。
3. **player_empty 5 个（爱刷/AiDj/粤迷/剧迷/热播）**：多为需登录/付费/线路为空，建议逐个抓包确认，必要时在播放失败时给出明确用户提示（「该源需登录/源站无可用线路」）。
4. **detail_empty 3 个 / list_empty 8 个**：网盘搜索、登录型源与部分外部接口失效所致；`Appgz`、`Bttwoo` 可进一步定位是否依赖 `ext` 配置。
5. **shim 覆盖率**：`SQLiteDatabase.rawQuery` 目前返回 null（`TM`/`FA` 的配置缓存 NPE 被捕获，不影响主流程）；可补一个内存版 SQLite 空 Cursor，减少无意义异常日志并避免个别站点依赖缓存时失败。
6. **插件自起的 NanoHTTPD 代理**：目前为 no-op，插件拿不到本地代理端口（回退 `127.0.0.1:-1` 占位），由 Rust（`m3u8` 解包、`do=bili` 解析）兜底；对 `m3u8`/`bili` 之外的 `do=` 类型（如自定义直播代理）可在 GuardHost 内嵌一个最小 HTTP 代理，或由 Rust 代理按 `do` 分发。
7. **`-noverify`**：dex2jar 输出缺 StackMapTable，JRE 启动参数需 `-noverify`（JDK 17 仍支持，但已标记弃用）。若未来升级 JRE 需评估。
8. **完整 Android Runtime 是否是必要选项**：现阶段不需要；仅当出现大量「非 Guard 的原生 so/完整 Android API」插件时才需重新评估，届时按用户要求给出最低资源/体积再决策。

---

## 9. 本次改动文件清单

**新增（运行时源码 `guard-runtime/`）**

- `guard-runtime/src/com/sleettv/guardhost/GuardHost.java`：JSON-lines TCP 服务，`ping/load_plugin/drop_plugin/invoke/destroy/set_abi/stats/shutdown`，实例缓存、反射调用与错误分类。
- `guard-runtime/src/com/sleettv/guardhost/GuardUnpacker.java`：unidbg 解壳（`DexNative.getLoader` → `config.jar` → `classes.dex`）。
- `guard-runtime/src/com/github/catvod/spider/DexNativeBridge.java`：unidbg 封装壳 native（`decrypt/encrypt/calcResult/noxSign/native_ting_md5` 等）。
- `guard-runtime/shim-src` + `shim-src-gen`：118 个 android / dalvik / catvod 最小 shim。
- `guard-runtime/tools/gen_android_stubs.py`、`gen_hideutils.py`、`build_runtime.py`。
- `guard-runtime/tools/dex2jar-fix/IR2JConverter.java` + `patch_dex2jar.py`：**dex2jar fill-array-data 修复**（`build_runtime.py` 自动应用）。
- `guard-runtime/lib/`（运行时依赖，含已修补的 `d2j/dex-translator-v2.4.jar`）、`lib-compile/json.jar`、`jre/`（jlink 生成）、`dist/`。
- `src-tauri/resources/guard-runtime.zip`：内嵌运行时包（41.3 MB，version `c37adf1cb1a56373`）。

**修改**

- `src-tauri/src/spider.rs`：改为内置 Guard Runtime（`include_bytes!` 嵌入、`zip_extract_all` 解包、`spawn_guard_host` 启动 jlink JRE、`runtime_status/start/stop/restart`、`ensure_runtime_ready`、`invoke`）；新增单元测试 `extracts_embedded_runtime_and_starts_host`（实测通过，2.49 s）。
- `src-tauri/Cargo.toml`：加 `flate2 = "1"`。
- `src/types.ts`、`src/pages/Settings.tsx`：运行时状态字段改为 `runtime/java_path/runtime_dir/runtime_installed/runtime_size_mb/bundle_size_mb/...`；移除 adb 路径设置；新增「无需模拟器 / 第三方软件」说明。
- `spikes/guard-emu-poc/`（PoC 工程）：`DexNativeBridge/GuardUnpacker/GuardHost/JvmBatch/JvmRun/TMDecode/TMProbe/BridgeTest` 等；`work/jvm_batch_results_v3.jsonl`、`work/jvm_batch_v3.log` 为本次批量原始记录。

**产物**

- `release/SleeTV_1.0.0_portable_guard.exe`（95.9 MB）
- `release/SleeTV_1.0.0_x64-setup_guard.exe`（86.6 MiB）
- 旧产物 `SleeTV_1.0.0_portable_spider.exe` / `SleeTV_1.0.0_x64-setup.exe`（阶段 2 模拟器方案）保留在同一目录，勿混用。
