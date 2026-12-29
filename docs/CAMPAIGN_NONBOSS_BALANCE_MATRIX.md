# Campaign Non-Boss Runtime Balance Matrix

Generated deterministically from Campaign revision 24 and the real `GameEngine` runtime.

## Result

The bounded autonomous sweep ran **600 trials** across **50 non-boss graph Missions**: 40 main-path Missions and 10 route alternatives. It produced **573 clears**, **22 deaths**, and **5 timeouts** (95.5% clear rate).

The deterministic non-boss matrix found at least one clear route for every covered Mission. This is automated evidence only; human mobile/desktop approval is still required.

## Method

Command:

```text
node tools/simulate-campaign-nonboss-balance.mjs --write
```

- Runtime: production `GameEngine`, normal Campaign mode, real collisions, non-invincible player, passive primary fire, and authored internal-Wave transitions.
- Viewports: mobile `390x844` and desktop `1280x720`.
- Loadouts: low/minimum, expected, and upgraded/comfortable recommended power converted with the same deterministic allocation used by the boss matrix.
- Supports: no companions or level-5 Prism Skimmer + Beacon Kite.
- Controller: deterministic eight-frame lane planner that prioritizes shooters/elites, projects hostile travel lanes, balances projectile/body risk against capped vertical-shot alignment cost, collects nearby coins, uses Research Charge when aligned, and reserves bombs for dense or imminent-danger states.
- Acceleration boundary: presentation-only background, particle-burst, floating-text, ring, explosion-art, and afterimage pools are disabled; scheduling, movement, collision, damage, drops, companions, and fixed-step gameplay remain the production engine paths.
- Maximum simulated Mission time: 180 seconds.
- Weekly points: the same current App adaptation used for a completed Weekly node (regular kills from the Mission summary, authored mini-boss count, no inferred accuracy, mastery-objective quality), evaluated as a standalone node with no previous-node streak bonus.
- Rendering/FPS: Pixi rendering is intentionally absent. Entity, hostile-projectile, active-firing-enemy, performance-budget, and engine performance-mode peaks are recorded instead.
- Source digest: `1b801cde4f961de1d1f748fd4ad148c0cc3b1c826ddc7ec1d8c415c56babfa30`.

Each table cell below is `clears/deaths/timeouts; median damage; median coins; median Weekly points; peak hostile projectiles; peak active entities`.

## Coverage

| Axis | Values |
| --- | --- |
| Graph Missions | 50 (40 main + 10 alternatives) |
| Sectors | 10/10 |
| Power tiers | low, expected, upgraded |
| Support states | none, paired |
| Viewports | mobile, desktop |
| Trials | 600 |

## Mission summary

