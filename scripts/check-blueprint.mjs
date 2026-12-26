/** Checks render.yaml against Render's own rules, and against versions.env. */
import { readFileSync } from 'node:fs';
import Ajv from 'ajv/dist/2020.js';
import { parse } from 'yaml';

const file = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const blueprint = parse(file('render.yaml')), schema = await (await fetch('https://render.com/schema/render.yaml.json')).json();
const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false }), problems = [];
if (!ajv.validate(schema, blueprint)) problems.push(...ajv.errors.map(e => `${e.instancePath} ${e.message}`));
for (const { key, value } of blueprint.services[0].envVars) {
  if (/KEY|SECRET/.test(key) && value) problems.push(`${key} must never be written in the file`);
  if (['CONTRACT_ID', 'CONTRACT_START_LEDGER', 'RPC_URL'].includes(key) && !file('versions.env').includes(`\n${key}=${value}\n`)) problems.push(`${key} is different in versions.env`);
}
console.log(problems.length ? problems.join('\n') : 'render.yaml is fine.');
process.exit(problems.length ? 1 : 0);
