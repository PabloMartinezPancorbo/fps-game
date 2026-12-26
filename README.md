# FPS Arena — Neon Siege

A mobile-first, browser-based 3D sci-fi arena game. The game runs from one HTML file using Three.js and procedural geometry; no downloaded character art is required.

**Play:** https://pablomartinezpancorbo.github.io/fps-game/shoot-the-shooters.html?v=6.0

**How it was built:** https://pablomartinezpancorbo.github.io/fps-game/making/ (`making/`; the boss line-up is a light copy of the models in `art/boss`, and `pilots.json` holds the ten test games of each pilot)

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
| Change weapon | WEAPON | 1–6 |
| Select special ability | Ability cycle button | E |
| Activate ability | USE | Q |
| Change saber style | SINGLE / DUAL / STAFF | C |
| Throw saber | THROW | T |
| Climb walls with dual/staff saber | Aim at wall, hold GUARD + BOOST | R + Space |

## Player weapons and powers

| Weapon | Magazine | Damage | Notes |
|---|---:|---:|---|
| Pistol | 12 | 40 | Semi-automatic |
| Machine Gun | 30 | 30 | Rapid fire |
| Heavy Blaster | 6 | 160 | Plasma bolt, 3.8-unit blast radius, up to 95 splash damage |
| Laser Cannon (wave 21) | 4 | 310 base | Fast violet energy bolt and enhanced splash |
| Energy Grenades (wave 6) | 3 | 900 base | Returns one every 14 s; arcing blast, blocked by cover and raised shields |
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

Wave scaling and difficulty affect health, speed, attack cadence, damage and enemy counts. Ordinary waves cap at 24 enemies. Boss encounters have one boss plus 3/4/5/6/7 escorts respectively. Ordinary waves must be completely cleared to progress. Boss escorts respawn 2.5 seconds after defeat while the boss lives. Killing the boss cancels pending reinforcements, triggers a 2.8-second death cinematic, and causes surviving escorts to drop weapons, raise their arms and flee. They depart automatically after a short retreat; no cleanup kills are required. Replacement escorts award no score, preventing infinite score farming.

## Boss encounters (v1.6)

Normal difficulty HP shown below; Easy, Hard and Expert scale base health.

| Wave | Boss | HP | Mechanics |
|---:|---|---:|---|
| 10 | Titan Mecha | 1,800 | Bulky mecha, rapid plasma cannon, charged shockwave |
| 20 | Serpent Colossus | 2,400 | Articulated head and 13 following body segments, 3.2-unit/s recovery pursuit; 15-unit/s charge for 1.2 seconds, followed by 10 seconds of recovery before another charge, articulated jaw with metallic teeth, 32 HP bite on Normal, damage on body contact. Only the head accepts direct projectile damage. Melee, splash and force damage target the head. |
| 30 | Aegis Warden | 3,000 | Visible spherical shield, 5 seconds vulnerable / 3.2 seconds invulnerable. All damage routes respect immunity. |
| 40 | Sith Reaper | 3,000 | Dual red sabers, high jumps, dashes, melee windup, occasional parry, charged Force Push that displaces the player |
| 50 | Omega Godframe | 3,500 | Four arms: mega blaster, saber, machine gun and hook. Independent plasma and machine-gun attack clocks, saber and grapple cycle; grapples towards walls, briefly hangs, pulls the player, attacks more frequently below 35% HP. |

Ranged boss attacks aim at the player's current position without random spread, not the player's future position. Ranged bosses fire from any distance within the arena with an unobstructed line of sight; no artificial weapon-range cap. Boss plasma travels at 32 units/s and machine-gun shots at 52 units/s. Normal boss plasma cooldown is approximately 0.64 seconds (minimum 0.44 seconds); Omega fires plasma every 1.8 seconds and machine-gun shots every 0.48 seconds, accelerating to 1.25 and 0.30 seconds below 35% HP. Projectiles remain dodgeable and reflectable. Solid cover blocks muzzle paths, projectile travel and hook/push paths. The player shield protects against boss force and pull effects; dash cancels player displacement.

## Saber duels (v1.6)

Applies to ordinary saber holders, Sith Reaper and Omega Godframe. Enemy blades cycle through four slash, reverse sweep, spin and thrust animations, with visible guard poses. Incoming pistol and machine-gun shots can be redirected at the player's current position at 42 units/s; heavy plasma is destroyed, not returned. Returned shots can be parried again, with a six-return cap. Enemy parries have 0.18 s (ordinary) / 0.23 s (boss) minimum cooldowns and short recovery openings after repeated blocks. Guarding or actively slashing with the player saber can block a close-range enemy swing; blade clashes produce bright sparks, energy rings, a brief stagger and consume 3.5% guard energy. A player strike during an enemy recovery window can damage the enemy. The player energy shield also blocks melee. The duel logic uses distance, line of sight and combat timing, not exact mesh-on-mesh blade physics.

## Saber progression and Berserk (v1.7)

- Wave 1–10: single saber.
- After clearing wave 10: dual sabers unlock, with independent visible blades, mirrored animations, a close-range scissor finisher and wider guard (3.7 units).
- After clearing wave 20: double-ended staff saber unlocks, with spinning attacks and a 3.4-unit guard. Cycle between all unlocked styles. Both upgraded styles reduce guard energy consumption by 35% and permit wall climbing. Aim at a nearby wall and hold GUARD + BOOST; climb uses guard energy rather than jetpack fuel, with existing height and collision limits.
- THROW launches the currently equipped saber style on a spinning outbound path, returning after 24 units or contact with cover. Damage is 180 per enemy per outbound/return leg (243 with dual or staff). The player cannot switch weapons/styles, slash, guard, boost, dash or activate powers until the saber returns. A return obstructed by cover recalls after a short grace period. Throws remain available with the single saber.
- Berserk activates automatically for 7 seconds per 400 cumulative HP actually removed from enemies (not overkill or shield-blocked damage). Red tint and charge/timer HUD identify the state. During Berserk, outgoing damage is multiplied by 1.5, incoming damage by 0.6, normal movement speed by 1.35 and hostile simulation/projectile speed by 0.65. Additional 400-damage thresholds refresh the timer; fractional progress carries over. Progress persists across Boss Mob encounters, resetting for a new run.
- Boss practice grants the styles that would normally have been unlocked before the selected encounter.

