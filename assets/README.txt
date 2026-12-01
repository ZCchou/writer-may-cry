Writer May Cry 素材收集与提取记录
日期：2026-12-01

打开 review.html，可查看透明图片、七档截图并试听报幕候选音频。

已完成
1. extracted/letter-A.png、letter-B.png：从下载的 RGBA PNG 分离并裁切透明边界，保留原有透明通道。
   实际下载的来源 PNG 只有 A、B 两个字母，尺寸为 1259×684；站点宣称的尺寸和“Style Ranks”名称不能当作完整七档素材的证据。
2. extracted/preview-cutouts/：7 张透明抠图草稿。包括 Apocalyptic、Badass、Crazy、Savage、Smokin'、Style!! 和 S 字母。
   它们来自带棋盘格的 JPEG 预览，经像素背景分离而得，存在锯齿、白边和高光损伤。不是原始 PNG，也不是无损游戏贴图。
3. references/game-hud-*.jpg：D、C、B、A、S、SS、SSS 共 7 张 121×121 游戏画面裁切图。
   带有游戏背景；SS 图还有遮挡，只用于对照外观，不能作为透明组件素材。
4. audio/candidates/：7 档各 1 个社区报幕 MP3 候选，另有 SSS-alt 备选，共 8 个。
5. audio/wav-candidates/：将上述全部音频完整解码为 16-bit PCM WAV，保留各自采样率和声道，没有变速、裁剪或响度修改。
   技术核验：全部可以解码、包含非零音频、WAV 帧数和时长正确。尚未完成听辨；社区标题不能证明全部都是 DMC5 同一位原版报幕员。
6. contact-sheet.png：已提取图片的暗底预览。
7. manifest.json：处理后文件的来源、状态、尺寸/音频参数和 SHA-256。

主要来源
- A/B PNG 页面：https://www.pngitem.com/middle/iwooTJw_devil-may-cry-5-style-ranks-hd-png/
- A/B PNG：https://www.pngitem.com/pimgs/b/303-3034951_devil-may-cry-png.png
- JPEG 预览：https://www.hiclipart.com/search?clipart=devil+May+Cry+5
- 七档游戏画面：https://dmc-gh.com/dmc5/data/stylish-rank.html
- 大图 HUD 参考：https://playcraft.space/gallery/devil-may-cry-5/style-rank-combat-hud/
- 社区音频：https://www.myinstants.com/en/search/?name=DMC5
  其他音频搜索词为 crazy dmc、badass dmc、apocalyptic、smokin sexy style。
  每个 WAV 的确切 MP3 地址记录在 manifest.json；原 MP3 来源见 audio/candidates/sources.json。
- 各预览图的确切地址见 references/downloads.json。

还缺的原始素材
- 完整 D/C/B/A/S/SS/SSS 高质量、带透明通道的 HUD 原贴图及相关特效图集。
- 完整评级文字，特别是 Dismal、Sick Skills、SSS 中的 Sexy 等。
- 同一原版报幕员七档各两段的 14 段语音；目前 8 个是社区候选，不是完整游戏语音库。
- 原版升级、维持、降级等动画参数与分层素材；截图不能恢复这些信息。

当前阻碍与后续提取入口
- HiClipart 原 PNG 下载要求人工 CAPTCHA，未绕过；目前仅处理了公开 JPEG 预览。
- Nexus 原素材/Mod 下载未取得；部分请求返回 403。
- 常见 Steam 安装路径和 Steam 注册表项未找到本机 DMC5 安装，未进行全盘扫描，也未从本机游戏包解出任何文件。
- 原版语音提取参考：https://www.nexusmods.com/devilmaycry5/articles/34
  教程评论给出的文件名是 ingame_cmn_v.bnk.2.x64.en，位于解包后的 natives/x64/sound/wwise 下；不同版本需实际核对。
  教程中的语音槽位：D 02/05，C 10/11，B 04/08，A 01/07，S 09/14，SS 03/13，SSS 06/12。
  后续可用游戏安装目录或已解包的 .bnk/.wem/.tex 文件继续提取；保留原文件，不修改游戏安装。

来源识别
aresalberto0226/StylishRank 的 README 明确说评级图为 AI 生成，故没有把该项目图片当成原版收入。
https://github.com/aresalberto0226/StylishRank

版权与状态
这是本地素材研究包。来源站点和社区上传不代表 Capcom 授予应用分发许可；保留来源，发布应用前另行处理资源使用许可。

复现
项目 tools/extract_assets.py 只读取本地素材，不联网。使用 Pillow、NumPy、SciPy 和 miniaudio；本项目 miniaudio 安装在 .tools/。
