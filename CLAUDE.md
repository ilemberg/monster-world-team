# Monster World

Educational 3D browser game for Logan (8, math track) and Caleb (6, reading track).
The plan lives in the "Monster world game plan" doc: https://claude.ai/artifact/XcPnaVpGAZ1kJvqNigwUpR

## How we work
- Built step by step with ilya; assumptions change often. Change only what is asked.
- No optional ideas: scope something in or out, never "maybe".
- No music or sound effects for now. Chrome's built-in voice is allowed for the reading track.
- Target: Chrome on a powerful PC, 60 fps at 1080p. Keyboard + mouse or a PS3-style gamepad.
- Camera follows on its own, and the player can also turn it (mouse drag / right stick) and zoom (wheel / L1 R1); ilya asked for this 2026-12-21.

## Stack
Three.js + TypeScript + Rapier (`@dimforge/rapier3d-compat`), built with Vite. Static site, deployed to Vercel.
`preview-video/` holds the code that rendered the concept videos (reference only). Its world, crowd and character rig are copied into `src/world/v2/` and used live by `src/world/monsterCity.ts`.

Play keys: E / Enter (or the pad's action button) uses the nearest thing: doors, cars, chairs, lights, things to pick up and throw. In a car: 1-4 or the d-pad for lights, wipers, honk, bounce; Space also honks.
Rooms are built on entry far from the city (`src/world/interiors.ts`, origin 4000,0,4000) and drawn instead of the city; cars are in `src/world/cars.ts`. Tests: set `window.__noLoop = true` before load and call `game.sim()` / `game.draw()`.

Debug keys: ` readout · T skip 2 min of the day · Q ambient occlusion on/off · G gamepad setup. `?q=fast` turns AO off at load.

## Layout
- `src/engine` rendering, input, physics, camera
- `src/world` areas
- `src/actors` player, pets, monsters
- `src/ui`, `src/debug` (press ` for the debug readout)

## Commands
`npm run dev` · `npm run build` · `npm run typecheck`