## Arsenal evolution (v1.8)

All weapon types scale automatically at waves 11, 21, 31 and 41 (MK II–V). At each tier above MK I, add 22% of base damage, subtract 9% of base firing interval, add 6% of base projectile speed, subtract 6% of base reload time and add 11% of base effect scale. Saber damage against armoured targets, throw damage, attack cadence, reach and guard radius evolve too. The saber's instant-kill rule for ordinary enemies remains unchanged.

Energy Grenades unlock at wave 6; select them via the WEAPON cycle or key 6 and use FIRE. Laser Cannon unlocks at wave 21 (key 5), with a distinct violet model and projectile, boosted blast radius and splash. Campaign and Boss Mob practice use the same unlock thresholds; locked weapons are skipped when cycling. Base weapon values in the table are MK I reference values; newly unlocked weapons receive the tier applicable to their wave.

Titan Mecha (wave 10) and Aegis Warden (wave 30) fire non-returnable mega plasma blasts. Saber guard/slash destroys the projectile without damaging the boss. Force Push also destroys these blasts rather than reflecting them. Other hostile projectiles retain their existing reflection behavior.

## Environment and rendering

Procedural neon metropolis: a connected 240 × 240-unit playable area (5.76× the original area). The original arena remains at the centre, connected by open roads to Neon Market (north), Cargo Port (east), Lunar Ruins (south) and Reactor Gardens (west), with additional corner blocks. Explore enterable buildings, warehouses, containers, rooftop platforms, courtyards, ruined cover and a raised catwalk. Stars, ringed planet and distant decorative skyline remain. Solid geometry blocks movement and projectiles. Enemy navigation uses two clearance profiles and a grid-based flow field to route around obstacles; nearby collision-free spawn locations keep encounters local. The minimap shows buildings, roads, player heading, enemy positions and district name. Decorative district meshes are instanced to reduce draw calls. Weapon models render in a foreground pass. Vertical movement uses gravity and collision-aware substeps; the jetpack supports rooftop landings. Particle and temporary effect counts are capped and their resources disposed after use.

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

- v1.7: dual and double-ended saber progression, scissor finishers, wall climbing, returning throws and Berserk.

- v1.8: evolving arsenal, unlockable laser cannon and grenades, non-returnable boss mega blasts.

- v1.9: connected neon metropolis, larger map, five named areas, diverse cover, local enemy spawning, navigation and minimap.

- v2.0: bespoke themed boss arenas, evolving chapter atmosphere, boss death cinematics, surrendering escorts, and reduced Sith/Omega difficulty.

## Evolving campaign (v2.0)

| Waves | Environment |
|---|---|
| 1–9 | Neon Metropolis |
| 10–19 | Titan Foundry: industrial furnaces, gantries and warning lights |
| 20–29 | Serpent Wasteland: broken obelisks, staggered canyon walls and sand-coloured haze |
| 30–39 | Aegis Citadel: symmetric shield pylons, raised platforms and blue-lit gateways |
| 40–49 | Reaper Sanctum: dark monoliths, elevated bridges and red-lit altar |
| 50 | Omega Throne: monumental pillars, gold accents and grapple walls |

(Superseded by the zones in v5.7.) The city foundation remains connected and explorable. Each chapter adds and replaces its own geometry, updates collisions and navigation, and changes ground, fog and lighting. At chapter transitions, the player starts in the appropriate themed district; within chapters, successive waves darken the atmosphere. Boss Mob and individual practice load the corresponding chapter directly.

Every boss defeat runs an in-engine 2.8-second focused camera sequence with distinct collapse/shutdown animations, mechanical explosions and particles. Combat pauses and incoming projectiles are cleared during the sequence. Surviving escorts disarm and retreat with raised arms for up to 4.5 seconds; they no longer attack, respawn, or require killing.

### Balance changes

- Serpent: base speed 3.2 units/s, charge speed 15 units/s for 1.2 seconds, followed by 10 seconds of recovery. Bite retains its danger.
- Sith Reaper: 3,000 HP on Normal, pursuit speed 4.6, slower dash/jump cadence, longer saber attack windup and force push cooldown.
- Omega: 3,500 HP on Normal, pursuit speed 5.2, slower independent firing clocks, weaker/shorter pull and longer attack intervals.
- Both late bosses deal 20% less base damage. Boss melee attacks and parries have longer recovery opportunities.

- v2.1: Berserk-powered weapon ultimates, timed boss weak-point challenges, four-second stasis, stronger force push, and mass-scaled grab/throw.

## Force mastery (v2.1)

Every 400 actual HP damage charges Berserk as before. Every three threshold activations (including timer refreshes) earn one ultimate; press ULT or X during Berserk to spend three charges. Charges carry between Boss Mob fights. No charge is spent if a nearby Aegis boss is shielded.

With a saber and a visible boss within six units, the ultimate freezes combat and opens a five-second swipe challenge with five projected mechanical weak points. Swipe over them or press keys 1–5. Each unique hit removes 10% of maximum boss HP, up to 50%, without the Berserk multiplier. Serpent targets are restricted to its head. Aegis shield immunity remains intact. The original player camera/position is preserved.

Otherwise the ultimate freezes enemies and hostile projectiles for four seconds while the player can move, shoot and switch weapons. Enemy parries stop during stasis; cover and boss-specific shield/head rules remain. The activating weapon receives its distinct bonus on top of its existing arsenal tier and Berserk.

| Weapon | Ultimate | Extra multiplier during stasis |
|---|---|---|
| Pistol | Precision Stasis | 2x damage; 0.70x firing interval |
| Machine Gun | Hyper Volley | 1.25x damage; 0.40x firing interval |
| Heavy Blaster | Plasma Nova | 1.5x damage; 0.72x interval; 1.6x effect scale |
| Laser Cannon | Laser Overdrive | 1.75x damage; 0.60x interval; 1.35x effect scale |
| Energy Grenades | Gravity Bomb | 1.4x damage; 0.65x interval; 1.75x effect scale |
| Saber (distant target) | Saber Stasis | 0.65x attack interval |

