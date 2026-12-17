// Lists names that are used but never declared, and top-level names declared twice.
const acorn = require('acorn');
const eslintScope = require('eslint-scope');
const fs = require('fs');

const code = fs.readFileSync(process.argv[2], 'utf8');
const ast = acorn.parse(code, { ecmaVersion: 2020, ranges: true, locations: true });
const mgr = eslintScope.analyze(ast, { ecmaVersion: 2020 });
const known = new Set(('window document localStorage Math Date JSON Object Array String Number Boolean Uint8Array Uint32Array Int32Array Float32Array Float64Array ' +
  'setTimeout clearTimeout setInterval requestAnimationFrame navigator Audio atob btoa fetch Promise console parseInt parseFloat isNaN Infinity NaN undefined arguments eval').split(' '));
const bad = new Map();
for (const ref of mgr.globalScope.through) {
  const n = ref.identifier.name;
  if (!known.has(n)) bad.set(n, (bad.get(n) || []).concat(ref.identifier.loc.start.line));
}
for (const [n, lines] of bad) console.log('UNDECLARED', n, lines.slice(0, 5).join(','));

const fnScope = mgr.globalScope.childScopes[0];
let dups = 0;
for (const v of fnScope.variables) {
  const fnDefs = v.defs.filter(d => d.type === 'FunctionName').length;
  if (v.defs.length > 1 && fnDefs > 0) { console.log('DUPLICATE', v.name, v.defs.map(d => d.name.loc.start.line).join(',')); dups++; }
  if (v.defs.length > 1 && fnDefs === 0) { console.log('REDECLARED', v.name, v.defs.map(d => d.name.loc.start.line).join(',')); dups++; }
}
console.log('undeclared:', bad.size, 'duplicates:', dups);
if (bad.size || dups) process.exit(1);
