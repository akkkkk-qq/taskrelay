import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { Relay } from './relay.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'taskrelay-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'report.md');
  writeFileSync(file, '# Sample report\n');
  return { file, database: join(dir, 'relay.db') };
}

test('拒绝未经独立验收的投递与已更改的产物', t => {
  const { file, database } = fixture(t);
  const relay = new Relay(database);
  try {
    relay.submit('task', file);
    assert.throws(() => relay.reserveDelivery('task', 'attempt'), /无法启动/);
    writeFileSync(file, 'changed');
    assert.throws(() => relay.accept('task'), /已变化/);
    assert.equal(relay.get('task').state, 'executed');
  } finally {
    relay.close();
  }
});

test('回执未知时重启后依旧拦截重复投递，只有匹配回执才推进', t => {
  const { file, database } = fixture(t);
  let relay = new Relay(database);
  try {
    relay.submit('task', file);
    relay.accept('task');
    relay.reserveDelivery('task', 'attempt');
    relay.close();
    relay = new Relay(database);
    assert.equal(relay.get('task').state, 'accepted');
    assert.throws(() => relay.reserveDelivery('task', 'duplicate'), /无法启动/);
    assert.throws(() => relay.confirm('task', 'wrong', 'simulated-1'), /没有匹配/);
    assert.throws(() => relay.confirm('task', 'attempt', ''), /缺少消息回执/);
    relay.confirm('task', 'attempt', 'simulated-1');
    assert.equal(relay.get('task').state, 'delivered');
  } finally {
    relay.close();
  }
});
