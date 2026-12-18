# 山甲实验室 · Pangolin Lab

山甲实验室（Pangolin Lab）是独立医疗 AI 测评与研究平台，发布患者端和医生端产品测评、排行榜、企业志及论文研读。

**正式官网：https://www.shanjialab.com/**

Independent healthcare AI evaluation and research. Published via GitHub Pages static export; custom-domain settings are managed in GitHub Pages, not by a repository CNAME file.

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
