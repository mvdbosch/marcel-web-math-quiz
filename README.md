# Web Math Quiz

A fully client-side Progressive Web App (PWA) built with **Vite + React 18 + TypeScript + Tailwind CSS**, faithfully porting a C# console math quiz to the browser.

---

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # preview production build
npm test         # run Vitest unit tests
```

---

## Project structure

```
src/
  engine/        # pure logic (no React) – ported from C#
    rng.ts         Mulberry32 seeded RNG (replaces C# System.Random)
    utils.ts       gcd/lcm, Dutch decimal formatting, answer normalization
    fractions.ts   12 fraction + percent question generators
    mentalMath.ts  6 mental arithmetic generators
    squares.ts     Roots / Squares / Mix generator
    sequences.ts   15 integer + 4 fractional IQ-sequence generators
  types/index.ts # shared TypeScript types, enums, label maps
  store/         # localStorage persistence (settings, history)
  hooks/         # useTimer hook
  pages/         # React route components
  components/    # shared UI (ConfigLayout, SettingsPanel, CheckboxList)
tests/           # Vitest unit tests for all 4 engines
```

---

## Console parity checklist

| Feature | C# console | Web app |
|---|---|---|
| Quiz modes | 4 (rekensommen, reeksen, hoofdrekenen, kwadraten) | ✅ identical routes |
| Keyboard shortcuts on home | 1–4 | ✅ same |
| Question generation algorithm | deterministic seed per engine | ✅ seed + offset per mode |
| Dutch decimal formatting (`,`) | `prettyDouble` | ✅ `fmtDec()` / `fractionToNiceDecimal()` |
| Answer normalization | trim + lower + comma→dot | ✅ `answersMatch()` |
| Feedback modes | Off / WrongOnly / All | ✅ `'off'|'wrong-only'|'all'` |
| Timer | optional countdown | ✅ `useTimer` + RAF |
| Seed offset per mode | Math +1337, Seq +4242, Mental +777, Squares +9001 | ✅ `makeRng(seed, offset)` |
| Fraction types (12) | `ProblemType` enum | ✅ all 12 generators |
| Mental math types (6) | Add/Sub/Mul/Div/Power/Root | ✅ all 6 generators |
| Squares modes (3) | Roots/Squares/Mix | ✅ `SquaresMode` enum |
| Sequence types (19) | integer (15) + fraction (4) | ✅ `SEQ_TYPE_KEYS` |
| Sequence "next" extrapolation | `answer = last + (last - prev)` | ✅ same formula |
| Sequence "missing" hole | `hole = rng.nextInt(1, len-2)` | ✅ same |
| Percent list | `[5,10,12,15,20,25,30,33,40,50,60,66,75,80,90]` | ✅ `PERCENT_LIST` |
| Scoring | +1 per correct | ✅ |
| Summary (score/total, %, avg s) | console table | ✅ `SummaryPage` |
| History persistence | none | ✅ localStorage (max 200) |
| PWA offline support | N/A | ✅ vite-plugin-pwa |
| Keyboard A–D + arrows + Enter | console input | ✅ `QuizRunner` keydown |

### Known differences

- **RNG output not bit-identical**: The browser uses Mulberry32; C# uses `System.Random` (Lehmer/LFSR hybrid). Given the same seed, individual `nextInt()` calls return different values.  
  This means questions **differ** from the console for the same seed, but statistical distributions are identical.
- **No multiplayer / networking**: fully offline, single player only.
- **No console animation**: the web UI uses CSS transitions instead.

---

## Tech stack

| Tool | Version | Role |
|---|---|---|
| Vite | 5 | build tool + dev server |
| React | 18 | UI framework |
| TypeScript | 5.5 | type safety |
| Tailwind CSS | 3 | utility-first styling |
| React Router | 6 | client-side routing |
| vite-plugin-pwa | 0.20 | service worker + manifest |
| Vitest | 2.1 | unit tests |

---

## License

MIT
