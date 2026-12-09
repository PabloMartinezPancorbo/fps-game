# FPS Arena — Neon Siege

A mobile-first, browser-based 3D sci-fi arena game. The game runs from one HTML file using Three.js and procedural geometry; no downloaded character art is required.

**Play:** https://pablomartinezpancorbo.github.io/fps-game/shoot-the-shooters.html?v=1.6

## Game modes

- **Campaign:** 50 waves, increasing enemy diversity, bosses at waves 10, 20, 30, 40 and 50.
- **Boss Mob:** five consecutive boss encounters, including the same supporting enemy squads as Campaign. Health, ammunition, jetpack fuel and ability cooldowns reset between encounters. Records are separate from Campaign.
- **Boss practice:** select one of the five encounters under Boss Mob. Includes its escorts, does not affect records, ends after the encounter is cleared.
- Four difficulties: Easy, Normal, Hard, Expert. Best scores are stored locally in the browser, per mode and difficulty.

## Controls

| Action | Mobile | Desktop |
|---|---|---|
| Move | Left joystick | WASD / arrows |
| Aim | Swipe right side | Mouse |
| Attack | FIRE / SLASH | Mouse click / F |
| Reload / saber guard | R / hold GUARD | R |
| Jetpack | Hold BOOST | Space / J |
| Dash | DASH | Shift |
| Change weapon | WEAPON | 1–4 |
| Select special ability | Ability cycle button | E |
| Activate ability | USE | Q |

## Player weapons and powers

| Weapon | Magazine | Damage | Notes |
|---|---:|---:|---|
| Pistol | 12 | 40 | Semi-automatic |
| Machine Gun | 30 | 30 | Rapid fire |
| Heavy Blaster | 6 | 160 | Plasma bolt, 3.8-unit blast radius, up to 95 splash damage |
| Laser Saber | Unlimited | Special | Four forward slash/spin/thrust animations; blocks and reflects hostile projectiles |

Saber guard intercepts projectiles within 2.8 units in all directions. Slashes also intercept shots during the active swing. Reflected shots aim towards the crosshair, use a 36-degree aim-assist cone, or return to their original shooter when unobstructed. Reflected shots track their selected target, but collide with solid cover. Ordinary enemies die from melee or reflected hits; Juggernauts and Colossi take 240 damage, bosses take 300. Aegis immunity and serpent head-only rules override these attacks. Saber-equipped enemies can parry both normal and previously reflected bullets, shatter plasma without splash damage, and block player saber strikes. Guard or an active player swing produces a blade clash instead of taking enemy melee damage, provided guard energy remains.

Special abilities: jetpack (1.65 seconds continuous thrust, 2.5 seconds grounded recharge), dash (2-second cooldown), bullet time (3.5 seconds, hostile speed factor 0.28), spherical shield (4 seconds), Force Push (10-unit range, resistance by armour class), grappling hook (38-unit targeting range). Ability mode is selected separately from weapon choice.

## Enemy progression

| First wave | New threat |
|---:|---|
| 1 | Sentinel, Stalker, Titan; pistols |
| 3 | Machine-gun burst units |
| 4 | Sky Raider jumping robots |
| 5 | Plasma cannon units |
| 7 | Saber duelists |
| 9 | Phantom dash units |
| 16 | Armoured Juggernauts |
| 26 | Armoured Colossi |

Wave scaling and difficulty affect health, speed, attack cadence, damage and enemy counts. Ordinary waves cap at 24 enemies. Boss encounters have one boss plus 3/4/5/6/7 escorts respectively. Every encounter must be completely cleared to progress. Boss escorts respawn 2.5 seconds after their defeat while the boss lives. Killing the boss cancels pending reinforcements; surviving escorts must still be cleared. Replacement escorts award no score, preventing infinite score farming.

## Boss encounters (v1.6)

Normal difficulty HP shown below; Easy, Hard and Expert scale base health.

