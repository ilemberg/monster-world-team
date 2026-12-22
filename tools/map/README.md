# The map picture

`public/map.webp` (big map) and `public/map-small.webp` (corner map) are pictures of the real land,
made once, so that the map costs the game nothing. Make them again after the land changes:

1. `npm run build && npx vite preview --port 4173`
2. `mkdir -p /tmp/bake`
3. `npx esbuild tools/map/heights.ts --bundle --platform=node --format=esm --outfile=/tmp/bake/heights.mjs && node /tmp/bake/heights.mjs /tmp/bake`
4. `node tools/map/bake.mjs /tmp/bake` (needs Playwright; opens the game and looks straight down, piece by piece)
5. `python3 tools/map/paint.py /tmp/bake public` (needs numpy and Pillow; paints water, light and the town)

The numbers in `XS` and `ZS` must be the same in all of these files and in `src/ui/map.ts`.
