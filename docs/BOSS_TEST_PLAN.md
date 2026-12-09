# Boss encounter acceptance tests

Use the hosted game and select **Boss Mob → Wave N only (practice)**. Each encounter includes escorts. Practice scores must not modify either ranked record. Test all difficulties; Normal is the baseline. Tests below are manual acceptance criteria, not claims that browser tests have passed.

| Encounter | Verify |
|---|---|
| Wave 10 — Titan Mecha | Large armoured body, visible cannon, aim at current player location across the entire arena with line of sight, plasma impact, shockwave telegraph, multiple hits required. |
| Wave 20 — Serpent Colossus | Distinct head plus 13 segments, movement chain follows head, rapid pursuit, 1.2-second 15-unit/s charge followed by 10 seconds of slower 3.2-unit/s pursuit, visible opening and snapping jaw with metallic teeth, 32 HP Normal bite damage only on closure within range, dodge/shield counterplay, body collision hurts player, gunfire and reflected projectile impacts on body do not lower HP; head impacts do. Test melee, force and splash only when head is in their effective range. |
| Wave 30 — Aegis Warden | Vulnerable for 5 seconds, shielded for 3.2 seconds, visible sphere and HUD state, no damage from bullets, saber, reflected projectiles, splash, force or knockback impacts while shielded; damage resumes when vulnerable. |
| Wave 40 — Sith Reaper | Two visible red sabers, melee windup and dual animation, high jumps and dashes, force charge then push, no push through cover or active player shield. |
| Wave 50 — Omega Godframe | Four separate weapon arms, cannon projectiles, independent rapid machine-gun and plasma fire even during other actions, saber attack, visible tether on wall and player, wall traversal/hang, player pull, shield and dash counterplay, collision-safe movement, faster attack cadence under 35% HP. |

## Cross-cutting tests

- Boss projectile aim: stand still, confirm projectile aims at current position. Move after firing, confirm it can miss. Test from opposite ends of the arena and behind solid cover. Boss ranged fire has no artificial distance limit.
- Campaign and Boss Mob: each boss wave has escorts (3–7). Kill escorts while the boss survives: each respawns after about 2.5 seconds and replacement kills award no points. Kill the boss: pending respawns cancel immediately; existing escorts surrender and flee automatically.
- Boss Mob: clear all five encounters in order; verify recovery between fights and victory after wave 50. No sixth stage.
- Practice: test all five from the start menu, verify score records unchanged.
- Verify player can switch weapons, boost, guard, dash and use powers during all fights.
- Check shots, plasma splash, grapples and knockbacks against cover.
- Test mobile portrait and landscape on a physical device; confirm controls do not overlap and FPS remains acceptable.
- Repeat deaths/restarts and confirm no stale shield, tether, particle effects or input state.
- Test final campaign victory and local score persistence after refresh.

## Saber duel acceptance checks (v1.6)

Run against ordinary saber enemies, Sith Reaper and Omega Godframe:

- Fire pistol and machine gun: enemy guard should frequently return projectiles towards the player. Dodge, use cover or parry again. Returned projectiles must not be permanently invulnerable to further parries.
- Fire Heavy Blaster: successful enemy parries shatter the bolt, without splash damage or a returned projectile.
- Approach with player saber unguarded: enemy attacks should inflict damage at melee range.
- Hold GUARD or time a slash as the enemy attacks: verify clash sparks, flash, feedback, guard-energy cost and no damage to the player.
- Strike when the enemy is recovering from repeated blocks: verify the enemy can take damage; no permanent immunity.
- Check all four attack poses on a normal duelist and both boss rigs, including both Sith blades and Omega's saber arm.
- Verify cover blocks melee; player spherical shield also protects against melee.
- Test prolonged return-shot volleys and confirm they end at the configured cap.

## Saber progression and Berserk acceptance checks (v1.7)

