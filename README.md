# 回到 2008 · 记忆走廊

相遇黑客松项目。用于整合三间怀旧房间的前端和寻物 Agent。

## 本地联调

使用 Node.js 24。第一次获取代码并安装依赖：

```sh
git clone --branch feat/2008-seek-agent https://github.com/bubbbbblehu-cell/back-to-2008-seek-agent.git
cd back-to-2008-seek-agent/frontend
npm ci
npm run dev
```

打开终端显示的地址，通常是 http://localhost:5173 。Vite 同时提供 React 页面和 Agent API，前端改动会自动刷新。以后进入已有仓库运行 `git pull --ff-only`，依赖锁文件有变化时再运行 `npm ci`。

原开场的三个选项通往室外、客厅和房间。室外可以在大象滑梯旁留纸条，也可以用原有寻物功能。用普通和无痕窗口打开同一地址，一边留「湖边的小亭子」，另一边留「滑梯在湖边」，双方勾选参与。第二位确认小亭子后，两人分别点愿意并刷新进展，才显示一起做的小事。默认使用 mock，无需密钥。合上弹窗可继续逛场景，点「撤回并退出」可结束参与。重启 Vite 会清空参与状态。

## 单人试玩

在室外点「在滑梯旁留张纸条」，选择「湖边滑梯」体验追问、「家属院晾衣场」体验直接匹配，或「倒着滑」体验共同玩法。真实纸条暂时没有匹配时也能进入演示。演示用独立的虚构纸条，点「模拟双方愿意」可以预览下一步，结束演示后可以继续查看自己的真实纸条。

## 构建与测试

在 frontend 中运行 `npm run build`，再用 `npm run preview` 验证构建版。Vite 预览也提供 Agent API。部署时可用统一入口托管 dist，并将 /api 转发到一个 Agent 服务进程。

后端回归从仓库根目录运行 `npm --prefix agent-demo test`。浏览器验收需要本机的 Python Playwright 和 Chromium。启动预览后，从 frontend 运行 `python3 integration_browser.py`，可通过 CHROMIUM_PATH 指定浏览器。默认测试 http://127.0.0.1:4173 ，也可用 INTEGRATION_URL 指向开发服务。
