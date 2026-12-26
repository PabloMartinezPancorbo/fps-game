# FPS Arena art kit

Three plug-in scripts and their baked data. They only draw: collision, hit tests, damage and navigation stay in the game file, and the game falls back to its built-in graphics if anything here fails to load.

- `cast.js` (`ArenaCast`): armoured troopers, shared guns, first-person arms. API: `load`, `dress`, `animate`, `fall`, `popHelmet`, `dressWeapon`, `poseArms`.
- `world.js` (`ArenaWorld`): skies, reflections, surfaces, skyline, street dressing, weather. API: `surfaces`, `apply`, `update`.
- `aura.js` (`ArenaAura`): the talking holographic head. API: `load`, `show(parent, options)`, then `view.update`, `view.dispose`.
- `aura/`, `cast.glb`, `guns.glb`, `sky/`, `surf/`: baked data. `tools/` holds the scripts that made them (paths are from the original workspace; body scans come from the Rocketbox repository).

## Credits

- Body mesh, skeleton and motion capture: Microsoft Rocketbox, MIT, licence below. Retextured; insignia removed or covered. AURA's head is adapted from the same library.
- Armour, helmets, guns, skies, surfaces, skyline and signs are original. The brands on the billboards are invented.
- `bosses.js` with `boss/`: sculpted boss models and worn-metal material. `hero.js`: the player's body, gear and hero shot. `neon.js` with `neon.webp`: signs and needle towers. Bake scripts are in `tools/bosses/`.
- `agent.js` with `agent-brains.json`: the AI pilots and their starting weights. To retrain, run `tools/agent-sim.cjs` with `tools/agent-teacher.js` to record play, then `tools/train-agent.py`.
- The hero's head and base hair are adapted from Rocketbox (MIT); armour, bosses, gear and signs are original. Sign lettering is drawn with Noto Sans CJK (SIL Open Font License 1.1).

## Microsoft Rocketbox licence

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
