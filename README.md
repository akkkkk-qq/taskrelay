# TaskRelay

**Windows 上的多 Agent 任务交付工作台**

TaskRelay 将一条 Telegram 请求推进为可核验的交付。主 Agent 接收需求并派发任务，后台 Worker 执行并留下产物证据，主 Agent 在独立回合验收，投递器拿到消息回执后才确认送达。

本仓库是求职展示，包含架构说明和可直接运行的离线示例。示例使用合成数据和模拟回执，无需模型账号、Telegram Bot 或私有配置。

## 一分钟体验

需要 Node.js 24。以下命令可在 Windows PowerShell 或其他终端运行。

```powershell
npm run demo
npm test
```

示例先记录 Worker 提交，再保存主 Agent 验收。第一次投递回执未知，任务仍是已验收，程序重启后也拒绝直接重送。最后核对到有效回执，任务进入已送达。

```text
executed   Worker 已提交文件与哈希
accepted   主 Agent 已独立验收
accepted   回执未知，保留原投递记录
accepted   重启后拦截重复发送
delivered  已核对模拟消息回执
```

## 架构与关键决策

```mermaid
flowchart LR
  T[Telegram 需求] --> A[主 Agent 登记验收标准]
  A --> B[后台 Worker]
  B -->|产物与执行收据| R[Relay 接回结果]
  R --> C[主 Agent 独立验收]
  C --> D[发送验收通过的产物]
  D -->|有效消息回执| E[确认送达]
  D -->|回执未知| F[保留已验收并核对原操作]
```

| 工程问题 | 项目做法 |
| --- | --- |
| 进程退出后，能否算任务完成 | 按目标和本轮运行核对执行收据与产物，随后进入独立验收 |
| Telegram 发送请求超时 | 记录投递结果未知，保持已验收，避免无证据重发 |
| Windows 上如何维持可恢复的执行环境 | 用 PowerShell 启动与检查 Pi，按进程身份和本地状态处理停止、接续与重启 |

实际项目使用 TypeScript、Node.js、SQLite、PowerShell、Pi、Herdr 和 Telegram。公开示例聚焦 SQLite 状态、文件 SHA-256 校验和模拟投递回执。

## 贡献与验证

- 将个人 AI 工作台适配到 Windows，处理启动、路径、运行时与进程管理。
- 扩展任务派发、执行回流、主 Agent 验收和投递对账，补充取消、重启、迟到结果及未知回执的回归覆盖。
- 私有工作台集成版本曾在 GitHub Windows CI 完成 **1,178 项测试通过、7 项跳过、0 项失败**，另有记忆专项检查。公开仓库的测试覆盖下面的独立演示，结果可直接复现。

## 项目来源

TaskRelay 是 `work-pi` 的展示名称。工作台的移植参考是 [joyehuang/pi-agent-config](https://github.com/joyehuang/pi-agent-config)，该仓库公开了部分配置与扩展。Windows 适配和本地交付能力在工作台中维护。此处的演示是独立实现，使用合成数据，保留对参考方案的署名。
