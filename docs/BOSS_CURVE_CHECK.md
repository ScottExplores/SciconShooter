# Boss curve check

This is a pass/fail check that the Campaign boss difficulty curve still holds.

```bash
npm run check:boss-curve               # fresh run of the real GameEngine, about 20 minutes
npm run check:boss-curve -- --artifact # quick: re-check the committed matrix only
```

Exit codes: `0` means the curve holds, `1` means the curve is broken (or, in `--artifact` mode, the committed matrix is stale), and `2` means the simulation itself failed. The script never writes files, so it is safe to run in CI.

## What it runs

`tools/simulate-campaign-boss-balance.mjs --json` plays every commander (M5–M60) 18 times: 3 support sets × 3 power tiers × 2 viewports (390×844 phone, 333×720 desktop). It uses the real `GameEngine` with a scripted pilot, and it gives the engine the same boss artwork options as `components/GameCanvas.tsx`: collision masks, design size, weapon sockets, projectile kinds and encounter camera. This means bot hitboxes match live play. `tests/bossCurveCheck.test.cjs` fails if GameCanvas starts passing an artwork option that the bot does not.

## Rules (`tools/campaign-boss-curve-rules.mjs`)

- M5, M10, M15, M20 and M25 each clear at least 85% of runs.
- No later commander clears more than 12 points above an earlier one (a 2/18 noise allowance).
- M59/M60 are harder than the opening commanders (M5–M20).
- M60 may clear at most one more matrix fight than M59.
- No timeouts, and no median clear above 120 s.
- A fresh check also plays every commander at expected power on both phone viewports, 390×844 and 333×720, with eight shared seeds (`botlab:M{mission}:{seed}`), the same seeds and bomb rule as the playtest harness. Every boss must win at least once on each viewport. A later late-game boss from M40 through M60 may not win more than one fight more than any earlier late-game boss, and may not take more than 0.08 less of the ship's lives than an earlier late-game boss.
- The same eight seeds play each Boss Archive commander on both viewports. Easy, Medium, and Heroic must each win at least once. Medium must win at least 4 of 8 and Heroic at least 3 of 8. Early commanders M5–M20 use higher floors: Medium at least 6 of 8 and Heroic at least 5 of 8. A harder difficulty may not win more than one fight more than the difficulty below it. Archive Easy must use the same seed and produce the same outcome as the campaign fight.

## Keeping it current

The committed matrix (`artifacts/campaign-balance/final-boss-matrix.json`) carries a digest of the balance inputs:

- commander events in `campaign.json`
- the pacing table
- the boss runtimes
- `services/gameLogic.ts`
- the boss artwork registry

When any of these change, `npm test` fails until you run:

```bash
node tools/simulate-campaign-boss-balance.mjs --write
```

`tests/campaignBossDifficultyCurve.test.cjs` and `tests/bossCurveCheck.test.cjs` then re-check the curve on the fresh matrix.
