# Boss curve check

This is a pass/fail check that the Campaign boss difficulty curve still holds.

```bash
npm run check:boss-curve               # fresh run of the real GameEngine, about 1 minute
npm run check:boss-curve -- --artifact # quick: re-check the committed matrix only
```

Exit codes: `0` means the curve holds, `1` means the curve is broken (or, in `--artifact` mode, the committed matrix is stale), and `2` means the simulation itself failed. The script never writes files, so it is safe to run in CI.

## What it runs

`tools/simulate-campaign-boss-balance.mjs --json` plays every commander (M5–M60) 18 times: 3 support sets × 3 power tiers × 2 viewports (390×844 phone, 333×720 desktop). It uses the real `GameEngine` with a scripted pilot, and it gives the engine the same boss artwork options as `components/GameCanvas.tsx`: collision masks, design size, weapon sockets, projectile kinds and encounter camera. This means bot hitboxes match live play. `tests/bossCurveCheck.test.cjs` fails if GameCanvas starts passing an artwork option that the bot does not.

## Rules (`tools/campaign-boss-curve-rules.mjs`)

- M5, M10, M15, M20 and M25 each clear at least 85% of runs.
- No later commander clears more than 12 points above an earlier one (a 2/18 noise allowance).
- M59/M60 are harder than the opening commanders (M5–M20).
- No timeouts, and no median clear above 120 s.
- A fresh check also plays each Boss Archive commander at expected power on the phone viewport, four seeds per difficulty. Easy stays on the Campaign fight. Where Easy clears at least 3 of 4, Medium and Heroic must each clear at least 1 of 4. M5 Heroic must be winnable.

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
