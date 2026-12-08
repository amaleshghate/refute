// Checks the toolkit against brute force, so a counterexample's certificate can be trusted.
const { RefuteLib, RefuteWorker } = require('../lib.js');
const L = RefuteLib(global);
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('FAIL', msg); } };
// isPrime against trial division (Number path) and the BigInt path
const brute = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
for (let n = 0; n <= 200000; n++) ok(isPrime(n) === brute(n), 'isPrime ' + n);
for (let n = 4000000; n <= 4020000; n++) ok(isPrime(n) === brute(n), 'isPrime ' + n);
for (let n = 1e12; n <= 1e12 + 2000; n++) ok(isPrime(BigInt(n)) === brute(n), 'isPrime big ' + n);
// known primes and Carmichael / strong pseudoprimes
for (const p of [2n ** 61n - 1n, 2n ** 89n - 1n, 2n ** 127n - 1n, 1000000007n, 998244353n]) ok(isPrime(p), 'prime ' + p);
for (const c of [561n, 41041n, 3215031751n, 3825123056546413051n, 318665857834031151167461n, 2n ** 67n - 1n, 4294967297n]) ok(!isPrime(c), 'composite ' + c);
// factor multiplies back and every factor is prime
const mult = (f) => f.reduce((a, [p, e]) => a * BigInt(p) ** BigInt(e), 1n);
for (let n = 2; n <= 50000; n++) { const f = factor(n); ok(mult(f) === BigInt(n) && f.every(([p]) => isPrime(p)), 'factor ' + n); }
for (const n of [600851475143n, 2n ** 64n + 1n, 10n ** 18n + 9n, 2n ** 67n - 1n, 999999000001n * 1000003n, 123456789012345678n]) { const f = factor(n); ok(mult(f) === n && f.every(([p]) => isPrime(p)), 'factor ' + n); }
// arithmetic functions against definitions
for (let n = 1; n <= 3000; n++) {
  const ds = []; for (let d = 1; d <= n; d++) if (n % d === 0) ds.push(d);
  ok(tau(n) === ds.length, 'tau ' + n); ok(sigma(n) === ds.reduce((a, b) => a + b, 0), 'sigma ' + n);
  ok(divisors(n).join() === ds.join(), 'divisors ' + n);
  let ph = 0; for (let k = 1; k <= n; k++) if (gcd(k, n) === 1) ph++; ok(phi(n) === ph, 'phi ' + n);
  ok(isSquare(n) === Number.isInteger(Math.sqrt(n)), 'isSquare ' + n);
}
ok(primePi(1000) === 168 && primePi(1e6) === 78498, 'primePi');
ok(nthPrime(1) === 2 && nthPrime(1000) === 7919 && nthPrime(10000) === 104729, 'nthPrime');
ok(isqrt(10n ** 40n + 1n) === 10n ** 20n && isqrt(99) === 9, 'isqrt');
ok(binom(52, 5) === 2598960n && fib(100) === 354224848179261915075n && factorial(20) === 2432902008176640000n, 'binom fib factorial');
ok(digitSum(2n ** 100n) === 115 && reverseNum(1200) === 21 && isPalindrome(12321) && !isPalindrome(123), 'digits');
ok(mobius(30) === -1 && mobius(12) === 0 && mobius(1) === 1, 'mobius');
ok(isPerfect(8128) && !isPerfect(8126), 'perfect');
ok(collatzSteps(27) === 111, 'collatz');
// the search order: the first hit is the smallest by largest coordinate
const run = (vars, holds) => new Promise((res) => { const self = { postMessage: (m) => m.type === 'done' && res(m) }; RefuteWorker(self); self.onmessage({ data: { type: 'search', id: 1, quantifier: 'forall', vars, holds, buckets: 50, grid: 20, maxFound: 5, maxCases: 1e7, maxMs: 1e5 } }); });
(async () => {
  const r = await run([{ name: 'a', min: 1, max: 50 }, { name: 'b', min: 1, max: 50 }], 'return a + b !== 30 || a * b < 200;');
  ok(r.found[0].args.join() === '15,15' && r.found[1].args.join() === '14,16', 'shell order (largest coordinate first): ' + r.found.map((f) => f.args).join(' '));
  const r3 = await run([{ name: 'a', min: 0, max: 9 }, { name: 'b', min: 0, max: 9 }, { name: 'c', min: 0, max: 9 }], 'return true;');
  ok(r3.checked === 1000 && r3.complete, '3-var shells cover the box exactly once');
  console.log(fails ? fails + ' of ' + checks + ' checks FAILED' : 'all ' + checks + ' checks passed');
  process.exitCode = fails ? 1 : 0;
})();