- Clear wave 10: dual sabers unlock at wave 11 (or the next Boss Mob encounter). Clear wave 20: staff unlocks at wave 21. Practice wave 20 has dual sabers; wave 30 onward has staff. Cycle the unlocked styles using C / style button.
- Test both visible blades and the fourth combo's inward scissor strike at close range; a defeated humanoid robot's head should detach and tumble as a mechanical part.
- Test upgraded guard radius, lower drain, staff spin and protection against enemy attacks.
- Face a nearby wall with upgraded saber, hold GUARD + BOOST, check controlled climb with collision limits and guard consumption; release to descend.
- Throw each style with T / THROW; spinning outbound and return legs can damage enemies once each, respect cover, and restore held model on return. Attempt switching weapon, jumping, slashing and power activation while away; all must remain locked. Test obstructed return, death and restart.
- Deal 399 actual damage then one more: Berserk activates for seven seconds. Confirm red tint, 1.5x outgoing damage, 0.6x incoming damage, 1.35x movement and 0.65x enemy/projectile speed. Test refresh after another 400 HP, carryover, and blocked/overkill damage exclusion.
- Check all new buttons and the Berserk HUD on physical mobile devices.

## Arsenal evolution acceptance checks (v1.8)

- On waves 10 and 30, guard and slash against boss plasma; check destruction flash and no returned projectile. Verify Force Push destroys rather than reflects these blasts. Other reflectable shots must still return.
- Wave 5: grenades unavailable. Wave 6: unlock and select with weapon cycle/key 6; verify arcing flight, collision/fuse, orange blast, splash damage and cover occlusion.
- Wave 20: cannon unavailable. Wave 21: unlock and select with weapon cycle/key 5; verify distinct violet weapon model, fast bolt, heavy impact and reload.
- Compare damage, fire interval, projectile speed, reload and visual effects across MK I–V. Verify saber cadence, throw damage, guard range and damage against armoured enemies scale.
- Test all weapon changes and unlocks in campaign, Boss Mob and practice. Confirm locked weapons cannot be selected or cycled to.
- Verify existing boss immunity, saber parries, throw restrictions, reinforcements and Berserk still work.

## Open city acceptance checks (v1.9)

- Walk beyond each of the original four boundaries into the connected districts. The new outer boundaries remain solid at approximately ±119 units.
- Explore all five named areas and verify minimap location, heading, enemy markers and district label.
- Enter buildings through doors, use boost to reach low roofs and the cargo catwalk, and test movement and projectile collision.
- Lure enemies around buildings and between districts; test ordinary and large enemy navigation, jumping and dashing. Verify nearby reinforcement spawning and that no enemies spawn inside buildings' solid walls.
- Test every boss outside the central arena, including the serpent's body movement and Omega's grapple onto nearby solid structures.
- Verify projectile travel beyond the old map boundaries and boss targeting across the enlarged area.
- Profile mobile frame rate and visual readability; confirm minimap does not overlap controls or vital HUD elements.

## Evolving campaign and boss defeat (v2.0)

- Enter each boss practice encounter: verify its distinct themed district, buildings, ground, lighting and fog. Explore surrounding city and check collision/navigation in new structures.
- Clear chapter transitions and confirm themed geometry is replaced, player relocates safely, and regular waves subtly change atmosphere.
- Observe the serpent charging for 1.2 seconds, then moving slowly for approximately 10 seconds. Test the timing without Berserk or bullet time, which slow enemies.
- Check Normal Sith/Omega health (3,000/3,500), slower chase and attack cycles, longer saber windup and weaker force effects.
- Defeat each boss: camera focuses on mechanical shutdown for 2.8 seconds, combat pauses, projectiles disappear, player position remains intact, and the boss is scored once.
- Watch surviving escorts drop weapons, raise arms and flee; no further attacks or reinforcements, no need to kill them. Verify automatic progression after their retreat.
- Test quitting during cinematic, new game restart, boss practice completion, Boss Mob next encounter and wave 50 victory.

## Force mastery acceptance checks (v2.1)

