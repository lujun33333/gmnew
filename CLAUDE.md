# GM1NEW Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-09-24

## Active Technologies
- TypeScript 5+ with Next.js 15 + Next.js, systeminformation, React 19, Tailwind CSS, shadcn/ui (002-cpu-what-why)
- TypeScript 5+ with Next.js 14 + Next.js, React, Tailwind CSS, shadcn/ui, next-themes, Zod, Prisma (003-inventory-what-why)
- MySQL database with Prisma ORM (003-inventory-what-why)

## Project Structure
```
backend/
frontend/
tests/
```

## Commands
npm test; npm run lint

## Code Style
TypeScript 5+ with Next.js 15: Follow standard conventions

## Recent Changes
- 003-inventory-what-why: Added TypeScript 5+ with Next.js 14 + Next.js, React, Tailwind CSS, shadcn/ui, next-themes, Zod, Prisma
- 002-cpu-what-why: Added TypeScript 5+ with Next.js 15 + Next.js, systeminformation, React 19, Tailwind CSS, shadcn/ui
- 2025-09-25: 修复Web界面服务器控制按钮功�?�?
## 服务器控制功能修复记�?
### 问题描述
Web界面的start/restart按钮显示成功但实际未启动游戏服务器，而桌面程序的控制按钮正常工作�?
### 根本原因
HTTP API版本（`http_server.rs`）与桌面版本（`main.rs`）的工作目录处理逻辑不一致：
- HTTP版本只在明确配置工作目录时才设置
- 桌面版本在工作目录为空时自动使用exe父目�?- 游戏服务器需要正确的工作目录来找到配置文�?
### 解决方案
修改 `game-server-monitor-gui/src-tauri/src/http_server.rs` �?`start_game_server` 函数�?- 始终设置工作目录
- 当工作目录为空时，使用exe的父目录
- 添加详细日志记录
- 改进错误处理

### 验证结果
- �?桌面程序控制功能正常
- �?Web界面控制功能已修�?- �?日志显示成功启动游戏服务器（PID: 27108�?- ⚠️ 连接配置需要统一（localhost vs 192.140.164.195�?
<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
