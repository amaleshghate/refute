# Refute

**Hunt for the smallest counterexample.** State a conjecture about whole numbers in plain English. Claude turns it into a precise statement and a small program, checks that program against its own predictions, and then your browser searches the range and shows the exact arithmetic of whatever it finds.

**Live demo:** https://claude.ai/artifact/GDJWMrvRQygw3p7LAiRfTi
**Demo video (26 s):** [docs/demo.mp4](docs/demo.mp4)

![Euler's prime polynomial refuted at n = 40, with the search map showing where counterexamples are](docs/euler.png)

## Why

Mathematics advances by what Lakatos called *proofs and refutations*: guess a pattern, hunt for the case that breaks it, repair the guess. The hunting is mechanical, but writing the search is not, especially for someone who can state a conjecture but not code it. Asking a language model "is this true?" is worse: it may confidently give a wrong answer or invent a counterexample.

Refute splits the work so that each side does what it is good at:

- **Claude proposes.** It reads your sentence and writes the formal statement, the hypothesis, the conclusion, a certificate formatter and a handful of cases whose answers it is sure of.
- **The browser disposes.** A background worker visits every case in order and computes the counterexample and its arithmetic exactly. Nothing in a verdict is generated text.

## How a run works

```mermaid
flowchart LR
  A[Your sentence] --> B[Claude writes statement, range, code and self-checks]
  B -->|calls check_translation| C[Page compiles the code, runs the checks, times a sample]
  C -->|failures and ms per case| B
  B --> D[Self-checks shown to you]
  D --> E[Worker searches smallest cases first]
  E --> F[Verdict, smallest hit, exact arithmetic, search map]
  F --> G[Claude explains and proposes a repaired conjecture]
  G -->|Test this next| B
```

1. **Translation with a tool loop.** Claude gets a `check_translation` tool that runs inside the page. It compiles Claude's code, runs Claude's own test cases (for example "n = 40 should fail") and times a spread of cases from the proposed range. Claude must fix whatever fails, and uses the timing to size the range, before it answers. You see every self-check and how many times Claude called the checker.
2. **Hypothesis and conclusion are separate.** "Every odd composite is a prime plus twice a square" only says something about odd composites. Refute tracks how many cases actually met the hypothesis, so a claim that passed only vacuously is flagged as **Never tested** instead of quietly holding. The IMO 1988 problem passes 4,000,000 pairs, but only 35 of them meet the hypothesis, and the page says so.
3. **Smallest first.** One variable is searched upward. Two or three variables are searched in shells of growing largest value, so the first hit really is the smallest by its largest coordinate.
4. **Exact certificates.** The arithmetic shown for a hit (for example `2^(2^5) + 1 = 4294967297 = 641 × 6700417`) comes from the toolkit's BigInt Miller–Rabin and Pollard rho, never from the model.
5. **Two kinds of claims.** For "for all" claims a hit refutes the statement. For "there exists" claims the first hit is a witness and proves it, as with 1729 = 1³ + 12³ = 9³ + 10³.
6. **Honest verdicts.** A clean search says "Holds on every case checked", followed by "evidence, not a proof". The gallery includes gcd(n¹⁷ + 9, (n + 1)¹⁷ + 9) = 1, which survives every n a computer could ever reach and is still false.
7. **Repair loop.** After a run, Claude explains the result using only the computed arithmetic and suggests the next conjecture to try, such as a repaired version that survives the counterexample. One click tests it.

Without Claude (for example when the page is opened from this repo), the gallery and the code editor work fully: you can write the hypothesis and conclusion yourself and run the same search.

## The gallery

14 famous statements, translated by hand, reproducible with `node sim/run-gallery.js`:

| Statement | Kind | Result | Cases | Time |
|---|---|---|---:|---:|
| Taxicab: some number is a sum of two cubes in two ways | exists | witness n = 1729 | 100,000 | 0.3 s |
| Euler: n² + n + 41 is always prime | for all | refuted at n = 40 (1681 = 41²) | 100,001 | 1.2 s |
| Fermat: 2^(2^n) + 1 is always prime | for all | refuted at n = 5 (641 × 6700417) | 7 | < 0.01 s |
| Euclid numbers: p₁⋯pₙ + 1 is prime | for all | refuted at n = 6 (30031 = 59 × 509) | 14 | < 0.01 s |
| Goldbach's other conjecture | for all | refuted at 5777 (and 5993) | 199,992 | < 0.1 s |
| Mersenne: p prime ⇒ 2^p − 1 prime | for all | refuted at p = 11 (2047 = 23 × 89) | 399 | < 0.1 s |
| 31, 331, 3331, … are prime | for all | refuted at 333333331 = 17 × 19607843 | 40 | < 0.01 s |
| Circle regions double each time | for all | refuted at n = 6 (31, not 32) | 40 | < 0.01 s |
| gcd(n¹⁷ + 9, (n+1)¹⁷ + 9) = 1 | for all | holds to 20,000 (false at a 52-digit n) | 20,000 | 0.2 s |
| Goldbach | for all | holds to 400,000 | 399,997 | < 0.1 s |
| Collatz | for all | holds to 1,000,000 | 1,000,000 | 1.5 s |
| IMO 1988 #6 (Vieta jumping) | for all | holds; only 35 pairs meet the hypothesis | 4,000,000 | 0.2 s |
| aᵇ = bᵃ has no solution with a < b | for all | refuted at (2, 4) | 90,000 | < 0.1 s |
| a³ + b³ ≠ c³ | for all | holds to 140 | 2,744,000 | 0.1 s |

![IMO 1988 problem 6: the 35 pairs that meet the hypothesis trace the Vieta-jumping chains](docs/imo88.png)

## The toolkit

Every predicate can call `isPrime` (deterministic Miller–Rabin with 13 bases, below 3.3 × 10²⁴), `factor` and `factorStr` (trial division plus bounded Pollard rho with BigInt), `gcd`, `lcm`, `powmod`, `isqrt`, `isSquare`, `icbrt`, `isCube`, `isPower`, `primesUpTo`, `primePi`, `nthPrime`, `nextPrime`, `prevPrime`, `primorial`, `factorial`, `binom`, `fib`, `divisors`, `tau`, `sigma`, `phi`, `mobius`, `omega`, `bigOmega`, `isPerfect`, `digits`, `digitSum`, `reverseNum`, `isPalindrome`, `triangular`, `isTriangular`, `popcount` and `collatzSteps`.

`node sim/test-lib.js` checks the toolkit against brute force: primality to 200,000 and in windows near 4 × 10⁶ and 10¹², Carmichael numbers and strong pseudoprimes, factorizations that multiply back to the input with prime factors, τ, σ, φ and divisors to 3,000, and the shell search order. **All 287,030 checks pass** (`sim/test-results.txt`).

## Safety of running generated code

Claude's code runs in a Web Worker built from a blob, with no access to the page. A watchdog terminates the worker if a single case runs away, the Stop button kills it at once, and each search has a 20 second and 5 million case budget.

## Run it

Open `index.html` in a browser; there is no build step and there are no dependencies.

```bash
node sim/test-lib.js      # toolkit against brute force
node sim/run-gallery.js   # every gallery statement through the real worker
```

## Files

```
index.html         the app: Claude translation with tool loop, verdicts, search map, editor
lib.js             the number-theory toolkit and the search worker (shared with Node)
gallery.js         14 hand-translated famous statements
sim/               toolkit tests, gallery runner and their outputs
docs/              screenshots and the demo video
```

## How it was built

Built entirely with Claude in a claude.ai session. Claude designed the idea and the trust model, wrote the toolkit and the worker, tested them against brute force in Node, built the page, tested it in a headless browser at desktop and phone sizes (including a mocked Claude tool loop and runaway code), and published it as a Claude artifact. The page calls Claude through the artifact's `sample` capability with a page-defined tool, so it needs no API key or server.

MIT licensed.
