# Cinder Circuit

[![make.fun competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200) [![Entry rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/merlinJie/fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200) [![Entry reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/merlinJie/fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

Rivet, a tin boiler robot, meets Ember, a fire mage, on a foundry rooftop at sundown. Two players share one keyboard. Every fighter, spark, and piece of scenery is drawn in Canvas. Web Audio synthesizes the percussion, melody, and combat sounds.

![Rivet lands the opening punch on the Kiln Rooftop](screenshots/cover.png)

## Play

Open `game/index.html` in desktop Chrome and click **Play Match** or press **Enter**. Take two rounds to win. Each round lasts 60 seconds and ends early on a knockout. At time, the fighter with more health wins. Equal health at time or a double knockout replays the round.

| Action | P1 · Rivet | P2 · Ember |
| --- | --- | --- |
| Walk left / right | A / D | Left / Right arrow |
| Jump | W | Up arrow |
| Block | Hold S | Hold Down arrow |
| Light punch | F | Numpad 1 |
| Heavy kick | G | Numpad 2 |
| Special projectile | H | Numpad 3 |

On keyboards without a numpad, P2 can use the top-row **1 / 2 / 3**. **Esc** opens the match menu. Use the mouse to resume, restart, advance a round, or toggle sound.

Punch up close to catch a slow windup. A heavy kick reaches farther and pushes the other fighter back, but a miss leaves time to retaliate. Rivet has the longer punch and stronger kick. Ember walks faster and releases her Cinder Wave sooner. Jump over a projectile or cross above your opponent to change sides.

Each fighter starts a round with half a special meter. Landing hits, taking hits, and blocking build charge. Blocking still costs a little health. At **READY**, spend the whole meter on Rivet’s Coil Driver or Ember’s Cinder Wave.

## Reproduce the entry

With Node 22.18 or newer, run `MAKEFUN_OUTPUT_DIR=out node main.ts` at the repository root. This writes the static game, screenshots, and dossier to `out/`.

The browser can hold three in-game moments for screenshots. Open `game/index.html?shot=cover`, `?shot=special`, or `?shot=ko`. Open the plain page to start a match.
