import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as css from 'css-tree';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function run(args) {
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
for (const directory of ['web', 'presentation']) {
  for (const file of fs.readdirSync(path.join(root, directory)).filter(f => f.endsWith('.js'))) run(['--check', directory + '/' + file]);
}
run(['tests/node_modules/eslint/bin/eslint.js', 'web', 'presentation']);
for (const file of ['styles.css','profile-identity.css','gift-creators.css','space-header-actions.css']) css.parse(fs.readFileSync(path.join(root, 'web',file), 'utf8'), { onParseError: error => { throw error; } });
css.parse(fs.readFileSync(path.join(root, 'presentation/styles.css'), 'utf8'), { onParseError: error => { throw error; } });
console.log('JavaScript syntax, unused bindings, undefined names and CSS syntax passed for the prototype and presentation.');
const suites = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs') && !['run.mjs', 'browser.mjs'].includes(f));
for (const suite of suites) run(['tests/' + suite]);
console.log(`${suites.length} module suites passed.`);