| Mission | Route | Role | Attempts | C/D/T | Median clear | Damage | Coins | Weekly | First visible | Max dead air | Peak hostile | Peak entities | Peak firing |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| M1 ORBIT ENTRY | main | introduction | 12 | 12/0/0 | 39.3s | 0 | 43 | 3078 | 0.28s | 0.38s | 0 | 88 | 0 |
| M2 CITATION CROSSING | main | formation-remix | 12 | 12/0/0 | 55s | 0 | 55 | 3591 | 0.33s | 0.35s | 3 | 85 | 8 |
| M2B OPEN ORBIT HIGH-RISK ROUTE | alternative | formation-remix | 12 | 12/0/0 | 63s | 0 | 61 | 3899 | 0.42s | 0.3s | 0 | 80 | 8 |
| M3 PAYWALL CHECKPOINT | main | elite-checkpoint | 12 | 12/0/0 | 50.8s | 0 | 33 | 2882 | 0.47s | 0.13s | 3 | 71 | 10 |
| M4 BASTION APPROACH | main | boss-preparation | 12 | 12/0/0 | 36.6s | 0 | 26 | 3127 | 0.08s | 0.17s | 3 | 73 | 10 |
| M6 HELIX SIGNAL | main | introduction | 12 | 12/0/0 | 46.8s | 0 | 43 | 3191 | 0.45s | 0.52s | 3 | 76 | 10 |
| M7 REDLINE CROSSING | main | formation-remix | 12 | 10/1/1 | 34.9s | 1 | 68 | 4041 | 0.42s | 0.48s | 3 | 83 | 12 |
| M7B REDLINE FRONTIER HIGH-RISK ROUTE | alternative | formation-remix | 12 | 12/0/0 | 50.6s | 0 | 76 | 4411 | 0.42s | 0.53s | 6 | 88 | 12 |
| M8 DARK MATTER CHECKPOINT | main | elite-checkpoint | 12 | 9/2/1 | 24.9s | 0 | 34 | 2711 | 0.23s | 0.38s | 30 | 72 | 12 |
| M9 MIRROR APPROACH | main | boss-preparation | 12 | 9/3/0 | 45s | 0 | 46 | 3149 | 0.4s | 0.27s | 54 | 102 | 12 |
| M11 SHARD SIGNAL | main | introduction | 12 | 12/0/0 | 25s | 0 | 51 | 3291 | 0.53s | 0.23s | 6 | 74 | 12 |
| M12 QUANTUM CROSSING | main | formation-remix | 12 | 12/0/0 | 28.5s | 0 | 82 | 4230 | 0.43s | 0.33s | 9 | 84 | 12 |
| M12B GRAVITY RIFT HIGH-RISK ROUTE | alternative | formation-remix | 12 | 12/0/0 | 41.4s | 0 | 90 | 4593 | 0.43s | 0.47s | 9 | 76 | 12 |
| M13 GRAVITY CHECKPOINT | main | elite-checkpoint | 12 | 12/0/0 | 31s | 0 | 34 | 3093 | 0.15s | 0.23s | 7 | 69 | 12 |
| M14 EVENT HORIZON | main | boss-preparation | 12 | 12/0/0 | 48.9s | 0 | 47 | 4057 | 0.13s | 0.38s | 24 | 76 | 12 |
| M16 CRIMSON SIGNAL | main | introduction | 12 | 12/0/0 | 32.9s | 0 | 63 | 4134 | 0.53s | 0.68s | 3 | 72 | 12 |
| M17 ECLIPSE CROSSING | main | formation-remix | 12 | 11/1/0 | 46.5s | 0 | 144 | 6302 | 0.18s | 0.53s | 3 | 84 | 12 |
| M17B TERMINUS FRONTIER HIGH-RISK ROUTE | alternative | formation-remix | 12 | 11/1/0 | 39.6s | 0 | 114 | 6320 | 0.18s | 0.45s | 6 | 89 | 12 |
| M18 FRACTURE CHECKPOINT | main | elite-checkpoint | 12 | 10/2/0 | 31.2s | 2 | 43 | 2882 | 0.4s | 0.55s | 32 | 74 | 12 |
| M19 LAST LIGHT | main | boss-preparation | 12 | 12/0/0 | 32.4s | 0 | 70 | 4463 | 0.1s | 0.22s | 52 | 98 | 12 |
| M21 PRISM SIGNAL | main | introduction | 12 | 12/0/0 | 35.5s | 0 | 62 | 4174 | 0.53s | 0.4s | 6 | 88 | 12 |
| M22 SPECTRUM CROSSING | main | formation-remix | 12 | 12/0/0 | 49.3s | 0 | 131 | 6399 | 0.1s | 0.58s | 3 | 101 | 12 |
| M22B PRISM EXPANSE HIGH-RISK ROUTE | alternative | formation-remix | 12 | 12/0/0 | 49.6s | 0 | 117 | 6343 | 0.13s | 0.58s | 6 | 93 | 12 |
| M23 BROOD CHECKPOINT | main | elite-checkpoint | 12 | 11/0/1 | 47.1s | 0 | 48 | 3642 | 0.4s | 0.55s | 26 | 80 | 12 |
| M24 LUMEN APPROACH | main | boss-preparation | 12 | 12/0/0 | 32.9s | 0 | 67 | 4484 | 0.18s | 0.18s | 2 | 103 | 12 |
| M26 RAIL SIGNAL | main | introduction | 12 | 12/0/0 | 31.8s | 0 | 61 | 4364 | 0.53s | 0.37s | 6 | 79 | 12 |
| M27 MERIDIAN CROSSING | main | formation-remix | 12 | 12/0/0 | 48.9s | 0 | 155 | 6771 | 0.17s | 0.5s | 9 | 109 | 12 |
| M27B RAIL MERIDIAN HIGH-RISK ROUTE | alternative | formation-remix | 12 | 11/1/0 | 44.9s | 0 | 123 | 6668 | 0.13s | 0.58s | 6 | 102 | 12 |
| M28 COIL CHECKPOINT | main | elite-checkpoint | 12 | 12/0/0 | 47.1s | 1 | 52 | 3646 | 0.4s | 0.55s | 30 | 79 | 12 |
| M29 SERPENT APPROACH | main | boss-preparation | 12 | 12/0/0 | 30.3s | 0 | 72 | 4530 | 0.23s | 0.22s | 7 | 87 | 12 |
| M31 GRAVITY SIGNAL | main | introduction | 12 | 12/0/0 | 36.5s | 0 | 87 | 5153 | 0.4s | 0.38s | 6 | 79 | 12 |
| M32 EVENTIDE CROSSING | main | formation-remix | 12 | 11/1/0 | 44.9s | 0 | 177 | 7775 | 0.22s | 4.1s | 3 | 96 | 12 |
| M32B SINGULARITY REACH HIGH-RISK ROUTE | alternative | formation-remix | 12 | 12/0/0 | 49.4s | 0 | 160 | 7930 | 0.13s | 0.45s | 6 | 121 | 12 |
| M33 WELL CHECKPOINT | main | elite-checkpoint | 12 | 12/0/0 | 26.1s | 0 | 60 | 4151 | 0.4s | 0.55s | 24 | 107 | 12 |
| M34 COLLAPSE APPROACH | main | boss-preparation | 12 | 12/0/0 | 28.8s | 0 | 96 | 5294 | 0.12s | 0.27s | 52 | 104 | 12 |
| M36 ORBIT SIGNAL | main | introduction | 12 | 12/0/0 | 42s | 0 | 94 | 5201 | 0.4s | 0.17s | 6 | 85 | 12 |
| M37 AXIS CROSSING | main | formation-remix | 12 | 12/0/0 | 58.6s | 0 | 196 | 7937 | 0.18s | 0.45s | 6 | 102 | 12 |
| M37B GYROSCOPE ARRAY HIGH-RISK ROUTE | alternative | formation-remix | 12 | 12/0/0 | 50.1s | 0 | 156 | 8121 | 0.12s | 0.53s | 9 | 112 | 12 |
| M38 GYRO CHECKPOINT | main | elite-checkpoint | 12 | 12/0/0 | 44.3s | 1 | 61 | 4143 | 0.4s | 0.58s | 54 | 112 | 12 |
| M39 ROTATION APPROACH | main | boss-preparation | 12 | 12/0/0 | 34.9s | 1 | 91 | 5034 | 0.13s | 0.23s | 32 | 88 | 12 |
| M41 SIEGE SIGNAL | main | introduction | 12 | 12/0/0 | 43.7s | 0 | 105 | 5549 | 0.4s | 0.35s | 6 | 86 | 12 |
| M42 BREACH CROSSING | main | formation-remix | 12 | 11/1/0 | 55s | 0 | 211 | 8454 | 0.22s | 0.48s | 9 | 101 | 12 |
| M42B HAMMERHEAD LINE HIGH-RISK ROUTE | alternative | formation-remix | 12 | 7/5/0 | 83.1s | 6 | 236 | 8762 | 0.12s | 0.38s | 25 | 113 | 12 |
| M43 HAMMER CHECKPOINT | main | elite-checkpoint | 12 | 12/0/0 | 30.4s | 0 | 85 | 4822 | 0.4s | 0.58s | 3 | 98 | 12 |
| M44 DREAD APPROACH | main | boss-preparation | 12 | 12/0/0 | 37.4s | 0 | 130 | 6084 | 0.1s | 0.38s | 3 | 93 | 12 |
| M46 FRONTIER SIGNAL | main | introduction | 12 | 12/0/0 | 40.9s | 0 | 103 | 5774 | 0.62s | 0.35s | 6 | 85 | 12 |
| M47 CLAW CROSSING | main | formation-remix | 12 | 11/1/0 | 60.3s | 0 | 227 | 8961 | 0.13s | 0.63s | 12 | 117 | 12 |
| M47B CROWNCLAW FRONTIER HIGH-RISK ROUTE | alternative | formation-remix | 12 | 7/3/2 | 129.1s | 4 | 210 | 9137 | 0.15s | 0.35s | 25 | 118 | 12 |
| M48 CROWN CHECKPOINT | main | elite-checkpoint | 12 | 12/0/0 | 31.8s | 0 | 89 | 4846 | 0.4s | 0.55s | 3 | 90 | 12 |
| M49 REDLINE APPROACH | main | boss-preparation | 12 | 12/0/0 | 36.4s | 0 | 117 | 6109 | 0.18s | 0.27s | 3 | 98 | 12 |

