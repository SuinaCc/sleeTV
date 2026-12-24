# JVM Spider Host 可行性 PoC 结果（csp_DouDouGuard）

日期：2026-12-24
目标：验证「dex2jar + 独立 JVM Host + Android API Shim」能否加载并执行饭太硬配置（`http://www.饭太硬.net/tv`）顶层 `spider` 中的 `csp_DouDouGuard`。

## 结论（先说结果）

**不可行。** 该方案在启动阶段即被这个 Spider 插件自带的安全壳拦住，失败点不在 Android API 兼容层，而在
ARM 原生库这一层，JVM 侧无法提供替代实现：

- `classes.dex` 里没有任何站点业务逻辑，只有 56 个 `XxxGuard` 壳类（`DouDouGuard` 仅有一个空构造）；
- 壳类的所有请求方法都委托给 `DexNative` 的 **8 个 native 方法**（`getLoader/getSpider/proxyInvoke/decrypt/...`）；
- `DexNative.<clinit>` 会把 `assets/ftyguard_v8.so`（AArch64 ELF）或 `assets/ftyguard_v7.so`（ARMv7 ELF）
  释放到缓存目录并调用 `System.load()`，失败异常被吞掉；随后任何 native 方法调用都会抛
  `UnsatisfiedLinkError`；
- 真正的 47 个站点代码在加密的 `assets/ftyshinidie.guard`（1.28 MB，高熵、非普通 ZIP）里，
  必须由 ARM 原生库 `libftyguard` 解密后才能得到真实的 dex。

## PoC 做法

目录：`spikes/jvm-spider-poc/`（`run-poc.sh` 可复现，原始输出见 `poc-output.txt`）

1. 从导入的 `spider` 插件（1,407,551 字节，SHA-256 `bd553718…34bc`，MD5 与配置声明 `9d27dfc2…` 一致）
   取出 `classes.dex`（38,244 字节，81 个类）。
2. 用 dex2jar 2.4 将 `classes.dex` 转换为 `guard.jar`（54 KB）——**转换本身成功**。
3. 按壳 dex 实际引用的签名编写最小桩：
   `com.github.catvod.crawler.Spider`、`android.content.Context/ContextWrapper/SharedPreferences`、
   `android.content.pm.ApplicationInfo`、`android.app.Application`、`android.os.Build`（CPU_ABI=arm64-v8a）、
   `android.util.Log`、`dalvik.system.DexClassLoader`。
4. JDK 17（Temurin 17.0.21.1）上按真实调用顺序执行：`System.load(.so)` → `Init.init(context)` →
   `new DouDouGuard()` → `homeContent(true)`。

## 实际输出（摘录）

```
[poc] spider.bin size=1407551 sha256=bd553718f71d84114e821ed0ef1928de62524e726c42a6b8871f8b61465634bc

==stage-1 native-library-load==
System.load assets/ftyguard_v8.so -> UnsatisfiedLinkError: ...\ftyguard_v8.so: %1 不是有效的 Win32 应用程序。
System.load assets/ftyguard_v7.so -> UnsatisfiedLinkError: ... Can't load this .dll (machine code=0x34) on a AMD 64-bit platform

==stage-2 Init.init(context)==
root cause -> UnsatisfiedLinkError: 'java.lang.Object com.github.catvod.spider.DexNative.getLoader(java.lang.Object)'

==stage-3 new DouDouGuard()==
root cause -> UnsatisfiedLinkError: 'java.lang.Object com.github.catvod.spider.DexNative.getSpider(java.lang.Object, java.lang.String)'
    at com.github.catvod.spider.DexNative.getSpider(Native Method)
    at com.github.catvod.spider.Init.getSpider(Unknown Source)
    at com.github.catvod.spider.BaseSpiderGuard.<init>(Unknown Source)
    at com.github.catvod.spider.DouDouGuard.<init>(Unknown Source)
```

## 反编译（javap）确认的调用链

```
DouDouGuard.<init>
  -> BaseSpiderGuard.<init>
       -> Init.getSpider(this.getClass().getName())
            -> DexNative.getSpider(loader, name)        // native
Init.init(context)
  -> DexNative.<clinit>
       -> System.load(cacheDir + "/.ftyfnw<rand>")       // 释放 assets/ftyguard_v8.so 后加载
  -> DexNative.getLoader(context)                       // native
BaseSpiderGuard.homeContent / categoryContent / detailContent / searchContent / playerContent / init
  -> 委托给 Init.getSpider 得到的真实 Spider 实例
```

## 对任务书各阶段的影响

| 阶段 | 结论 |
|---|---|
| 2. JVM Host + dex2jar | 可运行，但对本插件只能得到 56 个壳类，无法得到站点实现 |
| 3. Android API Shim | 不是当前瓶颈；即使把这些 API 全部补齐也过不了 native 库这关 |
| 4. Rust Spider RuntimeAdapter | 若只做通用调用框架，需要在站点上明确标注「Spider Runtime 不可用：插件含 ARM 原生加固壳」 |
| 5. 播放兼容 | 依赖 4 的结果，当前拿不到 `playerContent` 返回 |
| 10. 验收标准第一阶段 | 「至少一个 DouDouGuard 站点成功执行首页」在当前技术路线下无法达成 |

## 能跑通的替代路径（供决策）

1. **Android 运行时（能原样运行这 47 个站点）**：在安卓模拟器 / 盒子 / 手机上的 TVBox、影视仓中导入同一份配置。
2. **不依赖加固壳的 Spider**：
   - 该配置里 3 个 `drpy2.min.js` 站点（虎牙、斗鱼、兔小贝）可由 JS Spider 引擎执行；
   - 其它未加固的 `csp_*` jar（普通 jar，无 native 库）可由 JVM Host 执行；
   - 或换用/叠加直连 Maccms API 或 drpy 类型的配置源。
3. **ARM 原生库仿真（unidbg 思路）**：仿真 `libftyguard` 解出真实 dex，再交给 JVM 运行。技术上可行但属于绕过插件加密保护，
   且工作量与不确定性极大（需要处理 JNIEnv 回调、DexClassLoader 等），不建议作为默认方案。
