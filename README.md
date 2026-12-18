# 山甲实验室 · Pangolin Lab

Sites v88 的 GitHub Pages 静态版本。测试路径为 https://vincentlyu28.github.io/shanjialab/ 。仓库不设 CNAME，不接入正式域名。

## 构建

使用 Python 3.12+、Node.js 24。克隆后在仓库根目录执行

```sh
python3 scripts/restore-public.py
cd source
npm ci --ignore-scripts
npm run build
cd ..
python3 scripts/check-pages.py
mkdir -p .preview
ln -sfn ../source/out .preview/shanjialab
python3 -m http.server --bind 127.0.0.1 -d .preview 8080
```

打开 http://127.0.0.1:8080/shanjialab/ 。发布目录只有 source/out。Pages 的源设为 GitHub Actions，工作流在 main 分支推送或手动运行时构建并校验。请勿将仓库根目录直接发布为网站。

原始压缩包只用于首次离线导入。请阅读 [迁移与许可记录](MIGRATION.md)。
