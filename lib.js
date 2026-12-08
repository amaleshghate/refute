/* Refute: the number-theory toolkit available to every predicate, and the search worker.
   Both are plain functions so the page can turn them into a Worker from a blob (works from
   file:// and inside a sandboxed artifact) and Node can test the very same code. */

function RefuteLib(G) {
  'use strict';
  const big = (x) => (typeof x === 'bigint' ? x : BigInt(x));
  const num = (x) => (typeof x === 'bigint' ? x : BigInt(Math.trunc(x)));
  const back = (x, like) => (typeof like === 'bigint' ? x : Number(x));

  // ---- primes ----
  let SIEVE = new Uint8Array(2), SIEVE_N = 1, PRIMES = [];
  function sieve(n) {
    n = Math.floor(n);
    if (n <= SIEVE_N) return SIEVE;
    n = Math.max(n, Math.min(2 * SIEVE_N, 2e7));
    const s = new Uint8Array(n + 1); s[0] = s[1] = 1;
    for (let i = 2; i * i <= n; i++) if (!s[i]) for (let j = i * i; j <= n; j += i) s[j] = 1;
    SIEVE = s; SIEVE_N = n; PRIMES = [];
    for (let i = 2; i <= n; i++) if (!s[i]) PRIMES.push(i);
    return s;
  }
  function powmod(b, e, m) {
    b = big(b) % big(m); e = big(e); m = big(m);
    if (b < 0n) b += m;
    let r = 1n;
    while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; }
    return r;
  }
  const MR_BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
  function isPrime(x) {
    if (typeof x === 'number') {
      if (!Number.isFinite(x) || x < 2 || x !== Math.floor(x)) return false;
      if (x <= SIEVE_N) return !SIEVE[x];
      if (x < 4e6) { sieve(4e6); return !SIEVE[x]; }
    }
    const n = big(x);
    if (n < 2n) return false;
    for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { if (n === p) return true; if (n % p === 0n) return false; }
    let d = n - 1n, s = 0;
    while ((d & 1n) === 0n) { d >>= 1n; s++; }
    // These 13 bases are deterministic below 3.3e24; above that the test is probabilistic (error < 4^-13).
    outer: for (const a of MR_BASES) {
      let y = powmod(a, d, n);
      if (y === 1n || y === n - 1n) continue;
      for (let r = 1; r < s; r++) { y = (y * y) % n; if (y === n - 1n) continue outer; }
      return false;
    }
    return true;
  }
  function primesUpTo(n) { sieve(n); let k = PRIMES.length; while (k && PRIMES[k - 1] > n) k--; return PRIMES.slice(0, k); }
  function primePi(n) { return primesUpTo(n).length; }
  function nthPrime(k) { let lim = Math.max(30, Math.ceil(k * (Math.log(k + 1) + Math.log(Math.log(k + 3)) + 2))); sieve(lim); return PRIMES[k - 1]; }
  function nextPrime(n) { if (typeof n === 'bigint') { let m = n + 1n; while (!isPrime(m)) m++; return m; } let m = Math.floor(n) + 1; while (!isPrime(m)) m++; return m; }
  function prevPrime(n) { let m = Math.floor(n) - 1; while (m >= 2 && !isPrime(m)) m--; return m >= 2 ? m : null; }

  // ---- arithmetic ----
  function gcd(a, b) {
    if (typeof a === 'bigint' || typeof b === 'bigint') { a = big(a); b = big(b); if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { [a, b] = [b, a % b]; } return a; }
    a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a;
  }
  function lcm(a, b) { return typeof a === 'bigint' || typeof b === 'bigint' ? big(a) / gcd(a, b) * big(b) : a / gcd(a, b) * b; }
  function isqrt(x) {
    if (typeof x === 'number' && x < 2 ** 52) { if (x < 0) return NaN; let r = Math.floor(Math.sqrt(x)); while (r * r > x) r--; while ((r + 1) * (r + 1) <= x) r++; return r; }
    const n = big(x); if (n < 0n) throw new Error('isqrt of a negative number');
    if (n < 2n) return back(n, x);
    let r = BigInt(Math.floor(Math.sqrt(Number(n))));
    while (r * r > n) r = (r + n / r) / 2n;
    while ((r + 1n) * (r + 1n) <= n) r++;
    while (r * r > n) r--;
    return back(r, x);
  }
  function isSquare(x) { if (x < 0) return false; const r = isqrt(x); return typeof x === 'bigint' ? r * r === x : r * r === x; }
  function icbrt(x) { const n = big(x); const neg = n < 0n; const a = neg ? -n : n; let r = BigInt(Math.round(Math.cbrt(Number(a)))); while (r * r * r > a) r--; while ((r + 1n) ** 3n <= a) r++; return back(neg ? -r : r, x); }
  function isCube(x) { const r = icbrt(x); return typeof x === 'bigint' ? r * r * r === x : r * r * r === x; }
  function isPower(x) { const n = big(x); if (n < 4n) return n === 1n; for (let k = 2n; (1n << k) <= n; k++) { let r = BigInt(Math.round(Number(n) ** (1 / Number(k)))); for (const c of [r - 1n, r, r + 1n]) if (c > 1n && c ** k === n) return true; } return false; }
  function factorial(n) { let r = 1n; for (let i = 2n; i <= big(n); i++) r *= i; return r; }
  function binom(n, k) { n = big(n); k = big(k); if (k < 0n || k > n) return 0n; if (k > n - k) k = n - k; let r = 1n; for (let i = 1n; i <= k; i++) r = r * (n - k + i) / i; return r; }
  function fib(n) { let a = 0n, b = 1n; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; }
  function triangular(n) { return n * (n + 1) / 2; }
  function isTriangular(x) { return x >= 0 && isSquare(8 * x + 1); }
  function popcount(n) { let c = 0, m = big(n); while (m > 0n) { c += Number(m & 1n); m >>= 1n; } return c; }
  function digits(n, base) { base = base || 10; const b = big(base); let m = big(n); if (m < 0n) m = -m; if (m === 0n) return [0]; const out = []; while (m > 0n) { out.push(Number(m % b)); m /= b; } return out.reverse(); }
  function digitSum(n, base) { return digits(n, base).reduce((a, d) => a + d, 0); }
  function reverseNum(n) { return back(BigInt(digits(n).reverse().join('')), n); }
  function isPalindrome(n, base) { const d = digits(n, base); return d.join(',') === d.slice().reverse().join(','); }
  function collatzSteps(n, limit) { limit = limit || 100000; let m = big(n), k = 0; while (m !== 1n) { m = m % 2n ? 3n * m + 1n : m / 2n; if (++k > limit) return -1; } return k; }

  // ---- factoring ----
  let RHO_BUDGET = Infinity;
  function rho(n) {
    if (n % 2n === 0n) return 2n;
    for (let c = 1n; c < 60n; c++) {
      let x = 2n, y = 2n, q = 1n, xs = x, ys = y;
      const f = (v) => (v * v + c) % n;
      // Pollard rho with batched gcds and a step-by-step replay when a batch overshoots;
      // gives up (returns n) once the step budget is spent.
      for (let k = 1; ; k++) {
        x = f(x); y = f(f(y)); q = (q * (x > y ? x - y : y - x)) % n;
        if (k % 64 === 0 || q === 0n) {
          let d = gcd(q, n);
          if (d === n) { x = xs; y = ys; do { x = f(x); y = f(f(y)); d = gcd(x > y ? x - y : y - x, n); } while (d === 1n); }
          if (d !== 1n) { if (d !== n) return d; break; }
          xs = x; ys = y;
        }
        if (--RHO_BUDGET < 0) return n;
      }
    }
    return n;
  }
  function factorBig(n, out) {
    if (n === 1n) return;
    if (isPrime(n)) { out.push(n); return; }
    if (n < 1000000000000n) {   // small enough for plain trial division
      let m = Number(n);
      for (let p = 3; p * p <= m; p += 2) while (m % p === 0) { out.push(BigInt(p)); m /= p; }
      if (m > 1) out.push(BigInt(m));
      return;
    }
    for (const p of [2n, 3n, 5n, 7n, 11n, 13n]) if (n % p === 0n) { out.push(p); factorBig(n / p, out); return; }
    const d = rho(n);
    if (d === n) { out.push(-n); return; }   // unfactored composite, marked by its sign
    factorBig(d, out); factorBig(n / d, out);
  }
  function factor(x) {
    let n = big(x); if (n < 0n) n = -n;
    const ps = [];
    if (n > 1n) {
      for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n, 43n, 47n]) while (n % p === 0n) { ps.push(p); n /= p; }
      if (n > 1n) factorBig(n, ps);
    }
    const abs = (v) => (v < 0n ? -v : v);
    ps.sort((a, b) => (abs(a) < abs(b) ? -1 : abs(a) > abs(b) ? 1 : 0));
    const res = [];
    for (const p of ps) { if (res.length && res[res.length - 1][0] === p) res[res.length - 1][1]++; else res.push([p, 1]); }
    return res.map(([p, e]) => [back(p, x), e]);
  }
  function factorStr(x) {
    RHO_BUDGET = 400000;
    let f;
    try { f = factor(x); } finally { RHO_BUDGET = Infinity; }
    if (!f.length) return String(x);
    if (f.length === 1 && f[0][1] === 1 && f[0][0] > 0) return String(x) + ' (prime)';
    return f.map(([p, e]) => {
      if (p < 0) { const s = String(-p); return '[a ' + s.length + '-digit composite]'; }
      return e > 1 ? p + '^' + e : String(p);
    }).join(' × ');
  }
  function divisors(n) { let ds = [1n]; for (const [p, e] of factor(n)) { const P = big(p), next = []; for (const d of ds) { let q = 1n; for (let i = 0; i <= e; i++) { next.push(d * q); q *= P; } } ds = next; } ds.sort((a, b) => (a < b ? -1 : 1)); return ds.map((d) => back(d, n)); }
  function tau(n) { return factor(n).reduce((a, [, e]) => a * (e + 1), 1); }
  function sigma(n, k) { k = k || 1; let s = 1n; for (const [p, e] of factor(n)) { const P = big(p) ** BigInt(k); let t = 0n, q = 1n; for (let i = 0; i <= e; i++) { t += q; q *= P; } s *= t; } return back(s, n); }
  function phi(n) { let r = big(n); for (const [p] of factor(n)) r = r / big(p) * (big(p) - 1n); return back(r, n); }
  function mobius(n) { const f = factor(n); return f.some(([, e]) => e > 1) ? 0 : f.length % 2 ? -1 : 1; }
  function omega(n) { return factor(n).length; }
  function bigOmega(n) { return factor(n).reduce((a, [, e]) => a + e, 0); }
  function isPerfect(n) { return n > 1 && sigma(n) === 2 * n; }
  function primorial(k) { let r = 1n; for (let i = 1; i <= k; i++) r *= BigInt(nthPrime(i)); return r; }

  const api = { sieve, powmod, isPrime, primesUpTo, primePi, nthPrime, nextPrime, prevPrime, gcd, lcm, isqrt, isSquare, icbrt, isCube, isPower,
    factorial, binom, fib, triangular, isTriangular, popcount, digits, digitSum, reverseNum, isPalindrome, collatzSteps,
    factor, factorStr, divisors, tau, sigma, phi, mobius, omega, bigOmega, isPerfect, primorial };
  for (const k in api) G[k] = api[k];
  G.HELPERS = Object.keys(api);
  return api;
}

