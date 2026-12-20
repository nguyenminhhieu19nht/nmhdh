import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

// Root devDependency only. Replace Vite's compile-time env, not adapter logic.
async function adapter(name, env = {}) {
  const source = (await readFile(new URL(`../../src/${name}.ts`, import.meta.url), 'utf8'))
    .replace(/^const env = .*;$/m, `const env = ${JSON.stringify(env)};`);
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}#${Math.random()}`);
}

test('cloud without config stays local; analytics default performs no SDK/network work', async () => {
  const cloud = await adapter('cloud');
  assert.match(cloud.cloudStatus(), /Chưa cấu hình Firebase/);
  await cloud.sendEvent({ type: 'page_view', target: 'home', ownerDevice: false });
  await assert.rejects(cloud.signIn(), /Chưa cấu hình Firebase/);
  const user = await new Promise(resolve => cloud.subscribeAuth(resolve));
  assert.equal(user, null);
});

test('compiler validates config, input and pre-cancel without network', async () => {
  const compiler = await adapter('compiler');
  const signal = new AbortController().signal;
  await assert.rejects(compiler.runCode('python', 'print(1)', '', signal), /Chưa cấu hình sandbox/);
  await assert.rejects(compiler.runCode('python', 'x'.repeat(64001), '', signal), /64.000/);
  await assert.rejects(compiler.runCode('python', 'x', 'x'.repeat(16001), signal), /16.000/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(compiler.runCode('python', 'x', '', controller.signal), { name: 'AbortError' });
  const unsafe = await adapter('compiler', { VITE_COMPILER_ENDPOINT: 'http://remote.example/run' });
  await assert.rejects(unsafe.runCode('python', 'x', '', signal), /HTTPS/);
  const noAuthRemote = await adapter('compiler', { VITE_COMPILER_ENDPOINT: 'https://remote.example/run', VITE_COMPILER_AUTH_MODE: 'none' });
  await assert.rejects(noAuthRemote.runCode('python', 'x', '', signal), /loopback/);
});

test('compiler sends bounded REST contract and rejects bad or oversized responses', async () => {
  const compiler = await adapter('compiler', { VITE_COMPILER_ENDPOINT: 'http://127.0.0.1:9191/run', VITE_COMPILER_AUTH_MODE: 'none' });
  const original = globalThis.fetch;
  const signal = new AbortController().signal;
  try {
    globalThis.fetch = async (_url, init) => {
      assert.deepEqual(JSON.parse(init.body), { language: 'python', code: 'print(1)', stdin: '' });
      assert.equal(init.credentials, 'omit');
      assert.equal(init.redirect, 'error');
      assert.equal(init.referrerPolicy, 'no-referrer');
      return Response.json({ stdout: '1\n', stderr: '', status: 'success' });
    };
    assert.deepEqual(await compiler.runCode('python', 'print(1)', '', signal), { stdout: '1\n', stderr: '', status: 'success' });
    globalThis.fetch = async () => Response.json({ stdout: 'x'.repeat(128001), stderr: '', status: 'success' });
    await assert.rejects(compiler.runCode('python', 'x', '', signal), /128.000/);
    globalThis.fetch = async () => Response.json({ stdout: 1 });
    await assert.rejects(compiler.runCode('python', 'x', '', signal), /stdout, stderr/);
    globalThis.fetch = async () => new Response('oops', { status: 503 });
    await assert.rejects(compiler.runCode('python', 'x', '', signal), /HTTP 503/);
    globalThis.fetch = async () => new Response('<html>wrong endpoint</html>');
    await assert.rejects(compiler.runCode('python', 'x', '', signal), /JSON/);
  } finally { globalThis.fetch = original; }
});
