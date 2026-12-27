# 初晴起始页 · ClearTab 浏览器扩展

将浏览器默认的新建标签页替换为 [https://cleartab.freebird2913.tech/](https://cleartab.freebird2913.tech/)，开箱即用，支持一键暂停与自定义目标网址。

## 安装方式

### Chrome / Edge / Brave（Chromium 内核）
1. 在 GitHub 仓库的 **Actions**（或 **Releases**）中下载 `cleartab-extension-chrome-v*.zip` 并解压（也可直接使用仓库根目录下的 `extension/` 文件夹）。
2. 打开浏览器扩展管理页：Chrome 访问 `chrome://extensions/`，Edge 访问 `edge://extensions/`。
3. 开启右上角 **开发者模式（Developer mode）**。
4. 点击 **加载已解压的扩展程序（Load unpacked）**，选择解压后的文件夹即可。

### Firefox
1. 下载 `cleartab-extension-firefox-v*.xpi`。
2. 在 Firefox 地址栏输入 `about:debugging#/runtime/this-firefox`，点击「临时载入附加组件」选择 `.xpi` 文件即可体验（长期安装可提交至 Mozilla AMO 自签名）。

## 本地打包命令

```bash
npm run build:extension
```

构建产物位于 `dist-extension/` 目录下。