Cycle powers to GRAB, aim at a visible robot within 18 units and press USE/Q to suspend it. Aim and press THROW/Q again, or wait for automatic release (up to 2.5 seconds). Cooldown is six seconds. Lift, hold duration, throw speed and damage scale with robot volume and boss resistance; collision with solid geometry deals additional damage. Shielded Aegis cannot be grabbed. Serpent cannot be lifted. Force Push is also substantially stronger, using the same mass-based resistance.

## Sith Reaper reflection balance (v2.2)

Wave 40 Sith Reaper returns seven of every twenty eligible conventional projectile impacts (35%). Rapid machine-gun fire uses the same quota as pistol shots; its ordinary parry cooldown does not reduce this quota. Heavy plasma still uses its separate destruction-only rules. Attacks during ultimate stasis, a Force Grab, saber-clash stagger or an exposed windup cannot be reflected. Returned projectiles travel towards the player and can be dodged or parried again. The 35% target applies to eligible hits, not missed or obstructed shots.

- v2.2: Sith Reaper's conventional projectile return rate tuned to 35%.

## Current limitations

Models are original procedural low-poly geometry. The city is a finite open arena, not an infinite world; navigation is approximate and some narrow routes or rooftops may require manual testing. Browser rendering, 50-wave playthroughs, mobile performance and encounter balance need manual validation. The snake uses a lightweight following-chain algorithm rather than full rigid-body simulation; segments can bunch up near obstacles. Boss hook traversal requires an unobstructed anchor and may cancel when blocked. This is a beta, not a fully validated release.


## v2.3 — Colossus Rising

Cinematic portrait menu artwork from the supplied illustration, stored as `menu-portrait.avif` (360 × 640, 6,687 bytes). Responsive translucent configuration panel retains Campaign, Boss Mob, practice encounters, difficulty, weapon selection and records. Controls are expandable. Gameplay code is unchanged. Verify layout and artwork on real portrait and landscape devices.


## v2.4 — Crimson Siege

Campaign now ends after wave 51; Boss Mob runs six encounters (10, 20, 30, 40, 50, 51), and the sixth is available in individual practice. Earlier campaign versions ended at wave 50; historical release descriptions remain unchanged.

### Wave 51 — Crimson Annihilator

