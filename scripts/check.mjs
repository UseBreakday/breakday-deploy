/** Checks a running Breakday from the outside: npm run check -- https://your-site.example */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { rpc } from '@stellar/stellar-sdk';

const versions = Object.fromEntries(readFileSync(new URL('../versions.env', import.meta.url), 'utf8').split('\n').filter(l => /^\w+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const TESTNET = 'Test SDF Network ; September 2015', ANYONE = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
let site;
try { site = new URL(process.argv[2]).origin; } catch { console.error('Say which site to check: npm run check -- https://your-site.example'); process.exit(2); }
const local = new URL(site).hostname === 'localhost';
const get = (path, options = {}) => fetch(site + path, { signal: AbortSignal.timeout(90_000), redirect: 'manual', ...options });
const must = (ok, why) => { if (!ok) throw new Error(why); };

let failed = 0;
async function check(name, job, tries = 1) {
  for (let i = 1; ; i++) {
    try { await job(); console.log(`ok    ${name}`); return; } catch (error) {
      if (i < tries) { await new Promise(r => setTimeout(r, 10_000)); continue; }
      failed++;
      console.log(`FAIL  ${name}: ${error.message}`);
      return;
    }
  }
}

await check('the website opens, with its security headers', async () => {
  const r = await get('/'), policy = r.headers.get('content-security-policy') ?? '';
  must(r.status === 200, `it answered ${r.status}`);
  must(policy.includes("default-src 'none'") && policy.includes("frame-ancestors 'none'"), 'the content security policy is missing');
  must(local || r.headers.get('strict-transport-security'), 'strict transport security is missing');
});
await check('the website uses the contracts we recorded', async () => {
  const page = await (await get('/')).text(), script = /src="(\/assets\/[^"]+\.js)"/.exec(page)?.[1];
  must(script, 'its script was not found');
  // The build splits the app into several files, so read every script the first one leads to.
  const seen = new Set(), next = [script];
  let code = '';
  while (next.length) {
    const path = next.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    const r = await get(path);
    must(r.status === 200, `${path} is missing`);
    const text = await r.text();
    code += text;
    for (const [, file] of text.matchAll(/["'`](?:\.\/|\/?assets\/)([\w.-]+\.js)["'`]/g)) next.push(`/assets/${file}`);
  }
  must(code.includes(versions.CONTRACT_ID) && code.includes(versions.VAULTS_CONTRACT_ID), 'it points at another contract');
});
for (const [name, key] of [['the first contract', ''], ['the second contract', 'VAULTS_']]) await check(`${name} on Testnet is the code we tested`, async () => {
  const wasm = await new rpc.Server(versions.RPC_URL).getContractWasmByContractId(versions[`${key}CONTRACT_ID`]);
  must(createHash('sha256').update(wasm).digest('hex') === versions[`${key}CONTRACT_WASM_SHA256`], 'its fingerprint is different');
}, 3);
await check('the website can be installed, and opens offline', async () => {
  const app = await (await get('/manifest.webmanifest')).json(), worker = await get('/sw.js'), code = await worker.text();
  must(app.display === 'standalone' && app.icons.length >= 3, 'its description is wrong');
  must(/javascript/.test(worker.headers.get('content-type') ?? '') && !code.includes('__FILES__'), 'its offline worker is wrong');
  // One missing file is enough to stop the whole thing from working offline.
  for (const file of JSON.parse(/FILES = (\[.*?\]);/.exec(code)[1])) must((await get(file)).status === 200, `${file} is missing`);
});
// A sleeping host needs a minute to wake up, and then a moment to catch up.
await check('the backend is up to date with Testnet', async () => {
  const r = await get('/api/readyz'), body = await r.json().catch(() => null);
  must(body, `it answered ${r.status}, and not as our backend does`);
  must(body.ok, `it is behind: ${JSON.stringify(body)}`);
}, 18);
await check('signing in starts, on Testnet', async () => {
  const r = await get(`/api/v1/auth/challenge?address=${ANYONE}`), body = await r.json();
  must(r.status === 200 && body.transaction && body.networkPassphrase === TESTNET, `it answered ${r.status}`);
});
await check('notifications are ready', async () => {
  must(/^[\w-]{87}$/.test((await (await get('/api/v1/features')).json()).push ?? ''), 'they are off');
});
await check('private pages need a sign-in', async () => {
  for (const path of ['/api/v1/me', '/api/v1/vaults', '/api/v1/vaults/0/messages', '/api/v1/added', '/api/v1/cards']) must((await get(path)).status === 401, `${path} answered without one`);
});
await check('other websites are refused', async () => {
  const r = await get('/api/v1/auth/signout', { method: 'POST', headers: { origin: 'https://evil.example' } });
  must(r.status === 403, `it answered ${r.status}`);
  must(!(await get('/api/v1/me', { headers: { origin: 'https://evil.example' } })).headers.get('access-control-allow-origin'), 'another site may read answers');
});
console.log(failed ? `\n${failed} of the checks failed.` : '\nEverything is fine.');
process.exit(failed ? 1 : 0);
