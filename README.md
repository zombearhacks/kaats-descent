# Kaalia's Descent

A Vampire Survivors-style browser game. Kaalia, a fallen angel with broken feet, was tricked by a demon into a pair of imp wings. She fights through an endless hell to win back three feathers of her real ones.

![Ascended Kaalia stopping time against Malzeth](docs/screenshot.png)

## Run it

```
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # static site in dist/, deployable to any static host
```

## How it plays

- **Move** with WASD / arrows, or drag anywhere on touch. **Dash** with Space / Shift or the Dash button (no damage mid-dash). Attacks are automatic.
- A boss arrives every 2:30. The first three drop a feather; the third feather triggers **Ascension**. Kill Malzeth at 10:00 to win, then keep going endlessly.
- **Sin vs Grace**: infernal kills push toward Sin, celestial kills toward Grace. Whichever leads at Ascension decides her form: Fallen Seraph (damage, life leech) or Archangel (regeneration, holy novas).
- **Combos**
  - Hellfire + Angelfire on one foe detonates as **Purgatory**.
  - Five Angelfire stacks trigger **Smite**.
  - Cursed foes explode on death and pass the curse on.
  - Foes frozen by Chronoshatter take a share of the damage dealt to them again when time resumes.
  - Kill streaks raise a combo meter that adds damage and speed.
  - **Heresy** turns foes into thralls that fight for her, then die in a martyr's blast.
  - **Humility** shrinks foes: slower, weaker, more fragile, and she can stomp them flat.
- 20 weapons and 15 relics. Each weapon evolves at level 6 if you hold its paired relic (shown on every card).
- **Malzeth's contracts**: at 2:00, and every 3 minutes after, he offers two deals (a boon with a price) or you can tear them up. Signing leans her toward Sin.
- **Bargains** (menu): optional standing handicaps that make every run harder and better paid.
- Watch for reliquaries you did not earn. Some of them bite.
- Ember earned in a run buys permanent boons and new Aspects. There are nine Aspects, each with a starting weapon and its own rules (one has a single point of health; one never gets to choose her upgrades). Some are bought, some are earned.

## Code map

| File | What lives there |
| --- | --- |
| `src/data.ts` | All tunable content: weapons, relics, enemies, bosses, Aspects, shop |
| `src/state.ts` | Run state, types, derived player stats |
| `src/combat.ts` | Damage, status effects, explosions, drops, spatial grid |
| `src/weapons.ts` | Weapon and evolution behaviour |
| `src/enemies.ts` | Spawn director, enemy AI, boss attack patterns |
| `src/game.ts` | Per-frame update, pickups, level-ups, ascension, end-of-run banking |
| `src/render.ts`, `src/sprites.ts` | Canvas renderer and procedural art (no image assets) |
| `src/audio.ts` | Synthesized sound effects and music (no audio assets) |
| `src/ui.ts`, `src/main.ts` | DOM menus/HUD and the game loop |
| `src/save.ts` | localStorage save with JSON export/import |

Decisions are recorded in `docs/adr/`.

## Before any public release

"Kaalia" is a Magic: The Gathering character owned by Wizards of the Coast. Rename her (strings in `index.html` and `src/data.ts`) before publishing or monetizing.

## License

Proprietary. All rights reserved.