A stationary 12-unit-wide fortress superweapon, 9,500 HP on Normal (2.71 times Omega's 3,500 HP), with five articulated turret assemblies and one exposed glowing core. Armour is immune to all damage. Only direct core hits, core-targeted saber attacks and core-targeted ultimate strikes deal damage; nearby splash, Force Push and Force Grab do not bypass armour. Shield cycles between seven seconds vulnerable and 3.5 seconds invulnerable. The entire city receives blood-red ground, lighting, fog and a red screen tint, with new siege structures and cover. Twenty-four escorts spawn at the start and replacements arrive 1.8 seconds after defeat while the fortress lives. Once destroyed, a 4.5-second collapse and explosion cinematic plays, reinforcements stop, and surviving escorts flee.

Independent attack clocks on Normal: rapid shots every 0.19 seconds; plasma every 0.72 seconds; homing missiles every 1.3 seconds; two Swords of Destruction every 2.1 seconds. Below 30% HP, intervals shorten by 25%. The swords spin and travel up to 170 units without returning, stop at cover or map limits, and can be guarded against or destroyed with Force Push. Heavy plasma and missiles cannot be reflected. All hostile attacks respect cover and stasis; the existing projectile cap protects performance.

### Sith Reaper upgrades (wave 40)

- Throws both spinning sabers at visible targets 5–35 units away, on a 7.5-second cooldown. They return towards the Reaper, can hit on both legs and can be guarded against. The Reaper has no saber melee or parry while the blades are away; both weapons reappear when the projectiles have returned or been removed.
- Every nine seconds, the Reaper can grab a nearby supporting robot, visibly lift it for 0.65 seconds, then throw it towards the player at 20 units/s if the path is clear. The robot is a real enemy object, collides with the player and solid cover, and takes damage on impact. Player shield protects against thrown robots. Boss death releases held escorts and cancels their attack states.
- The existing 35% eligible conventional-projectile reflection quota applies when the Reaper is armed.

The regression suite includes 179 assertions. Real-device visual, difficulty and frame-rate tests remain outstanding.


## v2.5 — Original-quality menu artwork

Uses the uploaded 941 × 1672 PNG (2,623,091 bytes) directly as the portrait title-screen background, with no additional image compression or downsampling. The legacy AVIF remains a fallback. Gameplay script is unchanged.


## v2.6 — Boss Art Overhaul

The six in-game procedural 3D boss models now have layered hard-surface armour, beveled polygon panels, metallic shading and luminous details. The original menu illustration directly inspires Titan's heavy walker silhouette, the serpent's crimson dragon head and violet dorsal armour, Reaper's dark horned helmet and cloak, and Omega's gold crown, metallic face, concentric halos and incandescent core. Aegis and Annihilator are new complementary interpretations, not characters explicitly depicted in the original art.

| Boss | Added cosmetic detail |
|---|---:|
| Titan Mecha | 49 meshes: twin shoulder cannon housings, animated rear walker legs, hydraulic pistons, armour plating |
| Serpent Colossus | 99 meshes: horned head, red optics, moving jaw plating, segmented scales and violet dorsal spines |
| Aegis Warden | 36 meshes: silver/blue helmet, shoulder shield emitters, luminous reactor |
| Sith Reaper | 41 meshes: masked dark armour, helmet horns, animated split cape and brighter saber cores |
| Omega Godframe | 50 meshes: golden crown and halos, blue-lit face, core, detailed four-weapon armour |
| Crimson Annihilator | 46 meshes: fortress spires, armoured turret housings, glowing core frame and crimson halos |

The existing movement rigs, weapon origins, health, attack timings, vulnerable head/core tags and collision rules are unchanged. Additional detail meshes are cosmetic and excluded from raycasts; they can extend slightly beyond the existing combat geometry. Art meshes are disposed with the boss. The existing 179 combat regression assertions pass, and mock Three.js construction checks cover all six art assemblies. Actual WebGL appearance and mobile performance still require device testing; these are procedural models, not photorealistic reproductions of the illustration.


## v2.7 — Sculpted Bosses

The serpent's rectangular skull and lower jaw are replaced with closed, indexed elliptical lofts. The elongated tapered muzzle, wider angular brow, narrowed neck junction, swept-back fins, side-mounted red eye slits and opposing serrated tooth rows follow the menu illustration more closely. The skull uses eight cross-sections with 16 vertices around each; the jaw uses six with 14. Their actual meshes retain the vulnerable head hit tag and existing jaw hinge, attack timing and collision radius. The 13 body sections use nine cross-sections of 12 vertices each, with tapered cross-sections, overlapping ends and vertex-coloured dark joint seams, purple dorsal highlights and shaded underbellies. Thin red side strips provide emissive accents. The serpent's visual accent is now crimson rather than green. Cosmetic add-ons fall from 99 to nine; this is a reduction in separate decorative meshes, not a claim of lower total polygon count.

All other bosses use fewer overlapping armour plates, less reflective materials suited to the existing scene lights, and stronger defining shapes: larger Titan shoulder housings, longer Reaper cape, larger Omega halos with blue-grey armour, and simplified siege-core framing. Cosmetic trim remains excluded from raycasts. No combat balance changes were made.

The 179 existing combat assertions and updated mock model assembly/loft topology checks pass (594 assertions total). Actual WebGL appearance, silhouette fidelity and mobile performance require device testing. The geometry is original procedural art, not an exact reconstruction of the 2D illustration.


## v2.8 — Textured Serpent and Cinematic Rendering

The renderer now uses sRGB output, ACES filmic tone mapping, a once-generated PMREM environment reflection probe, cool rim lighting, Standard materials for the main ground/walls/cover, and procedural concrete texture instead of the debug grid. Frame rate is sampled over four seconds to adapt the internal pixel ratio between 0.75 and the device limit (maximum 2). This is deliberately compatible with the existing Three.js r128 dependency; no engine migration or full-screen postprocessing has been undertaken in this release.

Serpent Colossus has a raised, curved neck, articulated neck-section pitch, a longer angular 24-sided skull with pronounced brow, larger fangs, swept fins and dorsal spines. It lowers its head when biting and charging. Head and jaw remain damageable; body remains immune. Logical bite/contact ranges and movement speed remain unchanged; the visual head is higher in recovery and aimed shots target its actual height. Its death sequence collapses from its current pose.

### Optional generated armour skin

Upload `serpent-skin.png` at the repository root, beside `shoot-the-shooters.html`. The game automatically loads it into a shared 1024×1024 texture, uses cylindrical UV coordinates on skull, jaw, fins and body, and derives a red emission mask and approximate grayscale bump map from the artwork. The supplied repeatable tile is an extracted and mirrored patch of the generated armour art, not a bespoke anatomical UV atlas or physically measured PBR map. A procedurally generated panel-and-scratch skin is available immediately and remains the fallback if the PNG is missing. No additional dependency or gameplay code edits are required after upload.

The suite passes 662 mock/logic assertions, including UV seam duplication, index range, retained combat tags and neck-height transitions. Actual WebGL appearance, quality scaling, generated texture loading and GPU performance must be checked on real devices. The illustrated target is a concept, not a screenshot of the running game.


## v2.9 — Signature Boss Encounters

The boss tracker is now a dedicated top-centred encounter HUD, with rank, title, numerical HP, a segmented colour-coded health bar, delayed damage trail, three health-band phase labels and current special-attack warning. Shielded bosses display a blue bar. Player stats move below the encounter HUD; the minimap is compact during bosses. The phase labels are informational HP bands, not additional attack rules.

| Boss | New signature mechanic |
|---|---|
| Titan Mecha | Concussive damage: actual unblocked hits from Titan (including plasma splash and shockwave) darken and blur the game view, add a red vignette and reduce horizontal movement to 55% for 1–3 seconds. New hits refresh the longer remaining duration, not stack it. |
| Serpent Colossus | Venom spit: green projectile after a 0.85-second warning, seven-second cooldown after each attempt. An unblocked hit deals one HP per second for ten seconds, with no upfront damage. Re-exposure refreshes rather than stacks the ten ticks. Cover, shield and saber intercepts can stop the projectile; active poison is not blocked by a later shield. |
| Aegis Warden | Rolling weapon: one-second warning, three seconds in a rotating armoured sphere, shield down and vulnerable to normal damage; 11-unit/s pursuit, contact damage 1.15 times difficulty damage at most once per 0.8 seconds. Twelve-second recovery after rolling. The sphere respects cover and restores normal collision radius afterward. |
| Sith Reaper | One shadow clone per encounter at 120 seconds of active gameplay, 30-second lifespan, 28% of boss max HP, 55% damage and 85% movement speed. Its translucent purple body uses the Reaper rig and melee; no additional clone summons, boss cinematic, escort reinforcements or kill reward. It disappears when killed, timed out or when the real boss dies. |
| Omega Godframe | Orbital strike: fixed five-unit ground warning zone for 1.6 hostile simulation seconds, then 1.7 times difficulty damage if the player remains exposed within the radius. Overhead solid cover and shield protect the player. Fifteen-second recovery. |
| Crimson Annihilator | A nine-projectile fan from the central turret following a 1.2-second warning, then twelve-second recovery. Existing cover, projectile cap and damage rules apply. |

Affliction countdowns run during ordinary active gameplay, pause during cinematics/weak-point challenges, and reset on a new run or the Boss Mob transition. Clone time is independent of hostile slow-motion and excludes cinematics and weak-point challenges; summoning waits until ultimate stasis finishes. Boss attack cooldowns and warnings otherwise use hostile simulation time. The new values are initial tuning choices. The previous 662 logic/model assertions plus 36 signature mechanic assertions pass (698 total). Device rendering, HUD layout and actual gameplay balance still need visual validation.


## v3.0 — World Art Overhaul

The game now builds a shared procedural UV surface library at startup. Ten 256×256 material families cover floor plating, asphalt, walls, cargo cover, window façades, ruins, ordinary armour, elite armour, gunmetal and textured grips. The colour maps include baked-style crevice shadows, edge highlights, bolts, scratches and grime; each family also has an approximate bump and roughness map. Window façades use a separate emissive map. World boxes repeat UVs according to physical face dimensions rather than stretching one tile over an entire tower. The maps are reused across materials and require no external asset upload. These are artistic approximations, not scanned PBR surfaces or true baked scene ambient occlusion.

- Floors and roads: textured metal pavement, recessed seams, surface grain and preserved road markings.
- Environment: textured walls, cargo crates, themed props and illuminated skyline façades with additional roof tiers. A chapter-coloured gradient sky and cratered moon add atmospheric depth.
- Shadows: batched soft contact shadows beneath ground-level structures, individual non-raycast contact shadows beneath robots, and existing directional shadow coverage recentered as the player moves. Shadow textures do not add collision geometry.
- Enemies: Standard materials for ordinary and elite armour, dark grips, metal panels and additional surface maps for boss armour. The existing serpent skin, UVs and emission mask are preserved. Hit-flash material references remain unchanged.
- Weapons: all six weapon categories use lit materials, detailed receiver rails and vents where appropriate, textured grips, smoother barrels and saber hilts, and dedicated camera-space lighting. Sabers have layered additive glow and plasma geometry is smoother. This is local geometric glow, not a full-screen bloom pass.

The Three.js r128 runtime, adaptive pixel ratio, existing physics, boss attacks, damage rules, hitboxes and campaign progression are retained. No engine upgrade or external glTF model integration is included. The logic and mock-art suite passes 734 assertions (698 existing plus 36 surface-system checks). Real-device rendering, lighting quality, texture appearance and frame rate are not verified by these tests. Visual improvements should be checked in all districts, on all six bosses and with each weapon.


## v3.1 — HD Armour Collection

Seven original uploaded PNG files are now integrated directly, without renaming or recompressing the repository assets. The original artwork takes precedence over the procedural armour surfaces, which remain available as a fallback during loading or if an image fails.

| Encounter | Artwork file |
|---|---|
| Titan Mecha | `file_0000000035b881f48aca744d181c1230.png` |
| Aegis Warden, including rolling shell | `file_00000000cee881f4a574537ff219299c.png` |
| Sith Reaper and shadow clone | `file_000000009eec8243a850a3ecfc007e1d.png` |
| Omega Godframe | `file_00000000c71081f4bcc52a4cab8a2dc6.png` |
| Crimson Annihilator | `file_00000000f2a48210a028654056390832.png` |
| Wave 51 supporting robots | `file_00000000f1e481f489a05126b84a2149.png` |
| Standard and elite robots | `file_00000000700c81f4b51a88671cc62add.png` |

The skin cache requests only the encountered armour families, shares maps among enemies, and keeps original base-colour resolution where supported by the renderer. WebGL1 or texture-size limits may require a runtime canvas resize. Each skin derives 512×512 approximate bump, roughness and (where applicable) coloured emission maps from its artwork. These are artistic estimates, not calibrated PBR maps. Bevelled panels receive normalised UVs; authored boss colours are preserved and ordinary robots retain a mild faction tint. Cape cloth, grip materials, energy blades, and existing bespoke serpent materials are protected from replacement. Aegis's rolling shell and Reaper's translucent clone use their corresponding skins. Hit feedback remains visible without extinguishing the energy channels.

The chapter lighting has been adjusted toward neutral highlights, lower ambient fill and reduced crimson overlay strength. Weapon base colours are darker gunmetal. No geometry, encounter timing or combat balance changes are included. The earlier optional `serpent-skin.png` is not present under that filename in main; its existing fallback path remains unchanged.

The regression suite passes 762 assertions (734 previous and 28 new). All seven source filenames were verified in main; actual browser texture decoding, WebGL rendering, device frame rates and GitHub Pages deployment remain to be checked.


## v3.2 — Sculpted humanoid armour

Nine anatomical shell profiles replace the base rectangular armour, with distinct atlas crops and mirrored limbs. Existing animated pivots and combat parameters remain; visible mesh surfaces used for ray hits do change. Mechanical bearings and joints use separate materials. Omega has a blue metallic face; Reaper has a sculpted helmet. Serpent and fortress base geometry remain intact. These are curated material crops, not bespoke character-specific UV unwraps. 1960 logic/mock assertions pass. Browser appearance and mobile performance remain unverified.


## v3.3 — Reaper anatomical redesign

Wave 40's Reaper and its shadow clone now use a dedicated humanoid rig with a smaller tapered helmet, swept horns, angular red eyes, narrow waist, layered chest, separate neck, elongated legs, articulated elbows and mechanical hands. The split cape uses a dynamically deformed mesh. The existing saber groups and muzzle are retained and reparented to wrist joints; idle, guard, and attack poses follow the arms. The design preserves uploaded Reaper armour on major plates and uses contrasting plain metal for mask and joints. Health, damage, movement speed and encounter timers remain unchanged; visible raycast geometry and weapon transforms are different. 1960 mock/logic assertions passed, including anatomy, rig construction and weapon attachment. Real WebGL appearance, saber alignment, and mobile performance require browser testing. Other bosses retain v3.2 body shapes.


## v3.4 — Rigged humanoid Reaper

`reaper-base.glb` is the Quaternius Universal Base Characters SuperHero_Male (CC0), supplied by the user: 12,566 source triangles, 65 skeletal joints, 621,376 bytes. The Three.js r128 GLTFLoader is loaded from jsDelivr. The model is loaded once on first Reaper encounter; failure leaves the existing procedural model playable. Each Reaper gets cloned bones, geometry and material. The body uses a dark metallic anatomical colour treatment, with the existing custom helmet, cape, selected HD armour panels and sabers retained; unarmoured head triangles are omitted. Limb bone directions follow the existing combat rig; saber grips follow the imported hand positions. Existing procedural raycast proxies are retained, so exact visible surface and hit surface can differ. No combat tuning changes. 1970 logic/mock assertions pass. Actual loader, bone deformation, visual alignment, Pages publication and device performance have not been verified in a browser. Other humanoids retain existing models.


## v3.5 — Reaper movement and black armour

Fixes the v3.4 bind-pose rendering bug: Three.js r128 requires skinning=true on the replacement material. The imported humanoid now explicitly enables it. The body palette is near-neutral black with reduced environment reflections, and the helmet, joints and cape use darker finishes. Reaper has its own slower alternating gait, bent-knee idle, airborne pose, torso counter-twist, and arm counter-swing; existing guard/attack states drive the articulated arms. Saber grip positions are synchronized with the actual hand bones after world matrices update. The source GLB and combat parameters remain unchanged. 1,981 logic/mock assertions passed, including material skinning configuration, dark vertex colours and gait phase checks. Real WebGL rendering, motion quality and exact grip alignment still need device verification. No baked animation clips or foot IK were added.


## v3.6 — Reaper fitted armour and foot contact

Adds anatomy-following armour colour zones and shallow vertex relief on the skinned humanoid mesh for the chest, abdomen, arms, thighs, shins and boots. Red chest accents and shoulder pads are smaller, and the separate oversized pectoral shells are hidden. Foot bones retain their reference pitch and sampled skinned sole vertices drive a bounded vertical correction when grounded. Jumping retains the existing airborne animation; rooftop standing is distinguished from jumping using vertical velocity. This is a floor-contact correction, not full foot-locking inverse kinematics. No gameplay tuning or external assets changed. 1,991 logic/mock assertions pass; WebGL appearance, actual foot contact and animation quality still need browser/device verification.


## v3.7 — Speed-adaptive humanoid locomotion and spring cape

Reaper measures actual frame-to-frame horizontal displacement, filters velocity and blends idle, walk, jog and run stride profiles. Step length scales with body size and speed; cadence is bounded at 4.5 steps/sec. The gait phase stops with movement, while the saber guard retains an independent clock. Running increases hip excursion, rearward knee flexion, arm counter-swing, elbow bend, torso lean and sway. Existing jump physics and combat parameters are unchanged. The existing skinned foot-height correction remains (not full foot-lock IK); exceptionally fast dashes may still exhibit sliding. The two cape panels now each use 12 bounded spring-damped links with fixed substeps reacting to local horizontal velocity, turning and vertical velocity; the cloth trails behind fast travel and settles when stationary. This is lightweight secondary motion, not collision-resolved cloth simulation. 2174 logic/mock assertions pass; actual gait, cape clipping, animation blending and performance require mobile/WebGL validation.


## v3.8 — Scorched battlefield and cinematic lighting

Player and enemy shots leave persistent blackened terrain decals, with larger marks for plasma and grenades. Held single, dual and staff sabers, enemy sabers and thrown blades sample actual blade paths against cover and floor; consecutive same-face contacts form directional cuts. Marks are instanced in batches of 512 and never age out during a run. Static-world marks survive wave/chapter transitions; marks belonging to temporary chapter structures are hidden when those structures are absent, then shown again if that theme returns. A new run clears all marks. No persistent browser storage or geometry destruction. Floor height uses the existing road layout approximation and cover marks use AABB faces, not arbitrary mesh-level collision. A shared procedural sprite texture provides muzzle, flight and impact smoke with bounded transient budgets (144 live sprites; up to 12 ordinary emissions between updates). Grenades add layered fire, expanding shockwave, lingering smoke, scorched surfaces and transient dynamic lighting; three pooled flash lights also illuminate plasma and saber contacts. All seven chapters have separate key/fill/rim colors, shadow direction, fog and exposure; the crimson stage retains readable contrast. Existing gameplay damage, AI and collision rules unchanged. 2196 logic/mock assertions pass, including simulated persistent batches and reset. Actual WebGL appearance, device performance and Pages deployment remain unverified.


## v3.9 — The Fall of Solaris

Campaign opens with seven simulated seconds of peaceful solarpunk exploration before the first enemy spawn. Boss practice still starts immediately. The 1024×512 spherical sky uses a cached five-octave procedural cloud field, interpolated wave-dependent sky colours, and an enlarged moon that becomes visible later. A 52-tower decorative skyline adds stepped crowns, glass cores, spires, fins and illuminated sign panels; instanced gardens, tree canopies and solar panels fade from the environment as the campaign deteriorates. Permanent world materials progressively darken and neon intensifies, with crimson highlights on wave 51. World texture resolution doubles to 512×512 and compatible secondary UV coordinates support baked ambient occlusion on floors, walls, façades and themed cover. Dynamic directional shadow bounds are focused around the player. Existing collision/navigation geometry, boss mechanics, persistent scorch marks, weapons and difficulty remain unchanged. The seven-second opening and per-wave visual evolution are deliberate design choices; vegetation is decorative, the sky is procedural rather than a photographic skybox, and changes are applied at wave boundaries. 2,319 logic/mock assertions pass. Actual WebGL rendering, mobile frame rate and live Pages deployment remain unverified.


## v4.3 — AURA cinematic voice integration

The 61-wave v4.0 campaign now uses the uploaded Arabella ElevenLabs recordings. Three original ZIP files are retained in the root; the game preloads them, reads local ZIP headers, and turns the 17 classified MP3 entries into reusable audio object URLs. Stored entries work directly; deflated entries require browser DecompressionStream('deflate-raw'). Missing files, unsupported archive compression or rejected audio playback fall back to browser speech synthesis where available, with subtitles retained. The unidentified Part 3 recording is intentionally not played. Spider web and victory use fallback speech until their recordings are positively identified or supplied. Filenames follow the supplied pack labels; spoken content has not been transcribed or independently matched.

Campaign opening is now 23 simulated seconds to accommodate the 22.4-second narration. Boss practice starts immediately. AURA introduces the seven boss encounters, warns about critical health, leap attacks, webs, thrown blades and nearby enemy encirclement, reacts to shadow clones and berserk activation, and narrates boss defeat and campaign conclusion. Routine dialogue uses a 55-second global cooldown and 100-second same-line cooldown; critical warnings have an 8-second shared and 30-second per-line cooldown. Audio is single-channel, with priority queuing or critical interruption. No combat balance changes. 2,369 logic/mock assertions pass; browser ZIP decompression, autoplay policy, actual dialogue alignment and live Pages publication still require device validation.


### v4.2 — AURA voice playback reliability

- Uses 17 named Arabella recordings from the first two uploaded ZIP archives; the unclassified third recording remains in the repository but is not downloaded or played until identified.
- Preloads the intro before enabling Start, with a six-second maximum wait and a speech-synthesis/subtitle fallback. Starts from a fresh player gesture for mobile audio permissions.
- Uses actual MP3 duration metadata when available, avoids cutting off the opening or interrupting imminent attack warnings with lower-priority dialogue, and suppresses generic repeated wave announcements.
- Advances subtitle and dialogue timing during weak-point challenges; suppresses low-health calls during boss defeat cinematics.
- Verified 2,375 deterministic smoke assertions including event mapping and audio wiring. Real-device audio playback still requires browser verification.


### v4.3 — The AURA revelation

- Opening and full-campaign finale feature an animated translucent SVG holographic face with turquoise illumination, blinking eyes, scanlines, a facial wireframe, moving particles and mouth animation driven by the 10 Hz amplitude envelopes extracted from the actual intro and finale recordings.
- On final campaign victory, the 35.87-second recording in Part 3 is provisionally used as the finale. The hologram transitions from turquoise to red between seconds 23 and 28, develops a smile and glitches, and shows the difficulty seal before the score screen. The spoken text and exact laugh onset were not independently transcribed; cue timing is provisional. The finale still completes if audio cannot play.
- Completing a campaign permanently seals the completed difficulty and every lower difficulty in localStorage on the current browser. Next Challenge returns to the menu and selects an eligible higher tier. Completing Expert seals the campaign; Boss Mob and boss practice remain available at all difficulties. Browser storage can be cleared by the player, so the seal is not server-enforced.
- Sky texture resolution rises from 1024×512 to 4096×2048 (16× the texels), with 2048×1024 fallback for devices with smaller texture limits. Doubled cloud field dimensions, six noise octaves, bilinear interpolation and texture filtering reduce pixelated clouds.
- 2,396 deterministic logic/mock assertions pass; real-device rendering, audio, timing, frame rate and actual Pages publication require verification.


### v4.4 — Story mode and Expert combat

Easy now restores full health between waves and recovers 3 HP/s up to 75 HP after six seconds without damage. Regular waves cap at 12 enemies, boss escorts at three (six for Crimson Annihilator), with no escort respawns. Boss health uses a 0.60 multiplier on the Easy base health of 65, special attack tempo is 0.67, incoming damage is scaled by 0.60, shields expose weak points longer, the final core is 35% larger in radius, Reaper reflection is 20%, and venom lasts five ticks. All seven bosses retain signature mechanics. Expert begins with ten enemies, uses base health 175 and boss health multiplier 1.12, special attack tempo 1.30, incoming damage multiplier 1.15, faster reinforcements, shorter vulnerability windows and 40% Reaper reflection. Normal preserves its previous balance; Hard is intermediate. Campaign difficulty seals and unrestricted boss practice remain unchanged. All 2,425 deterministic assertions pass. Actual completion rates, difficulty feel and mobile performance require human playtesting; the balance is an initial design target rather than a proven win rate.


### v4.5 — Cinematic combat effects

Layered additive glow, sparks, brighter muzzle flashes, colored impact bursts, grenade fireballs, plasma illumination and enhanced boss death explosions complement existing smoke and permanent scorch decals. A procedural Web Audio engine provides distinct gun, rifle, plasma, explosion, saber, shield, power, web and hit sounds; distance attenuation, voice ducking, compression and a 14-voice limit reduce overload. Menu combat sound toggle leaves AURA narration unchanged. Visual sprites are capped at 128. No external sound assets or gameplay balance changes. 2,432 deterministic mock/logic assertions passed; actual browser audio quality, WebGL visuals and mobile performance remain unverified.


### v4.6 — Original adaptive cinematic soundtrack

An original procedural Web Audio soundtrack adds seven musical scenes: Solaris, Awakening, Nightfall, Siege, Crimson, Aftermath and Reveal. Harmonic pads, melodic motifs, bass pulses and synthesized percussion evolve with campaign waves and boss encounters; the final reveal shifts to dissonant harmonies. Independent music volume (35% default) and mute controls, AURA dialogue ducking, bounded 48-note polyphony and menu fade-out. No Epidemic Sound recordings or melodies are copied or redistributed. 2,464 deterministic assertions passed; browser audio and subjective musical quality remain unverified.


### v4.7 — Shared finale and global difficulty seals

Final boss victory in Campaign, full Boss Mob or individual final boss practice triggers the identical recorded AURA reveal and seals the completed difficulty and every lower tier across all modes. Expert completion seals all modes; the ending remains replayable from the main menu for any completed tier. Earlier boss victories and defeats do not seal difficulty. The original Part 3 MP3 was extracted and ZIP CRC verified (573,901 bytes) and is served directly at audio/aura/finale.mp3; no browser ZIP decoding is needed for the twist. Playback follows the MP3 timeline and waits for its actual ended event, with explicit tap-to-play recovery and an optional manual continue if audio is unavailable. Prior campaign completions can use Replay Ending without replaying 61 waves. 2477 deterministic assertions passed; real device audio still needs verification.


## v5.0 — New cast, new world

- **Characters:** ordinary robots, Titan Mecha and Aegis Warden are rigged troopers with sculpted plate armour, sealed helmets, motion-captured idle/walk/run/sprint, two-handed weapon grips and a collapse animation. Three kits (light, medium, heavy) share one skeleton. The old meshes stay as invisible hit volumes, so hitboxes and balance are unchanged. The Arachnid gains a carapace, spines and glowing seams.
- **Weapons:** six modelled weapons and first-person arms, with a reload motion.
- **Backgrounds:** nine baked skies (volumetric clouds, terrain, moon, eclipse, aurora, nebula) that also drive sunlight and reflections; new surfaces; a skyline with setbacks, lit windows, signs and flying traffic; street lamps, trees and per-chapter weather.
- **Fixes:** the saber glow shader did not compile (`flat` is reserved in WebGL 2); fallen bodies are capped at 12; the sky is no longer painted pixel by pixel on the main thread.
- Art lives in `art/` as two plug-in scripts. See `art/README.md` for the API and credits.

## v5.1 — Streets and gates

- All 12 road ends now meet a sealed gate in the outer wall, with pylons, warning lights and a name sign. The doors do not open; the pylons are solid cover.
- Roads have pavements, kerbs, lane lines, stop lines, zebra crossings, a central roundabout and marked traffic islands. Markings are cosmetic and live in `art/world.js`.
- Nothing closes a road any more: the west block stands beside its avenue, the east footbridge crosses over its avenue, the two central warehouses moved back, and chapter walls are cut to a road-wide opening (`offRoad`).
- The minimap draws roads at their true width and marks the gates.

## v5.2 — AURA has a human face

- AURA is now a talking 3D human head in the violet engraved-light style of the menu art (`art/aura.js`, about 100 KB of data). Lips follow the loudness of the real recordings and the spelling of the line; she blinks, glances and changes expression, and turns red and hostile in the finale.
- She runs in her own small WebGL canvas that is released when she signs off. The drawn SVG face remains as the fallback.
- Her lines appear as short subtitles, a sentence or two at a time, clear of the thumb controls; the opening title sits below her panel.

## v5.3

- AURA's hologram is more transparent in play, so the arena shows through; eyes and highlights stay bright.

## v5.4

- AURA faces the player and holds eye contact, with a rounder, less stretched head.

## v5.5

- Every game now opens with a short hands-on controls lesson: turn right, turn left, look behind, look up, look ahead, walk, then walk and turn together.
- An animated finger shows each swipe, yellow arrows point the way, and a green light marks where to look or walk. Desktop players get mouse and keyboard wording.
- Enemies and AURA wait until the lesson ends. **Skip** starts the game at once. Agent (RL) watch mode has no lesson.
- The lesson is a stand-alone module, `art/tutorial.js`; without it the game starts as before.

## v5.6

- Hands now close around every weapon. The grip is computed from the finger bones, so the handle runs through the middle of the fist instead of beside it.
- Both hands wrap the pistol; the left hand supports the machine gun's handguard and holds the front grip of the blaster and rail cannon. The saber sits inside the fist in all three modes, and the grenade rests in the palm. Enemy troopers use the same grips.
- Arms reach up from below the frame, so sleeves no longer end in view.

## v5.7

- **Zones.** The campaign is now a journey through eight zones, each with its own street plan. Solaris runs to wave 5 and the Foundry to wave 10; after that every zone ends with its boss. When a zone is cleared, one gate sinks into the ground. Walk through it to enter the next zone.
- Inside a zone the fight moves on: every few waves an arrow, a green light and the map show the next place to go. The wave starts on arrival, or after 40 seconds.
- **Aid bays.** Five per zone, marked with a green cross on the map. Standing on one restores up to 30 health in 5 seconds; an empty bay needs 40 seconds to recharge.
- **Grenades** return one every 14 seconds, whichever weapon is in hand. They now hit for 900 at the centre (bosses lose at most 18% of their health per grenade). A raised shield blocks them.
- **Buildings.** Towers inside the arena have glass fronts with visible rooms, lobbies, setbacks and roof plant, replacing the dark blocks with light bars.
- New module `art/zones.js` holds the route, layouts, aid bays, gate portal and waypoint guide. Without it the game keeps the single-city campaign.

## v5.8

- **Bosses follow the menu artwork.** All seven have new sculpted models: the Titan is a wide, short-legged walker with two huge side blocks; the Serpent has a viper head, fangs and plated body; the Reaper is a full-body eared duelist with two red blades and a torn coat; Omega is a colossal bust with halo rings, spires and a burning core, under a new blue storm sky. The Warden, Arachnid and Annihilator are rebuilt in the same style. Attacks, health and hit volumes keep their rules; Omega's body is wider, so it is easier to hit.
- **The hero.** The player's character now appears in armour with a torn red cape, sword and heavy pistol: a short shot at the start of a campaign and on entering each zone (any press skips it), in the agent's third-person view, and as the first-person gauntlets.
- **Neon city.** About a third of the skyline is dark needle towers with signs in Japanese, Chinese, Korean, English and Spanish, and most street buildings carry blade signs and lit shop fronts.
- New optional modules: `art/bosses.js`, `art/hero.js`, `art/neon.js`. If one or its data is missing, the game keeps the earlier look.

## v5.9

- **Graphics setting** in the menu: Low, High (default) or Ultra, remembered on the device. It sets resolution, shadows, glow, reflections, sign lights, rain and soldier detail. High and Ultra still step down by themselves when the frame rate drops.
- **Soldiers** have new sculpted armour in three kits (scout, trooper, heavy) with lit visors, squad colours and wear. Each has a close and a distant mesh.
- **Wet streets.** Damp ground and puddles mirror the city and its neon; nearby signs light walls, soldiers and the ground. How wet it is depends on the zone, and it rains in Omega's. The wasteland stays dry.
- New optional modules: `art/quality.js`, `art/wet.js`; soldier models are `art/boss/trooper_*.bin`.

## v6.0

- **Watch an agent play.** Pick a pilot in the menu: NOVA (Double DQN), ECHO (DQN) or VEGA (PPO). Each is a small neural network (60 senses, 32 hidden units, 22 actions) that chooses a combat action four times a second. They ship with starting weights trained offline on demonstrations from a hand-written tactician, and keep learning in the browser. Aiming, route-finding, aid-bay visits and gates are planned by code, not learned.
- The agent view has chase, cinema and first-person cameras, 1x/2x/4x speed, target brackets, incoming-shot lines and a live brain diagram. **Take control** at any moment and hand back. Agent runs are not ranked.
- **The lesson covers combat too:** shoot, reload, jetpack, dash, powers, laser saber, slash and guard, with practice drones. Skip a step or skip it all.
- Path-finding, for agents and enemies, now sees thin walls between grid cells. A force pulse beside a grouped projectile no longer stops the game.
- New optional module: `art/agent.js` with `agent-brains.json`; training scripts are `art/tools/agent-*` and `train-agent.py`.
