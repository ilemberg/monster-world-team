# The map picture

`public/map.webp` (big map) and `public/map-small.webp` (corner map) are pictures of the real land,
made once, so that the map costs the game nothing. Make them again after the land changes:

1. `npm run build && npx vite preview --port 4173`
2. `mkdir -p /tmp/bake`
3. `npx esbuild tools/map/heights.ts --bundle --platform=node --format=esm --outfile=/tmp/bake/heights.mjs && node /tmp/bake/heights.mjs /tmp/bake`
4. `node tools/map/bake.mjs /tmp/bake` (needs Playwright; opens the game and looks straight down, piece by piece)
5. `python3 tools/map/paint.py /tmp/bake public` (needs numpy and Pillow; paints water, light and the town)

The numbers in `XS` and `ZS` must be the same in all of these files and in `src/ui/map.ts`.

## The pictures of the parts

Every part of the world (`src/world/areas.ts`) has a picture of its own in `public/areas/<id>.webp`:
`node tools/map/areas.mjs <folder> [id,id]` with the preview running, then copy them from the folder.
`CUT` in it is how high up things are still drawn, `GAIN` makes dark places lighter, `SEA` lists the islands.

## The pictures in the street windows

`node tools/map/windows.mjs` with the preview running goes into one building of every kind and writes
`public/windows.webp` and `src/world/windowTiles.ts` (which picture is which room). Make them again when a
room in `src/world/inside/` changes how it looks, or when a building gets a new name.

## The pictures behind the magic rings

`node tools/map/portals.mjs <folder> <name>=<eye x,y,z>,<looks at x,y,z>,<field of view>` with the preview running
makes the square pictures of `public/portals` (`LANDS` in `src/world/missions/portal.ts`).

If Playwright is installed globally: `PLAYWRIGHT=$(npm root -g)/playwright/index.js` in front of the `node` commands. A new place outside the city that is hidden when far away needs its name in the list in `bake.mjs`.
