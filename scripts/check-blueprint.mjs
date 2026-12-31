/** Checks render.yaml against Render's own rules, and against versions.env. */
import { readFileSync } from 'node:fs';
import Ajv from 'ajv/dist/2020.js';
import { parse } from 'yaml';

const file = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const blueprint = parse(file('render.yaml')), schema = await (await fetch('https://render.com/schema/render.yaml.json')).json();
const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false }), problems = [];
if (!ajv.validate(schema, blueprint)) problems.push(...ajv.errors.map(e => `${e.instancePath} ${e.message}`));
const [site, backend] = ['breakday', 'breakday-backend'].map(name => blueprint.services.find(s => s.name === name));
// The local integration stack uses the exact pinned commit; the live blueprint uses main.
const pin = /^FRONTEND_REF=([0-9a-f]{40})$/m.exec(file('versions.env'))?.[1];
if (!pin) problems.push('FRONTEND_REF must be an exact commit SHA');
for (const ref of new Set([site.branch, pin].filter(Boolean))) {
  const response = await fetch(`https://raw.githubusercontent.com/UseBreakday/breakday-frontend/${ref}/vercel.json`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) { problems.push(`Cannot read frontend policy at ${ref}: HTTP ${response.status}`); continue; }
  const theirs = (await response.json()).headers[0].headers;
  for (const { key, value } of theirs) {
    if (site.headers.find(h => h.name === key)?.value !== value) problems.push(`The website's ${key} header is different in breakday-frontend at ${ref}`);
  }
}
for (const { key, value } of backend.envVars) {
  if (/KEY|SECRET/.test(key) && value) problems.push(`${key} must never be written in the file`);
  if (['CONTRACT_ID', 'CONTRACT_START_LEDGER', 'VAULTS_CONTRACT_ID', 'AUTO_CONTRACT_ID', 'RPC_URL'].includes(key) && !file('versions.env').includes(`\n${key}=${value}\n`)) problems.push(`${key} is different in versions.env`);
}
console.log(problems.length ? problems.join('\n') : 'render.yaml is fine.');
process.exit(problems.length ? 1 : 0);