- Charge Berserk three times (1,200 actual HP damage total); ULT becomes usable during Berserk. Activate with X or ULT. Verify charge carryover, consumption, and no charge spent on shielded nearby Aegis.
- Saber within six units of visible boss: swipe five distinct markers during five seconds, check duplicate hits do not count, partial damage and exact 50% max-HP perfect finisher. Test each boss, particularly head-only serpent, resize, touch and keyboard.
- Ranged or distant saber ultimate: verify four seconds of frozen enemies and hostile projectiles, continued player actions, no enemy parries, distinct weapon bonuses, intact cover and Aegis immunity, and normal time restored.
- Aim GRAB at small, heavy and boss robots: compare lift, hold duration, throw distance and damage. Check shield immunity, serpent ground-only movement, cover, cooldown, manual/automatic throw and no lingering held units after death/restart.
- Verify strengthened Force Push, wall collision damage and smaller displacement for large robots.
- Test on a real mobile device; the mock suite does not validate WebGL rendering, touch gesture quality, performance or balance.

## Sith reflection rate (v2.2)

- In wave 40 practice, test pistol and machine gun against Sith Reaper. Approximately 35% of eligible conventional impacts should be redirected towards the player; the automated test checks exactly 70 out of 200.
- Check that heavy plasma is destroyed rather than returned, and that ultimate stasis, Force Grab and saber-clash openings still prevent reflection.

## Automated logic smoke checks

Run `node tests/boss-smoke.test.cjs`. The suite reads the HTML directly, parses the inline script and checks the boss roster, escorts, head-only hit rules, shield phase and damage immunity, force push and the presence of Omega's four weapon states, unlimited boss firing distance, bite-cycle damage, and escort reinforcement lifecycle. It uses minimal mock vectors, not WebGL. Visuals, animation timing on hardware and complete gameplay are outside its coverage.


## Crimson Siege acceptance tests (v2.4)

- Complete wave 50 in Campaign and Boss Mob: wave 51 must begin, not victory. Check individual wave-51 practice. Verify victory after the sixth boss death and escort retreat.
- Verify all-red atmosphere, massive stationary model, five tracking turret assemblies, 24 initial escorts and continuous 1.8-second reinforcements. Confirm collision and navigable cover, including spawn clearance.
- Hit the fortress armour with all weapons: no health loss. Aim directly at the glowing core: damage only while shield is down. Verify core-only saber, thrown saber and ultimate targeting; no splash/Force bypass. Shield cycles 7s open, 3.5s closed (hostile simulation time).
- Observe rapid bolts, heavy plasma, homing missiles and paired long-range non-returning swords. Check cover, guarding, shield, Force Push, stasis and phase acceleration. Confirm no projectiles remain after cinematic starts. Check frame rate on mobile.
- In wave 40, keep 5–35 units away: observe two sabers fly out, spin and return; dodge or guard both legs. Confirm no melee/parry until blades reappear. Verify 35% quota resumes when armed.
- Observe Reaper lifting an escort and throwing it towards player; check shield, collision, cover, impact damage and cleanup after boss death. Confirm no held or thrown escort can remain stuck after boss defeat.
- Verify wave-51 destruction cinematic (4.5 seconds), score once, no more reinforcements, and automatic escort retreat.


## Boss art overhaul (v2.6)

- Select each of the six practice encounters and compare the silhouette and palette against the menu art. Check animated walker legs, snake jaw and scales, Aegis shield, Reaper cape and blades, Omega's four weapons/halo and siege turret/core assembly.
- Verify projectile origins, weapon throw visibility/return, cinematic collapse, vulnerable serpent head and Annihilator core. Cosmetic trim is excluded from hit testing; check that main combat surfaces remain visually identifiable.
- Test frame rate, visibility under every chapter's lighting and resource cleanup after repeated restarts. The new mock object-construction suite does not validate visual output or GPU performance.


## Sculpted boss silhouettes (v2.7)

