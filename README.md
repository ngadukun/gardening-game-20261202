# Kebun Senja — a dusk garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ngadukun/gardening-game-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ngadukun/gardening-game-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A cosy gardening game built for the [make.fun bounty "Make the best gardening game"](https://make.fun/bounty/best-gardening-game-20261201-2200).

## How to play

You have seven days — one season — in a little garden at dusk.

- **Plant** seeds (tomato, carrot, pumpkin, sunflower) from your seed inventory into the 6×4 beds. Click a seed, then click an empty bed. Keys `1`–`4` pick seeds.
- **Water** each bed with the watering can: click the can, then a bed — or press `Space` to water the selected bed. The tank holds 100 water; refill it free at the well.
- **Grow** crops through four visible stages: seed → sprout → growing → ripe. Only a watered bed grows.
- **Harvest** ripe crops by clicking them. Each pays coins, which buy more seeds.
- **Mind the dusk:** when a day ends, any crop left unwatered wilts. Click a wilted bed to clear it.
- **Bees** visit sunflowers and help them grow faster. **Snails** crawl in to eat a crop — click one away.

Score = coins earned + crops harvested. The season ends after Day 7, with a final score and restart.

## Run it

Static files, no build step, no network:

```sh
node serve.ts
# open http://localhost:8080
```

`main.ts` hands the game in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
