# 初晴起始页 · ClearTab 浏览器扩展

将完整的 **初晴起始页（ClearTab）本地 HTML、脚本与内置高清壁纸** 直接打包进浏览器扩展：

- **本地极速模式（默认）**：新建标签页时直接渲染扩展内置的本地页面，**0ms 网络延迟、断网可用、无跳转闪烁**，同时保持浏览器地址栏洁净。
- **在线网页模式（可选）**：点击工具栏扩展图标，可随时切换为跳转在线部署地址（默认 `https://cleartab.freebird2913.tech/`）或一键暂停。

## 安装方式

### Chrome / Edge / Brave（Chromium 内核）
1. 在 GitHub 仓库的 **Releases**（或 **Actions**）中下载 `cleartab-extension-chrome-v*.zip` 并解压（或本地运行 `npm run build:extension` 后使用 `dist-extension/chrome/`）。
2. 打开浏览器扩展管理页：Chrome 访问 `chrome://extensions/`，Edge 访问 `edge://extensions/`。
3. 开启右上角 **开发者模式（Developer mode）**。
4. 点击 **加载已解压的扩展程序（Load unpacked）**，选择解压后的文件夹即可。

### Firefox
- **正式版永久安装**：在 GitHub Releases 下载经 Mozilla 自动签名的 `cleartab-extension-firefox-v*-signed.xpi`，直接拖入 Firefox 窗口即可安装（需在仓库 Secrets 配置 `AMO_JWT_ISSUER` 与 `AMO_JWT_SECRET` 并在 Actions 中填版本号触发发版）。
- **临时体验**：打开 `about:debugging#/runtime/this-firefox` → 点击「临时载入附加组件」选中 `.xpi` 文件即可。

## 本地构建命令

```bash
npm install
npm run build:extension
```

构建完成后，完整可直接加载的扩展目录位于 `dist-extension/chrome/` 与 `dist-extension/firefox/`，打包产物 `.zip` / `.xpi` 位于 `dist-extension/`。