## M2 and M7 detailed checkpoints

These early formation-remix Missions are expanded cell-by-cell because the Campaign brief calls them out as dedicated balance checkpoints.

| Mission | Power | Supports | Viewport | Outcome | Death Wave | Time | Damage | Coins | Weekly | Bombs | Ability | Peak hostile | Peak entities | Budget peak |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| M2 | low | none | mobile | clear | - | 64.3s | 1 | 63 | 2747 | 3 | 4 | 2 | 33 | 0.75x |
| M2 | low | none | desktop | clear | - | 72.1s | 0 | 44 | 3490 | 2 | 5 | 2 | 32 | 0.75x |
| M2 | low | paired | mobile | clear | - | 17.1s | 0 | 61 | 3591 | 2 | 1 | 1 | 80 | 0.67x |
| M2 | low | paired | desktop | clear | - | 20.9s | 0 | 47 | 3591 | 2 | 2 | 0 | 76 | 0.75x |
| M2 | expected | none | mobile | clear | - | 67.2s | 1 | 60 | 2810 | 3 | 4 | 2 | 33 | 0.75x |
| M2 | expected | none | desktop | clear | - | 87.4s | 0 | 45 | 3478 | 2 | 4 | 3 | 31 | 0.75x |
| M2 | expected | paired | mobile | clear | - | 17.4s | 0 | 55 | 3591 | 2 | 1 | 1 | 85 | 0.67x |
| M2 | expected | paired | desktop | clear | - | 20.8s | 0 | 40 | 3591 | 2 | 2 | 1 | 76 | 0.75x |
| M2 | upgraded | none | mobile | clear | - | 55s | 1 | 59 | 2793 | 2 | 4 | 2 | 32 | 0.75x |
| M2 | upgraded | none | desktop | clear | - | 83s | 1 | 42 | 2692 | 3 | 5 | 2 | 32 | 0.75x |
| M2 | upgraded | paired | mobile | clear | - | 16.6s | 0 | 61 | 3612 | 2 | 1 | 1 | 83 | 0.75x |
| M2 | upgraded | paired | desktop | clear | - | 22.3s | 0 | 43 | 3612 | 2 | 2 | 1 | 75 | 0.75x |
| M7 | low | none | mobile | death | 6 | 68.3s | 3 | 55 | 0 | 2 | 4 | 1 | 31 | 0.8x |
| M7 | low | none | desktop | clear | - | 149.1s | 3 | 63 | 3264 | 2 | 8 | 3 | 31 | 0.93x |
| M7 | low | paired | mobile | clear | - | 24.1s | 0 | 78 | 4041 | 2 | 2 | 0 | 78 | 0.7x |
| M7 | low | paired | desktop | clear | - | 29.1s | 0 | 56 | 4062 | 2 | 2 | 0 | 73 | 0.8x |
| M7 | expected | none | mobile | clear | - | 106s | 4 | 76 | 3264 | 3 | 7 | 3 | 31 | 1x |
| M7 | expected | none | desktop | timeout | - | 180s | 3 | 59 | 0 | 2 | 10 | 3 | 30 | 0.93x |
| M7 | expected | paired | mobile | clear | - | 24.9s | 0 | 87 | 4062 | 2 | 2 | 0 | 83 | 0.68x |
| M7 | expected | paired | desktop | clear | - | 34.9s | 0 | 61 | 4062 | 2 | 2 | 0 | 67 | 0.75x |
| M7 | upgraded | none | mobile | clear | - | 97s | 3 | 94 | 3285 | 2 | 6 | 3 | 31 | 0.93x |
| M7 | upgraded | none | desktop | clear | - | 102.7s | 1 | 68 | 3327 | 3 | 6 | 3 | 32 | 1x |
| M7 | upgraded | paired | mobile | clear | - | 28.1s | 0 | 89 | 4083 | 2 | 2 | 0 | 75 | 0.72x |
| M7 | upgraded | paired | desktop | clear | - | 28.4s | 0 | 56 | 4083 | 3 | 2 | 0 | 76 | 0.75x |

