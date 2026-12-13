import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Relay } from './relay.mjs';

const dir = mkdtempSync(join(tmpdir(), 'taskrelay-demo-'));
const database = join(dir, 'relay.db');
const artifact = join(dir, 'report.md');
const task = 'demo-task';
let relay = new Relay(database);
function show(message) {
  console.log(relay.get(task).state.padEnd(11), message);
}
try {
  writeFileSync(artifact, '# 示例报告\n本文件由离线演示生成。\n');
  relay.submit(task, artifact);
  show('Worker 已提交文件与哈希');
  relay.accept(task);
  show('主 Agent 已独立验收');
  relay.reserveDelivery(task, 'demo-attempt');
  show('回执未知，保留原投递记录');
  relay.close();
  relay = new Relay(database);
  try {
    relay.reserveDelivery(task, 'duplicate-attempt');
    throw Error('重复投递未被拦截');
  } catch (error) {
    if (!error.message.startsWith('无法启动新投递')) throw error;
    show('重启后拦截重复发送');
  }
  relay.confirm(task, 'demo-attempt', 'simulated-message-01');
  show('已核对模拟消息回执');
} finally {
  relay.close();
  rmSync(dir, { recursive: true, force: true });
}
