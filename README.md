# 山甲实验室 · Shanjia Lab

山甲实验室（Shanjia Lab）是独立医疗AI测评与研究平台，实时发布前沿模型和垂直产品在医患诊疗、医药营销的测评结果。我们帮助药企做好AI搜索营销，也期待提升医疗AGI诊疗能力。

**正式官网：https://www.shanjialab.com/**

Shanjia Lab is an independent healthcare AI evaluation and research platform, publishing timely evaluation results of frontier models and specialized products in clinical care for patients and physicians, and pharmaceutical marketing. We help pharmaceutical companies improve AI search marketing and aspire to advance the clinical capabilities of healthcare AGI. Published via GitHub Pages static export; custom-domain settings are managed in GitHub Pages, not by a repository CNAME file.

## 公开研究与文章原文 · Official research and articles

山甲实验室的文章原文、署名及测评结论以正式官网为准。本仓库是网站源代码仓库，不替代官网正文。The official website is the canonical source for published articles, authorship and research findings.

- [山甲博客（中文）](https://www.shanjialab.com/blog/) · [Blog (English)](https://www.shanjialab.com/en/blog/)
- [山甲测评](https://www.shanjialab.com/evaluations/) · [医疗AI工具](https://www.shanjialab.com/hospital/)
- [作者吕坤 / Vincent Lyu](https://www.shanjialab.com/about/vincent-lyu/) · [庞俊杰 / Junjie Pang](https://www.shanjialab.com/about/junjie-pang/)
- [RSS](https://www.shanjialab.com/feed.xml) · [Sitemap](https://www.shanjialab.com/sitemap.xml)

### 已发表文章（官网原文链接）

- [蚂蚁健康：以阿福为支点，撬动医、药、险与硬件协同](https://www.shanjialab.com/blog/ant-health-ai-company-profile/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/ant-health-ai-company-profile/)
- [京东健康：最不急于变现的AI医疗玩家](https://www.shanjialab.com/blog/jd-health-ai-company-profile/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/jd-health-ai-company-profile/)
- [字节跳动：豆包小荷背后的万亿医疗大战略](https://www.shanjialab.com/blog/bytedance-healthcare-ai-company-profile/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/bytedance-healthcare-ai-company-profile/)
- [阿里健康：三年不考虑AI医疗商业化](https://www.shanjialab.com/blog/alibaba-health-ai-company-profile/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/alibaba-health-ai-company-profile/)
- [百川智能：造AI医生的大模型公司](https://www.shanjialab.com/blog/baichuan-ai-company-profile/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/baichuan-ai-company-profile/)
- [讯飞医疗：延续十年的AI医疗梦想](https://www.shanjialab.com/blog/iflytek-healthcare-ai-company-profile/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/iflytek-healthcare-ai-company-profile/)
- [未来医生：AI医疗的全生态玩家](https://www.shanjialab.com/blog/future-doctor-ai-company-profile/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/future-doctor-ai-company-profile/)
- [智诊科技：AI医疗江湖中的气宗代表](https://www.shanjialab.com/blog/zhizhen-ai-company-profile/) · 吕坤 · [English](https://www.shanjialab.com/en/blog/zhizhen-ai-company-profile/)
- [全诊医学：AI写病历是不是门好生意？](https://www.shanjialab.com/blog/quanzhen-medical-ai-scribing/) · 吕坤 · [English](https://www.shanjialab.com/en/blog/quanzhen-medical-ai-scribing/)
- [聊聊医生不想交给AI的事](https://www.shanjialab.com/blog/doctors-day-2026/) · 山甲实验室 · [English](https://www.shanjialab.com/en/blog/doctors-day-2026/)

完整及后续更新的文章目录见 [山甲博客](https://www.shanjialab.com/blog/)。

## 构建

使用 Python 3.12+、Node.js 24。克隆后在仓库根目录执行

```sh
python3 scripts/restore-public.py
cd source
npm ci --ignore-scripts
npm run build
cd ..
python3 scripts/check-pages.py
python3 -m http.server --bind 127.0.0.1 -d source/out 8080
```

打开 http://127.0.0.1:8080/ 。发布目录只有 source/out。Pages 的源设为 GitHub Actions，工作流在 main 分支推送或手动运行时构建并校验。请勿将仓库根目录直接发布为网站。

原始压缩包只用于首次离线导入。请阅读 [迁移与许可记录](MIGRATION.md)。

## 搜索与 AI 可发现性

静态构建生成 `/sitemap.xml`，包含核心栏目与全部公开博客正文；`/robots.txt` 允许搜索爬虫访问。每个公开页面使用正式域名的独立 canonical；首页提供 Organization / WebSite JSON-LD。构建校验检查这些文件及链接一致性。新增独立路由时，请同步更新 sitemap 和对应页面 metadata。题库、私有数据与未授权资源仍按迁移规则排除。

首页和中文博客提供 `/feed.xml`（RSS 2.0），自动使用文章索引中的真实发布日期；Sitemap 对中英文博客页面提供文章记录中的更新时间，不对无明确更新时间的栏目虚构日期。构建校验检查 Feed 链接、文章数量及 Sitemap 日期。

### 博客发布验收

同一篇文章在 `source/data/blog/index.json` 和 `source/data/blog/articles.json` 中应使用一致的 slug、标题、署名、日期、分类和摘要。保留历史署名，引用本文区提供对应语言的永久链接，中文 RSS 使用 dc:creator 标注作者，description 保留摘要，content:encoded 包含公开的正文段落、访谈及原文链接，不含图片与附件。引用时请使用各条目的 link。中英文博客目录的 CollectionPage 和 ItemList 按“所有文章”的顺序列出原文，文章末尾提供相邻文章直达链接。构建检查覆盖目录顺序、文章互链及 RSS 正文。

发布前会核对目录链接、文章元数据和静态正文（每个语言版本的正文段落合计至少 100 个非首尾空白字符）。部署后从 GitHub Actions 访问正式域名，逐项比对首页、双语博客目录、全部双语文章、robots.txt、Sitemap 和 RSS 与构建文件的 SHA-256。结果见当次运行的 Summary。该检查不执行阅读量脚本，也无法证明搜索引擎已收录。日志另行报告裸域名和 /blog 的跳转结果，供区分入口问题与规范地址的可用性。

若报告只出现少数内容不一致，先排查 CDN 缓存。失败项会在 10、30、60 秒后分别重试。若仍失败，已部署的网站会保留，暂停当次 IndexNow 通知。确认当前 main 仍是该版本后，可在 Actions 重跑失败任务。已有更新版本时，以最新部署为准。排查 TLS、HTTP 错误时优先看失败路径和具体响应。

在构建并完成 check-pages.py 检查后，可手动验收与当前发布完全相同的构建产物。

```sh
python3 scripts/test_verify_public.py
python3 scripts/verify_public.py manifest /tmp/public-checks.json
python3 scripts/verify_public.py verify /tmp/public-checks.json
```

### IndexNow 自动通知

官网部署并通过公网验收后，独立的 IndexNow 任务会向 https://api.indexnow.org/indexnow 通知新增、实质更新及删除的公开 Sitemap URL。首次接入提交现有公开页面，后续使用已接受的内容指纹去重（GitHub Actions 缓存被清理时会重新建立基线）。交互式测评与论文页面还会跟踪对应的公开数据文件。不会提交私有题库、下载文件或其他非 Sitemap 页面。根目录的 IndexNow 文本密钥按协议公开，用于所有权验证，不是微软账户凭据。收到 HTTP 200/202 仅代表通知被接受，不保证索引；失败不影响已经完成的 Pages 部署，后续运行可重试。可在 GitHub Actions 和 Bing Webmaster Tools 的 IndexNow 页面查看结果。
