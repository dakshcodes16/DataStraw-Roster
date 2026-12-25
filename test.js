// Scheduler and screen smoke tests: node test.js
const assert = require('assert'), fs = require('fs');
const els = {};
global.document = { getElementById: (i) => (els[i] ||= { value: i === 'month' ? '2027-01' : '', innerHTML: '' }) };
global.localStorage = { getItem: () => null, setItem() {} };
const src = ['scheduler.js', 'ui.js'].map((f) => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n');
eval(src + `
const bad = () => R.issues.filter((i) => i.lv === 'bad');
assert(db.emps.length >= 30);
const sizes = [...new Set(db.procs.map((p) => p.brand))].map(
  (b) => new Set(db.procs.filter((p) => p.brand === b).flatMap((p) => p.team)).size);
assert.strictEqual(sizes.filter((n) => n === 1).length / sizes.length, 0.8);
assert(bad().length > 0 && bad().every((i) => i.t.startsWith('Cocoa&Co CS')), 'only the example gap');
db.leaves = []; draw();
assert.strictEqual(bad().length, 0, 'clean without leave');
const plan = JSON.stringify(db.plan['2027-01'].E1);
db.emps.push({ id: 'N1', name: 'New', pod: 'P1', offs: 1, fixed: '', pref: '' }); draw();
assert.strictEqual(db.plan['2027-01'].N1.length, 1, 'new person gets a weekly off');
assert.strictEqual(JSON.stringify(db.plan['2027-01'].E1), plan, 'others unchanged');
db.procs[0].dates = '2027-01-20=99'; draw();
assert(bad().some((i) => i.x.d === '2027-01-20'), 'date-specific need');
assert(clash({ from: 22, to: 6 }, { from: 2, to: 8 }), 'overnight overlap');
for (tab of ['plan', 'view', 'setup']) for (sub of ['person', 'brand', 'day']) draw();
console.log('All tests passed');
`);