- Practice wave 20 and inspect the skull from front, side and rear: elongated tapered snout, pronounced brow, red eyes, swept fins and narrowing neck. Confirm the jaw opens/closes naturally and tooth rows do not visibly intersect at rest; inspect body seams and tapered sections while turning/dashing.
- Shoot skull and jaw from several angles; confirm damage, body immunity and no change to bite timing. Check the new head mesh and its non-raycast fin trim are visually distinguishable.
- Inspect all six silhouettes and shading under their chapter lighting; compare against menu art, verify moving parts and death sequences. Profile on mobile; mock construction and topology checks do not measure GPU load.


## Textured serpent and cinematic renderer (v2.8)

- Before uploading the optional skin, open wave 20 practice. The procedural fallback must show armour panels, fine grain and red emissive seams. Verify the skull and body are not black under the new probe and there is no visible debug grid.
- Upload `serpent-skin.png` at repository root; reload after GitHub Pages deployment. The generated artwork must wrap around the actual meshes, with no blank surface or hard UV seam. Inspect front, side and underside, as well as the animated jaw. Confirm the red portions glow and the bump map provides subtle surface detail.
- Check the elevated head and curved neck during recovery, lower head during charge and bite, head-only damage and death animation. Verify the existing 1.2-second charge/10-second recovery and bite range remain unchanged.
- Test all other bosses, player weapon overlay, fog, shadows, plasma, HUD and camera transitions under ACES/sRGB lighting. Monitor mobile FPS, visual clarity and pixel ratio adaptation. Mock tests do not execute WebGL.


## Signature boss encounters (v2.9)

- Check the top-centred boss name, HP, damage trail, phase bands, shield colour and attack warning in portrait and landscape; make sure controls, minimap and other HUD elements are unobscured. Check damage updates during stasis and hide on death cinematic.
- Titan: receive direct plasma, nearby splash and shockwave hits, verify red vignette, darker blurred view, 55% horizontal mobility and recovery after 1–3 seconds. Block attacks and confirm no concussion. Repeated hits must not stack duration.
- Serpent: dodge green spit or use cover, shield or saber. On a hit, count exactly ten one-HP ticks in ten active gameplay seconds, verify reapplication refresh, no upfront damage, poison HUD and cleanup on restart.
- Aegis: observe one-second warning, three-second rolling sphere with shield off, contact attack, projectile damage during the roll, collision with buildings and restoration to humanoid rig. Verify death during rolling and no hidden humanoid ray hits during the roll.
- Reaper: wait 120 active gameplay seconds, verify one translucent clone with weaker attacks and independent health; check 30-second timeout, early kill, no duplicate boss bar/score/respawn and immediate cleanup on boss victory.
- Omega: leave the fixed orbital warning zone before impact; compare remaining inside, overhead cover and shield. Check slow time and stasis.
- Annihilator: observe warning and nine-shot fan alongside normal barrage; verify cover and projectile limits. Profile mobile performance.


## World art overhaul (v3.0)

- Load the game in portrait and landscape; check startup, procedural textures, floor panels and roughness, wall UV density, illuminated skyline, sky gradient and moon. Look for texture seams, excessively dark metal, stretched UVs and z-fighting.
- Explore all districts, including city edges. Check soft contact shadows and moving directional shadow coverage, confirm decorative geometry does not obstruct navigation, bullets, or force abilities.
- Inspect each of the six player weapons in the separate camera render layer; confirm textured materials remain lit, muzzle origin and crosshair alignment are unchanged, and saber glow, throws, guard and weapon switching remain functional.
- Inspect standard enemies and all six bosses. Check armour texture, flashes, animated joints, serpent custom skin, Aegis rolling sphere, clone transparency, death and retreat. Verify soft shadow planes are not hit by raycasts.
- Monitor frame rate and memory during wave 51 and repeated restarts; verify shared maps remain available after enemies and weapon materials are disposed. Compare adaptive render resolution on desktop and lower-end phones. No full-screen bloom is present; glow is local.
