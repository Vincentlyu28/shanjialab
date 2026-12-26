# 山甲实验室 · Shanjia Lab

山甲实验室（Shanjia Lab）是独立医疗AI测评与研究平台，实时发布前沿模型和垂直产品在医患诊疗、医药营销的测评结果。我们帮助药企做好AI搜索营销，也期待提升医疗AGI诊疗能力。

**正式官网：https://www.shanjialab.com/**

Shanjia Lab is an independent healthcare AI evaluation and research platform, publishing timely evaluation results of frontier models and specialized products in clinical care for patients and physicians, and pharmaceutical marketing. We help pharmaceutical companies improve AI search marketing and aspire to advance the clinical capabilities of healthcare AGI. Published via GitHub Pages static export; custom-domain settings are managed in GitHub Pages, not by a repository CNAME file.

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

公开博客提供 `/feed.xml`（RSS 2.0），自动使用文章索引中的真实发布日期；Sitemap 对中英文博客页面提供文章记录中的更新时间，不对无明确更新时间的栏目虚构日期。构建校验检查 Feed 链接、文章数量及 Sitemap 日期。

### IndexNow 自动通知

官网部署成功后，独立的 IndexNow 任务会向 https://api.indexnow.org/indexnow 通知新增、实质更新及删除的公开 Sitemap URL。首次接入提交现有公开页面，后续使用已接受的内容指纹去重（GitHub Actions 缓存被清理时会重新建立基线）。交互式测评与论文页面还会跟踪对应的公开数据文件。不会提交私有题库、下载文件或其他非 Sitemap 页面。根目录的 IndexNow 文本密钥按协议公开，用于所有权验证，不是微软账户凭据。收到 HTTP 200/202 仅代表通知被接受，不保证索引；失败不影响已经完成的 Pages 部署，后续运行可重试。可在 GitHub Actions 和 Bing Webmaster Tools 的 IndexNow 页面查看结果。