/* The search loop. Enumerates the box in shells of growing size, so the first failure it meets
   is the smallest counterexample by largest coordinate (ties broken lexicographically). */
function RefuteWorker(self) {
  'use strict';
  let job = null;
  self.onmessage = (ev) => {
    const m = ev.data;
    if (m.type === 'test') return runTests(m);
    if (m.type === 'search') { job = m; return search(m); }
    if (m.type === 'cert') {
      try { const f = compile(m.vars, m.show); self.postMessage({ type: 'cert', id: m.id, cert: String(f(...m.args.map(Number))) }); }
      catch (e) { self.postMessage({ type: 'cert', id: m.id, cert: '', error: e.message }); }
    }
  };
  function compile(vars, body) {
    // eslint-disable-next-line no-new-func
    return new Function(...vars.map((v) => v.name), '"use strict";\n' + body);
  }
  function fmt(v) { return typeof v === 'bigint' ? v.toString() + 'n' : JSON.stringify(v); }
  function claimFn(vars, holdsBody, appliesBody) {
    const h = compile(vars, holdsBody);
    if (!appliesBody || !String(appliesBody).trim()) return h;
    const a = compile(vars, appliesBody);
    return (...args) => { const in_ = a(...args); if (typeof in_ !== 'boolean') return in_; return in_ ? h(...args) : true; };
  }
  function runTests(m) {
    let fn;
    try { fn = claimFn(m.vars, m.holds, m.applies); } catch (e) { return self.postMessage({ type: 'tested', id: m.id, error: 'The code does not compile: ' + e.message }); }
    const results = (m.tests || []).map((t) => {
      try {
        const got = fn(...t.args);
        if (typeof got !== 'boolean') return { args: t.args, expect: t.expect, got: fmt(got), ok: false, note: 'returned ' + typeof got + ', not a boolean' };
        return { args: t.args, expect: t.expect, got: got, ok: got === t.expect };
      } catch (e) { return { args: t.args, expect: t.expect, got: 'error', ok: false, note: e.message }; }
    });
    // Time a spread of cases from the domain so the caller can size the search.
    let ms = null, sampleErr = null;
    if (m.vars.every((v) => Number.isFinite(v.min) && Number.isFinite(v.max) && v.max >= v.min)) {
      const t0 = Date.now(); let n = 0;
      for (let i = 0; i < 200 && Date.now() - t0 < 1500; i++) {
        const args = m.vars.map((v) => Math.round(v.min + (v.max - v.min) * ((i * 0.618034 + 0.1 * (m.vars.indexOf(v) + 1)) % 1)));
        try { fn(...args); } catch (e) { if (!sampleErr) sampleErr = { args: args, msg: e.message }; }
        n++;
      }
      ms = (Date.now() - t0) / Math.max(1, n);
    }
    self.postMessage({ type: 'tested', id: m.id, results: results, msPerCase: ms, sampleError: sampleErr });
  }
  function search(m) {
    let holds, show, applies = null;
    try {
      holds = compile(m.vars, m.holds); show = m.show ? compile(m.vars, m.show) : null;
      if (m.applies && String(m.applies).trim()) applies = compile(m.vars, m.applies);
    } catch (e) { return self.postMessage({ type: 'done', id: m.id, error: 'The code does not compile: ' + e.message }); }
    const exists = m.quantifier === 'exists';
    const d = m.vars.length, lo = m.vars.map((v) => v.min), span = m.vars.map((v) => v.max - v.min);
    const K = Math.max(...span), total = span.reduce((a, s) => a * (s + 1), 1);
    const nb = span.slice(0, 2).map((s) => Math.min(d === 1 ? m.buckets : m.grid, s + 1));
    const cells = d === 1 ? nb[0] : nb[0] * nb[1];
    const hits = new Uint32Array(cells), seen = new Uint32Array(cells), scope = new Uint32Array(cells);
    const bx = (i, x) => Math.min(nb[i] - 1, Math.floor(x / (span[i] + 1) * nb[i]));
    const cell = d === 1 ? (o) => bx(0, o[0]) : (o) => bx(1, o[1]) * nb[0] + bx(0, o[0]);
    const found = [], t0 = Date.now();
    let checked = 0, inScope = 0, hitCount = 0, errCount = 0, lastPost = t0 - 1000, stopped = null, firstError = null;
    const o = new Array(d).fill(0);
    function visit() {
      const args = o.map((x, i) => lo[i] + x);
      let ok, err = null;
      checked++;
      const c = cell(o); seen[c]++;
      if (applies) {
        let a;
        try { a = applies(...args); } catch (e) { a = 'error: ' + (e.message || e); }
        if (a === false) return;
        if (a !== true) { errCount++; if (!firstError) firstError = { args: args.map(String), msg: 'hypothesis check gave ' + String(a) }; return; }
      }
      inScope++; scope[c]++;
      try { ok = holds(...args); } catch (e) { err = e.message || String(e); }
      if (err !== null || typeof ok !== 'boolean') {
        errCount++;
        if (!firstError) firstError = { args: args.map(String), msg: err !== null ? err : 'returned ' + (typeof ok) + ' instead of true or false' };
        return;
      }
      if (ok === exists) {
        hits[c]++; hitCount++;
        if (found.length < m.maxFound) {
          let cert = '';
          if (show && found.length < 3) { try { cert = String(show(...args)); } catch (e) { cert = ''; } }
          found.push({ args: args.map(String), cert: cert });
        }
      }
    }
    // Every tuple whose largest offset is exactly k, in lexicographic order.
    function shell(k, i, hasK) {
      if (i === d - 1) {
        if (!hasK) { if (k <= span[i]) { o[i] = k; visit(); } return; }
        const top = Math.min(k, span[i]);
        for (let x = 0; x <= top; x++) { o[i] = x; visit(); }
        return;
      }
      const top = Math.min(k, span[i]);
      for (let x = 0; x <= top; x++) { o[i] = x; shell(k, i + 1, hasK || x === k); }
    }
    const post = (type, extra) => self.postMessage(Object.assign({ type: type, id: m.id, checked: checked, total: total, inScope: inScope, hasScope: !!applies, hitCount: hitCount, errCount: errCount,
      hits: hits, seen: seen, scope: scope, nb: nb, ms: Date.now() - t0, firstError: firstError, firstHit: found[0] || null }, extra || {}));
    for (let k = 0; k <= K; k++) {
      if (d === 1) { o[0] = k; visit(); } else shell(k, 0, false);
      if (m.stopAtFirst && hitCount) stopped = 'found';
      else if (checked >= m.maxCases) stopped = 'cases';
      const now = Date.now();
      if (!stopped && now - t0 > m.maxMs) stopped = 'time';
      if (now - lastPost > 80 || stopped || k === K) { lastPost = now; post('progress', { k: k, K: K }); }
      if (stopped) break;
    }
    post('done', { found: found, stopped: stopped, complete: !stopped && checked === total });
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { RefuteLib, RefuteWorker };
