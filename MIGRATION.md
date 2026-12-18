# 山甲实验室 · 独立官网迁移

当前仅提交导入工具，尚未提交完整网站源码和资源，尚未开通 GitHub Pages。

原始 Sites v88 导出包含两个文件：`ShanjiaLab-v88-01-Site.tar.gz` 与 `ShanjiaLab-v88-02-Public-Data.tar.gz`。原导出为无登录、无云账户依赖的公开版本；HealthBench 练习记录仅保存在浏览器。公开前仍需审核第三方数据、论文、再分发许可和隐私。

将两份归档放在同一目录，在本地仓库运行 `python3 scripts/import-v88.py ~/Downloads`（Python 3.11+）。该脚本校验哈希、提取公开源码与资源、分块保存超过 95 MiB 的资源，且不自动提交。运行 `python3 scripts/import-v88.py --restore-large` 可重组大文件用于构建。确认许可、凭据和敏感信息后再提交并推送。

原版使用 Next.js standalone，论文库和 BRIDGE 页面需要处理查询参数；GitHub Pages 不能运行 Node 服务器。须完成静态导出改造并验证全部页面、资源、下载与交互后才启用 Pages。暂不修改正式 DNS，不修改原 Sites 项目。
