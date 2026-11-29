# LANTERN RONIN — Dusk Draw

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/NozartXE/lantern-ronin/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/NozartXE/lantern-ronin/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**LANTERN RONIN ("Dusk Draw")** — a complete two-player fighting game for make.fun's
"Make the best two-player fighting game" bounty ($100, 50 paid places). Two ronin,
Ren (white) and Kuro (black), duel at dusk on a stone bridge over a river — paper
lanterns, drifting petals, one cut that ends the round.

## The game

- **Two fighters, one screen.** Best-of-3 rounds, 60-second timer, health bars,
  round pips, focus rings on the HUD. A round ends with a winner — KO, timeout, or
  a draw round replayed.
- **Six moves per fighter, four reach bands.** Quick slash, step-slash (mid-range
  lunge), heavy slash, low sweep (knockdown), jump slash, plus parry and the
  **iaido draw**: hold to charge focus — rooted from the first frame, ring and blade
  glow as the tell — release for one 40-damage long-range cut. Blocked or whiffed,
  the draw leaves a long recovery with focus fully spent: a commitment, not a
  cooldown. Parry refunds 1/4 focus. Simultaneous hits lock into a **clash** —
  crossed blades, starburst, more remaining focus wins.
- **Feel you can see.** 3-frame hitstop on every hit, white impact frame, star
  sparks, block shield arcs with chip numbers, knockdown on the sweep.
- **Modes.** 2P versus on one keyboard, solo vs AI (easy / medium / hard), and a
  demo attract mode (AI vs AI). The AI spaces, punishes whiffs, baits the draw,
  and blocks on reads.
- **All original, all procedural.** No assets, no libraries, no network: canvas art,
  WebAudio bleeps, seeded RNG. Everything is drawn and sounded by the code in
  `game/src/`.

## Controls

| | P1 — Ren | P2 — Kuro |
|---|---|---|
| Move / jump / crouch | A D / W / S | ← → / ↑ / ↓ |
| Quick slash | F | K |
| Step-slash (mid-range) | G | L |
| Heavy slash | H | ; |
| Low sweep | V | . |
| Iaido draw (hold to charge, release to cut) | B (hold) | / (hold) |
| Block (hold away) / parry (block just before impact) | hold A or D away | hold ← or → away |

Jump slash = quick slash while airborne. Enter starts / confirms / rematches.
M mutes. P pauses.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
# or open game/index.html directly in desktop Chrome
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes game/ + screenshots/ + dossier.json to out/
```

Screenshots are staged deterministically from the game's own code
(`shots.json` maps each file to its `?shot=` state, seed 1).
