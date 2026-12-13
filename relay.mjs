import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');

export class Relay {
  constructor(database) {
    this.db = new DatabaseSync(database);
    this.db.exec(`CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY, artifact TEXT NOT NULL, digest TEXT NOT NULL,
      state TEXT NOT NULL, attempt TEXT UNIQUE, receipt TEXT UNIQUE
    )`);
  }

  submit(id, artifact) {
    this.db.prepare("INSERT INTO tasks VALUES (?, ?, ?, 'executed', NULL, NULL)")
      .run(id, artifact, digest(artifact));
  }

  accept(id) {
    const row = this.get(id);
    if (row?.state !== 'executed' || digest(row.artifact) !== row.digest) {
      throw Error('执行证据缺失或产物已变化');
    }
    this.db.prepare("UPDATE tasks SET state = 'accepted' WHERE id = ?").run(id);
  }

  reserveDelivery(id, attempt) {
    if (!attempt?.trim()) throw Error('缺少投递操作编号');
    const row = this.get(id);
    if (row?.state !== 'accepted' || row.attempt || digest(row.artifact) !== row.digest) {
      throw Error('无法启动新投递。请核对验收状态、原投递或产物');
    }
    // 先登记操作再调用渠道。没有回执时保留该操作，重启也不能直接重送。
    const result = this.db.prepare(
      "UPDATE tasks SET attempt = ? WHERE id = ? AND state = 'accepted' AND attempt IS NULL",
    ).run(attempt, id);
    if (result.changes !== 1) throw Error('已有投递操作');
  }

  confirm(id, attempt, simulatedReceipt) {
    if (!simulatedReceipt?.trim()) throw Error('缺少消息回执');
    const result = this.db.prepare(
      "UPDATE tasks SET state = 'delivered', receipt = ? WHERE id = ? AND state = 'accepted' AND attempt = ?",
    ).run(simulatedReceipt, id, attempt);
    if (result.changes !== 1) throw Error('没有匹配的待核对投递');
  }

  get(id) {
    return this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  }

  close() {
    this.db.close();
  }
}