| Wave | Boss | HP | Mechanics |
|---:|---|---:|---|
| 10 | Titan Mecha | 1,800 | Bulky mecha, rapid plasma cannon, charged shockwave |
| 20 | Serpent Colossus | 2,400 | Articulated head and 13 following body segments, 7.2-unit/s pursuit, 22-unit/s dash every 1.55 seconds when sufficiently far away, articulated jaw with metallic teeth, 32 HP bite on Normal, damage on body contact. Only the head accepts direct projectile damage. Melee, splash and force damage target the head. |
| 30 | Aegis Warden | 3,000 | Visible spherical shield, 5 seconds vulnerable / 3.2 seconds invulnerable. All damage routes respect immunity. |
| 40 | Sith Reaper | 3,600 | Dual red sabers, high jumps, dashes, melee windup, occasional parry, charged Force Push that displaces the player |
| 50 | Omega Godframe | 4,200 | Four arms: mega blaster, saber, machine gun and hook. Independent plasma and machine-gun attack clocks, saber and grapple cycle; grapples towards walls, briefly hangs, pulls the player, attacks more frequently below 35% HP. |

Ranged boss attacks aim at the player's current position without random spread, not the player's future position. Ranged bosses fire from any distance within the arena with an unobstructed line of sight; no artificial weapon-range cap. Boss plasma travels at 32 units/s and machine-gun shots at 52 units/s. Normal boss plasma cooldown is approximately 0.64 seconds (minimum 0.44 seconds); Omega fires plasma every 0.85 seconds and machine-gun shots every 0.24 seconds, accelerating below 35% HP. Projectiles remain dodgeable and reflectable. Solid cover blocks muzzle paths, projectile travel and hook/push paths. The player shield protects against boss force and pull effects; dash cancels player displacement.

## Saber duels (v1.6)

Applies to ordinary saber holders, Sith Reaper and Omega Godframe. Enemy blades cycle through four slash, reverse sweep, spin and thrust animations, with visible guard poses. Incoming pistol and machine-gun shots can be redirected at the player's current position at 42 units/s; heavy plasma is destroyed, not returned. Returned shots can be parried again, with a six-return cap. Enemy parries have 0.18 s (ordinary) / 0.11 s (boss) minimum cooldowns and short recovery openings after repeated blocks. Guarding or actively slashing with the player saber can block a close-range enemy swing; blade clashes produce bright sparks, energy rings, a brief stagger and consume 3.5% guard energy. A player strike during an enemy recovery window can damage the enemy. The player energy shield also blocks melee. The duel logic uses distance, line of sight and combat timing, not exact mesh-on-mesh blade physics.

## Environment and rendering

Procedural neon city: stars, ringed planet, 36 skyline towers, two enterable warehouses, four raised platforms, neon strips and solid collision volumes. Weapon models render in a foreground pass. Vertical movement uses gravity and collision-aware substeps; the jetpack supports rooftop landings. Particle and temporary effect counts are capped and their resources disposed after use.

## Testing and development

- Open the HTML via a local HTTP server (for example, `python -m http.server 8000`) or the hosted Pages link. The Three.js CDN must be accessible.
- Run `node tests/boss-smoke.test.cjs` from the repository root for deterministic logic checks. These execute the actual inline game JavaScript with lightweight mocks, not a real WebGL renderer.
- For browser validation, use Boss Mob and select each encounter individually. Check mobile layout, animation, collision, sustained frame rate and all special abilities.
- Detailed acceptance criteria: [docs/BOSS_TEST_PLAN.md](docs/BOSS_TEST_PLAN.md).
- Game source: [shoot-the-shooters.html](shoot-the-shooters.html).

## Release history

- v0.5: difficulty, weapons, records, mobile controls.
- v0.6: jetpack, gravity and rooftop landings.
- v0.7: three animated enemy archetypes.
- v0.8: saber, shield, force pulse, grappling, dash and bullet time.
- v0.9: forward saber combos, motion trails, wide guard and aim-assisted reflections.
- v1.0: plasma cannon, visual force shockwaves, shield bubble and neon city.
- v1.1: progressive enemy weapon loadouts.
- v1.2: 50-wave campaign, mobile specialists and five boss slots.
- v1.3: Boss Mob and individual practice.
- v1.4: five bespoke boss mechanics, escorts in both modes, capped accurate ranged targeting.
- v1.5: aggressive bosses, arena-wide ranged targeting, serpent dash and animated bite, independent Omega firing, faster Sith/Omega pursuit, and continuously respawning escorts until boss death.

- v1.6: shared saber duels, enemy return shots, plasma shattering, four attack animations and clash effects.

## Current limitations

Models are original procedural low-poly geometry. Browser rendering, 50-wave playthroughs, mobile performance and encounter balance need manual validation. The snake uses a lightweight following-chain algorithm rather than full rigid-body simulation; segments can bunch up near obstacles. Boss hook traversal requires an unobstructed anchor and may cancel when blocked. This is a beta, not a fully validated release.
