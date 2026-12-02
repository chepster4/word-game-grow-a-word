# Grow-a-Word

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/chepster4/word-game-grow-a-word/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/chepster4/word-game-grow-a-word/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Grow one little word into a long one — one letter at a time.

## The game

A round starts from **one seed letter**. Every turn you add **one letter** to the
**front** or the **back** of the word — but the result must still be a real
English word. How long can your chain grow before it runs out of road?

- **A → AN → CAN → CANS → SCANS** — each step adds one letter, each step is a
  real word.
- A word that is not real costs a **strike**; three strikes end the round.
- A round also ends at a **dead end**: no letter can grow the word any further.
- Every round has a **PAR** — the longest chain that seed can ever reach.
  Match it for a **+100 perfect bonus**.
- **3 rounds**, best chain wins. Hints (3 a round) point at a grow on a longest
  path; a snip (1 a round) undoes your last grow so you can try another branch.

## Controls

- Type a letter, then **←** (front) or **→** (back) — or tap the on-screen
  letter keys and the FRONT / BACK buttons.
- **H** hint · **U** snip · **G** give up the round · **Backspace** clear the
  letter · **Space / Enter** start and continue.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files, and the dictionary
(19,624 common English words, built from the public-domain
google-10000-english 20k list) ships inside `game/src/words.js`.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=b5gt2sm0&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