## Axis summary

| Axis | Value | Cell |
| --- | --- | --- |
| tier | low | 185/13/2; D0; C73; W4230; P54; E117 |
| tier | expected | 192/5/3; D0; C76; W4484; P54; E121 |
| tier | upgraded | 196/4/0; D0; C73; W4526; P54; E118 |
| support | none | 277/20/3; D1; C76; W4194; P54; E111 |
| support | paired | 296/2/2; D0; C73; W4526; P54; E121 |
| viewport | mobile | 293/7/0; D0; C90; W4509; P53; E121 |
| viewport | desktop | 280/15/5; D0; C67; W4251; P54; E118 |

## Findings

- Cells over the provisional 80-hostile-projectile readability ceiling: 0.
- Cells over the 1.25s first-visible-threat ceiling: 0.
- Cells over the 1s in-Wave visible-combat dead-air ceiling: 1.
- Cells that entered engine performance mode: 0.
- Cells that entered heavy-scene mode: 153.
- Missions with no clears across the matrix: none.
- Missions where upgraded clear rate was below low-power clear rate: none.
- Missions where paired supports cleared less often than no supports: none.

## Exact-cell evidence

All 600 individual trial rows, including death Wave, damage source diagnostics, bombs and abilities used, coins, projected Weekly points, first-visible-threat delay, visible-combat dead air, entity peaks, and performance-mode frames, are stored in `artifacts/campaign-balance/nonboss-runtime-matrix.json`.

## Honest limitations

- This is one shared deterministic random stream per Mission, not a distribution of randomized human attempts.
- The autonomous controller can align, dodge immediate threats, use its finite bombs and cooldown ability, and collect nearby coins, but it does not understand every authored formation as a human strategy problem.
- Recommended power is converted to a consistent upgrade mix; it is not an exact player inventory.
- The Weekly score is a projection from the actual runtime Mission result through the current client score adapter. Accuracy remains `null`, elites remain folded into regular kills, and route/consecutive bonuses are intentionally excluded.
- A visible threat is an on-screen live hostile body, an on-screen hostile projectile, or an active encounter warning. First-visible delay excludes the Mission takeoff; in-Wave dead air begins only after the first visible threat and excludes completion/takeoff.
- Headless engine entity peaks and visibility timing are useful readability/performance proxies, not a physical-device FPS measurement or human mobile/desktop playtest.
- This report does not change Campaign tuning. It records evidence for a separate balance decision.
