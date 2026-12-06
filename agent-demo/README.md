# 回到 2008 · 大象滑梯寻物室

Node.js 24，无第三方依赖。在此目录执行 `node server.mjs`，默认 mock 监听 127.0.0.1:8787。前端开发服务器将 /api/seek 代理至该地址，浏览器按同源路径请求。验收执行 `node --test`。

## 立即联调

```sh
curl -s http://127.0.0.1:8787/api/seek -H 'Content-Type: application/json' -d '{"memory":"小时候玩过灰色水泥大象滑梯","answers":[]}'
```

返回 `{"action":"ask","question":"还记得它是什么颜色的吗？"}`。保留原 memory，以返回的 question 和用户回答「有湖的公园」组成 answers 数组中的第一项，再 POST 同一路径。mock 返回 `{"action":"found","clueIds":["DEMO-01"],"message":"演示候选：湖边公园的灰色水泥大象滑梯。仅对应虚构资料。"}`。

## 接口约定

请求字段 memory 为非空字符串，answers 为完整历史数组，每项含字符串 question、answer。单字段最长 2000 个 UTF-16 码元，请求体最大 64 KiB。答不出可传空字符串，仍计一轮。最多两轮。服务无会话存储，轮数按客户端提交的历史计算。

200 时按 action 渲染。ask 显示 question；found 展示 message，按 clueIds 查 clues.json；not_found 展示 message 并结束。本地 6 条资料全部虚构，同行意向仅为故事卡。400 为输入或 JSON 有误，413 为请求过大，502 为模型失败或无效输出，504 为超时。错误体均使用 not_found 和 message，前端可按状态码提示重试。服务不记录请求正文。

## 模型模式

响应头 X-Seek-Mode 为 mock 或 live。mock 使用确定性决策及本地关键词检索。live 使用 OpenAI Chat Completions，通过 JSON action 请求执行本地 search_clues，再根据命中项作决定。服务器只接受本次检索中有区分细节支持的唯一候选，最多一次检索，两次追问。关键词仅覆盖演示词汇。live 会把本次输入发送给配置的模型服务。

仅在服务端配置 SEEK_MODE=live、OPENAI_API_KEY 和账号可用的支持 JSON 输出的 OPENAI_MODEL。可按 .env.example 创建本机 .env，再执行 `node --env-file=.env server.mjs`。密钥缺失时 live 返回 502。仓库验收使用 mock 和故障注入。

## 三间房入口

独立试玩运行 `node demo.mjs`，打开 http://127.0.0.1:8790/。启动后立即打开对话弹窗，第一句下面是三个选项，点击即进入房间；没有大厅中转，也不调用入口问答。电视是老影视资料房，不提供节目视频。只有点公园里的「帮我找那座」才打开寻物弹窗，提交后请求 /api/seek。带上可选 roomId=elephant-slide 后，即使只说「有湖的公园」，也可以直接匹配本房演示线索。

运行方式同上。GET /api/rooms 返回 rooms 数组，每项含 id、name、provisional。房间由 rooms.json 配置；keepsakes 的展示名「童年旧物」暂定。用户随时可点选，GET /api/rooms/{id} 返回房间信息及 items（id、description、demo、fictional）。elephant-slide 可继续调用 /api/seek；screen 和 keepsakes 提供虚构资料浏览。未知 ID 返回 404。

```sh
curl -s http://127.0.0.1:8787/api/guide -H 'Content-Type: application/json' -d '{"memory":"记得放学后的那一刻","answers":[],"roomId":null}'
```

POST /api/guide 使用本次入口描述 memory、最多一项入口问答 answers，以及可选的当前房间 roomId。第一轮无法区分时返回 {action:"ask",question}。保留 memory，回传该问题及用户的回答；回答「动画片的片尾曲」会返回 {action:"recommend",roomId:"screen",reason:"你提到了“片尾曲”，可以去「老影视剧」看看。"}。同一首轮改答「下课玩的滑梯」或「双层文具盒」，分别推荐 elephant-slide 和 keepsakes。明确描述可以首轮获得推荐。前端展示理由和可点击的房间按钮，由用户决定是否进入。回答仍含糊时返回 {action:"choose",rooms,message}。超过一轮入口历史或无效 roomId 返回 400。进入滑梯房时，/api/seek 的 answers 从空数组重新计数。

大厅自动选模式，响应头 X-Guide-Mode 表示实际路径。无 OPENAI_API_KEY 时使用本地关键词 mock，上面的固定示例可用于联调。有密钥时将三房目录、本次 memory、问答和当前 roomId 发给 OpenAI，由 OPENAI_MODEL 指定支持 JSON 输出的模型。SEEK_MODE 只控制滑梯寻物。服务不保存跨会话记忆。

模型内部 browse 映射到原有前端动作 choose。服务器拦截目录外推荐和第二次追问，均返回手选目录。缺少模型名、上游失败或输出格式错误返回 502，超时返回 504；这些错误不会触发关键词推荐。自动测试使用替身模型响应，未进行真实模型验收。

## 在滑梯旁遇到另一个人

从 agent-demo 运行 `npm run dev`，两个独立浏览器窗口（普通窗口和无痕窗口）打开 http://127.0.0.1:8790 。分别点「出门找小朋友玩」。第一位留「滑梯在湖边，旁边有小亭子」，勾选自愿参与；第二位留「我只记得湖边」，也勾选。向导问起小亭子时，选「记得有」可得到建议。双方分别点「刷新进展」查看，再各自点「我愿意连接」。只有双方都同意才显示可一起做的小事。未配置模型时使用确定性 mock，无需密钥。没有内置真人或预先同意的候选。

同一进程的 POST /api/meet 接收 JSON。join 传 memory 和 optIn:true，201 返回本浏览器的 token。后续请求以 Authorization: Bearer <token> 标识自己。action 可为 status、search、answer（answer 为 yes/no/unsure）、agree（附当前 proposal）或 leave。state 为 unmatched、ask、suggest、waiting_consent、connected 或 left。使用同一服务实例；每个参与者自行刷新。请在同源或 HTTPS 下使用，并将 token 留在访客自己的会话中。

只保留结构化场景细节和配对状态；原文不落盘。撤回会解除双方关联，重启清空全部会话。关闭窗口本身不会撤回，离开前可点「撤回并退出」。未参与时输入停留在页面。配置 OPENAI_API_KEY 和 OPENAI_MODEL 后，复用模型层审核所述细节；服务器负责配对和记录同意。遇到不支持的描述会暂不匹配；体验共鸣不代表去过同一地点。X-Meet-Mode 显示实际判断模式。当前没有消息、照片上传或联系方式交换功能。
