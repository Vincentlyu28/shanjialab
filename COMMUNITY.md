# 官网与医生共创服务

官网和医生工作台共用 `source/components/site-header.tsx`、语言配置和全站样式。维护者修改公共导航后，两项服务都应从同一份 `main` 提交重新构建。

## 发布与回退

- GitHub Pages 沿用现有工作流，恢复公开素材后执行 `npm run build:pages` 对应的静态导出。只发布 `source/out`。
- 现有 Render 服务使用官网仓库的 `main` 分支，根目录为 `source`。构建命令为 `npm ci --include=dev --ignore-scripts --no-audit --no-fund && npm run build:hosted`，启动命令为 `npm run start:hosted`，健康检查为 `/api/health`。使用 Node 24。保持现有服务地址及数据库，避免新建重复服务。
- `npm run build` 也兼容原有命令。在 Render 或设置了 `HOSPITAL_HOSTED=true` 时构建工作台，其他情况执行静态导出。工作台将公共页面组件和 `source/community` 合并到临时目录 `source/.community-build`，不要直接修改该目录。
- 保留现有数据库连接、应用加密密钥、站点来源和证书设置，仅通过服务环境注入。切换代码来源时不要重新生成密钥或向生产库导入测试数据。仅当现有服务已完成管理员初始化并具备数据库连接时使用开放模式。
- 记录原仓库、分支和最近可用部署。上线后确认开放模式下健康检查返回 `ok`，医生登录、投稿及审核页面可打开，医药链接能回到官网。若失败，恢复原服务配置并重新部署最近可用的提交。不要重建数据库。

## 本地验证

在 `source` 运行 `npm ci --include=dev --ignore-scripts`、`npm run build:hosted` 和 `npm run test:community`。请在未加载生产环境变量的终端中运行测试。测试使用临时 SQLite 和 PGlite，验证注册、审核、版本、服务待机与导航。数据库初始化脚本供隔离测试使用，发布构建不会执行该脚本。
