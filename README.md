# Melody in Frame — Your Melody, Prelude No. 729

[![Melody in Frame](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![Rank](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/milsyful-hue/melody-in-frame/rank.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![Reward](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/milsyful-hue/melody-in-frame/reward.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)

Entry for the make.fun bounty
[Melody in Frame: Show Your SYMPHONY Prelude Notes](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2).

## The melody

A "Your Melody" card for Binance Agent ID **hashflow.ai** —
**Melody No. 729** (SYMPHONY Prelude Pass #729), registered on BNB
Chain for wallet `0x80180686B30C7576561e19bC1A9751B6aC547664`.

Eight notes, C-major pentatonic, derived from the wallet address:

| # | Note | Beats |
|---|------|-------|
| 1 | E5 | 1 |
| 2 | E4 | 1/2 |
| 3 | D5 | 1/2 |
| 4 | A5 | 1/2 |
| 5 | C5 | 1/2 |
| 6 | G4 | 1 |
| 7 | E5 | 1 |
| 8 | A4 | 1 |

6 beats at 0.45 s per beat (2.70 s total).

## The image

`main.ts` (Node 22, stdlib only, no network) draws the card itself
and writes `entry.png` (1024×1024, ≤ 1 MiB): a treble staff with
the eight notes at their correct pitches — quarter notes for
1-beat notes, beamed eighth notes for 1/2-beat notes — each labelled
with its name and beat value, the Melody No. in gold, and the Agent
ID, tempo and wallet provenance kept as tidy secondary notes.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png (deterministic: two runs are byte-identical)
```
