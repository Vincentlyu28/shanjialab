# v88 迁移与发布范围

两个原始归档经仓库 scripts/import-v88.py 校验 SHA-256 并导入隔离工作区，原始导入共 11,405 份文件。该工具只用于在空白副本中复核原包，不能直接将其输出发布。公开构建只运行 scripts/restore-public.py，校验 assets/SHA256SUMS 后依次拼接并恢复评审后的静态文件。压缩分片上限 4 MiB，构建不下载外部题库。

## 公开内容

- 保留首页、山甲测评与排行榜、医院工具、三篇博客正文和 13 篇文献的研究页。保留 210 份公开测评回答，一处本机路径已脱敏。论文编辑记录仅写入浏览器本地存储。没有后台、登录、会话或账户同步服务。
- 此版本不含测评集汇总、题库、独立测题阅读器或下载包。122,438,661 字节的 ObligationBench 原件、分片和镜像均排除。保留论文研读与论文间的图谱关系。
- 隐去个人手机和微信二维码，保留公开署名和社交平台入口。请勿将未脱敏病历、会话、环境文件或未审查的原始导入目录加入 Git。

## 第三方内容

本仓库不对第三方资源授予统一许可。图片、产品标识与论文的权利归原作者。引用、原文、翻译和山甲解读应分别识别。按原包的来源与许可记录整理，尚未取得额外的商业使用授权。

- AgentBench、CheckList、Code4Detail、RarePhenix、Kurate、MedDistractQA（2025）按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名保留。作者、出处、版本及整理方式见 source/data/paper-studies 和对应阅读页。页图、文本转换及中译均为整理版本。
- [MedDistract 2026](https://arxiv.org/abs/2610.08585) 按原包标注的 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 仅供非商业研读，译文及改编沿用该许可。商业化前须移除或另获授权。
- HealthBench Professional 论文、Utah OAIP 文件、流感风险沟通论文未确认原文再分发权限，省略 PDF、全文译本和页图，保留研究页和发布方链接。PatientAgentBench、DDI 和 OpenEvidence 使用研究保留原有解读与外部入口。
- 首页富士山图片署名 Kumiko Shimizu，保留原作者链接。模型标志用于产品识别。依赖许可按上游包与 vendor 内的声明执行。

### Blog view counts

GitHub Pages remains a static export. The public blog counter uses the PangolinLab Sites Worker at `https://pangolinlab.vincentlyu.chatgpt.site/api/blog/views`; its D1 table is shared by the Site and www.shanjialab.com. The static client omits credentials, and the Worker grants CORS to the canonical www origin. If that endpoint is unavailable, articles and navigation continue to work, counts are hidden, and the featured section falls back to the latest three posts. If the API hostname or canonical domain changes, update the client endpoint and Worker origin allowlist together.

Qualified reads count once per independently opened article after five continuous visible seconds. A new page visit may count again without a 30-minute browser cooldown. Network retries reuse one random per-visit receipt; the Sites Worker deduplicates it atomically and expires receipts after 24 hours. No existing aggregate count is reset. Deploy the matching Sites backend (including its additive receipt-table migration and current article index) before deploying this client.
