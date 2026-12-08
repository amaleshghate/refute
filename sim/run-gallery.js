// Runs every gallery statement through the exact worker code the page uses, in Node.
const { RefuteLib, RefuteWorker } = require('../lib.js');
const G = require('../gallery.js');
RefuteLib(global);
function call(msg) {
  return new Promise((resolve) => {
    const self = { postMessage: (m) => { if (m.type === 'done' || m.type === 'tested') resolve(m); } };
    RefuteWorker(self);
    self.onmessage({ data: msg });
  });
}
(async () => {
  const rows = [];
  for (const it of G) {
    const q = it.quantifier || 'forall';
    const t = await call({ type: 'test', id: 1, vars: it.vars, holds: it.holds, applies: it.applies, tests: it.tests });
    const r = await call({ type: 'search', id: 1, quantifier: q, vars: it.vars, holds: it.holds, applies: it.applies, show: it.show, buckets: 240, grid: 100, maxFound: 24, maxCases: 5e6, maxMs: 60000, stopAtFirst: false });
    const bad = (t.results || []).filter((x) => !x.ok).length;
    const verdict = r.error ? 'ERROR ' + r.error : r.hitCount ? (q === 'forall' ? 'refuted' : 'witness') + ' at (' + r.found[0].args.join(', ') + ')' : (q === 'forall' ? 'holds' : 'no witness');
    rows.push([it.id, q, bad ? 'FAIL' : 'pass', verdict, r.hitCount, r.checked + '/' + r.total + (r.hasScope ? ' (in scope ' + r.inScope + ')' : ''), (r.ms / 1000).toFixed(2) + ' s', (t.msPerCase || 0).toFixed(4), r.errCount, r.found[0] ? r.found[0].cert.slice(0, 70) : '']);
  }
  console.log(['id', 'quantifier', 'self-checks', 'verdict', 'hits', 'checked', 'time', 'ms/case probe', 'errors', 'certificate'].join(' | '));
  for (const r of rows) console.log(r.join(' | '));
})();
