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
