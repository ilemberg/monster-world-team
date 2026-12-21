# Monster World

Educational 3D browser game for Logan (8, math track) and Caleb (6, reading track).
The plan lives in the "Monster world game plan" doc: https://claude.ai/artifact/XcPnaVpGAZ1kJvqNigwUpR

## How we work
- Built step by step with ilya; assumptions change often. Change only what is asked.
- No optional ideas: scope something in or out, never "maybe".
- Music: ilya's own ilzworld tracks (he asked 2026-12-21), in `public/music` as Opus files listed in `tracks.json`, shuffled, quieter in games, M toggles (`src/audio/music.ts`). No sound effects yet. Chrome's built-in voice is allowed for the reading track.
- Target: Chrome on a powerful PC, 60 fps at 1080p. Keyboard + mouse or a PS3-style gamepad.
- Camera follows on its own, and the player can also turn it (mouse drag / right stick) and zoom (wheel / L1 R1); ilya asked for this 2026-12-21.

## Stack
Three.js + TypeScript + Rapier (`@dimforge/rapier3d-compat`), built with Vite. Static site, deployed to Vercel.
`preview-video/` holds the code that rendered the concept videos (reference only). Its world, crowd and character rig are copied into `src/world/v2/` and used live by `src/world/monsterCity.ts`.

Play keys: E / Enter (or the pad's action button) uses the nearest thing: doors, cars, chairs, lights, things to pick up and throw. In a car: 1-4 or the d-pad for lights, wipers, honk, bounce; Space also honks.
Learning (plan wave 1 and 2 basics): on first load "Who's playing?" picks Logan (math) or Caleb (reading); the badge top left switches. E near a street monster starts its game (`src/learn/duel.ts`: pie duel with a pie, water balloon, slime or sneeze each round; race on the sidewalk; balloon pop; or Magic spell, where your pet's zap turns the monster tiny, giant, a pancake and so on; 5 right answers wins, 6 questions at most). Quit (the top bar button, Esc, the pad's Start) ends a game and keeps the coins won so far. Monsters talk in their own voice (`src/audio/voice.ts`, the most natural Chrome voice on the PC). About 1 in 3 right answers brings a surprise (gold coins, rainbow, fireworks, candy rain, pet backflip; at least one per game); glowing effects are in `src/fx/sparkles.ts`: questions come from `src/learn/engine.ts` (placement, spacing, mastery; saved per kid in localStorage `mw.profile.<name>`) and `src/learn/skills.ts` (both ladders). Screens are in `src/ui/learnUi.ts`. H or the pad's help button gives a hint, then a worked example. Shift+P opens the hidden parent progress screen. Coins buy hats, glasses and colours (`src/actors/outfit.ts`) at the plaza market stall or any shop's till. Street windows beside each door show a photo of that building's real room (`src/world/windows.ts`, taken on the fly near the player). Pets (`src/actors/pet.ts`, care in `src/learn/care.ts`): each kid picks Caleb, Logan or Emma once; the baby rides in the backpack, does the moves in games, and grows into a follower at 20 xp (win +3, each of feed/wash/nap +1 once per game); P or the pad's Start opens care; care gives a super move in the next game. Tests: set `localStorage['mw.who']` and a profile with `pet` before load to skip both pickers; `game.duel.cur` is the question on screen.
Sky train (`src/world/train.ts`): one big loop: up the boulevard's east side, round the plaza (stations Plaza West, Plaza East), down the west side (Park), west along the park street (z 129.6 out, 134.4 back) to the wild lands (stations Mountains, Jungle) and back. Its height follows the ground out in the wild (smoothed); it runs faster there. E at a station's glass lift rides up, waits for the train, walks in and sits; E at a stop gets off and rides the lift down. Monsters ride in the seats. The player is moved with `player.carry` (standing) or `player.seat` while on it. The water shaders (`src/world/v2/water.js`) take a half-size mirror picture of the city each frame (`monsterCity.ts`, the fountain basin near the plaza, else the river). A small bird flock follows the child low (`life.js`, `near: true`).
Silly monsters: every few seconds each street monster toots (green puff, nearby ones jump, the nearest says a line), dances, wobbles, flops over or bounces (`crowd.ts` `silly`). Rain (`src/world/weather.ts`): showers come and go, R starts or stops one; puddles splash, monsters get umbrellas, a rainbow after. Station platforms are walkable (colliders); E at the lift goes up or down, E by the door gets on when the train is in. Boo the helper ghost (`src/actors/ghost.ts`) pops in every minute or so, says an idea and how to do it (which button), shows a glowing arrow on the ground and one over the place, leads the way, then says bye and vanishes; it never does anything for the child. Esc (pad Start) sends Boo away at once; B turns Boo on or off (saved per PC in `mw.boo`).
On the train you can stand up (push the stick) and walk about the first car (roof comes off so the camera looks in from above); E talks to a nearby rider monster (each has a name and voice), E by a free seat sits down, E gets off at a stop.
Wild lands west of the city (x -1400..-228, z -1000..900): `src/world/terrain.ts` is the height grid (`heightAt`, `slopeAt`, the train's valley via `routeDist`), jungle to the south-west, snowy mountains to the north-west; `src/world/wild.ts` has the flora (instanced), bouncy mushrooms (land on one: boing), animals (Fluffalo, Hopperoo, Snailcorn, Swoopbeak: E pets, then E again rides or flies; riding uses `player.mount`, flying is `flight` in main.ts: left/right turn, up/down climb or dive, Space flaps, Shift fast, E lands) and plant monsters (snapdragons to tickle, peekaboo bushes, candy pods to shake, mushrooms that run away). Some animals live right at the city's west edge.
Airport east of the city (`src/world/airport.ts`, x 236..470, z -470..24; road from the east street): a terminal you walk through, the Monster Air jet at the gate (E at the stairs boards; it leaves once you sit, flies a sightseeing loop over the mountains, jungle and city, lands and taxis back; E gets off) and three little planes (E flies: hold up to roll faster, it lifts off by itself at speed, then it flies like the bird; Space boosts, E lands anywhere, E gets out once stopped). Planes share `flight` in main.ts with the bird.
Rooms are built on entry far from the city (`src/world/interiors.ts`, origin 4000,0,4000) and drawn instead of the city; cars are in `src/world/cars.ts`. Tests: set `window.__noLoop = true` before load and call `game.sim()` / `game.draw()`.

Debug keys: ` readout · T skip 2 min of the day · Q ambient occlusion on/off · G gamepad setup. `?q=fast` turns AO off at load.

## Layout
- `src/engine` rendering, input, physics, camera
- `src/world` areas
- `src/actors` player, pets, monsters
- `src/ui`, `src/debug` (press ` for the debug readout)

## Commands
`npm run dev` · `npm run build` · `npm run typecheck`
