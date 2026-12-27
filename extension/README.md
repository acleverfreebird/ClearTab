# 初晴起始页 · ClearTab 浏览器扩展

将浏览器默认的新建标签页替换为 [https://cleartab.freebird2913.tech/](https://cleartab.freebird2913.tech/)，开箱即用，支持一键暂停与自定义目标网址。

## 安装方式

### Chrome / Edge / Brave（Chromium 内核）
1. 在 GitHub 仓库的 **Actions**（或 **Releases**）中下载 `cleartab-extension-chrome-v*.zip` 并解压（也可直接使用仓库根目录下的 `extension/` 文件夹）。
2. 打开浏览器扩展管理页：Chrome 访问 `chrome://extensions/`，Edge 访问 `edge://extensions/`。
3. 开启右上角 **开发者模式（Developer mode）**。
4. 点击 **加载已解压的扩展程序（Load unpacked）**，选择解压后的文件夹即可。

### Firefox
Firefox 正式版强制要求 `.xpi` 经 Mozilla 官方签名，否则会提示「此附加组件无法安装，因为它未通过验证」：

- **方式一（推荐，永久直接安装）**：开启 GitHub Actions 自动签名
  1. 登录 [Mozilla AMO API Key 页面](https://addons.mozilla.org/developers/addon/api/key/)，免费生成 `JWT issuer` 与 `JWT secret`。
  2. 在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中新增两个 Secret：`AMO_JWT_ISSUER` 和 `AMO_JWT_SECRET`。
  3. 重新触发 **Build Browser Extension** 工作流后，会自动生成 `cleartab-extension-firefox-v*-signed.xpi`，可直接拖入任意 Firefox 正式版永久安装。
- **方式二（无需签名，临时体验）**：地址栏打开 `about:debugging#/runtime/this-firefox`，点击「临时载入附加组件」并选择 `.xpi` 文件。
- **方式三（Firefox 开发者版 / Nightly / Waterfox / Floorp）**：地址栏打开 `about:config`，将 `xpinstall.signatures.required` 设为 `false` 后即可直接安装未签名 `.xpi`。

## 本地打包命令

```bash
npm run build:extension
```

构建产物位于 `dist-extension/` 目录下。
