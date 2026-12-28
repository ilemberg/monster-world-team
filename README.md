# Monster World Teams

**A 3D open world that runs in a browser tab, where two kids at different learning levels play the same game at the same time.** One practices multiplication, the other is learning to read. Neither waits for the other.

![A 45-meter dinosaur wading through the sea off Dinosaur Island](docs/images/hero.jpg)

I built it for my own two kids. The first commit was on December 21, 2026. Seven days later it had 12 story missions, 16 mini adventures and shared-world multiplayer, in about 70,000 lines of code.

I made it by directing a team of AI coding agents. [How that worked](#how-it-was-built) may interest you as much as the game.

`TypeScript` · `Three.js` · `Rapier physics` · `WebRTC` · `Supabase` · `ONNX Runtime Web` · `Vite`

> **Desktop computers only.** The game does not work on phones or tablets. See [what you need to play](#what-you-need-to-play).
>
> **Work in progress.** We have not yet tested and played through all the missions ourselves, so expect some bugs.

## If you have two minutes

- **Peer-to-peer multiplayer with no game server.** Two browsers keep one world in step over WebRTC. Supabase introduces them, stores saves and relays messages when a direct line fails.
- **Roller coasters that stay in sync without being sent.** Each browser works out the same ride from a shared clock. Only a rider's actions cross the network.
- **Natural voices made on the player's own computer.** An 82M-parameter speech model runs in a web worker, so any new line of dialogue can be spoken without a recording or a cloud call.
- **A learning engine under the fun.** 423 skills and topics, spaced review over days, and questions that adapt to each child.

## What it looks like

| | |
|:---:|:---:|
| ![Volcano coaster](docs/images/coaster.jpg)<br>A coaster that launches out of a volcano | ![Riding a giant robot over the city](docs/images/robot-ride.jpg)<br>A skyscraper that turns into a robot you ride |
| ![Dinosaur race](docs/images/dino-race.jpg)<br>Racing each other on dinosaurs | ![Robot battle](docs/images/robot-battle.jpg)<br>Robot battles where only the armor falls off |
| ![The city as a coloring book](docs/images/coloring-book.jpg)<br>The final mission turns the world into a coloring book, using one full-screen shader | ![Coaster diving past a shark](docs/images/manta-dive.jpg)<br>A coaster that dives through a shipwreck |

There is also a city with a door on every building, a sky train, space travel, an underground kingdom, a zoo, and islands for robots, giants, books and racing.

## The hard parts

### One world, two browsers, no server in charge

```mermaid
flowchart LR
  A["Browser A<br/>runs its own player"] <-->|"WebRTC, reliable channel<br/>events and shared state"| B["Browser B<br/>runs its own player"]
  A <-->|"WebRTC, unreliable channel<br/>poses, 16 per second"| B
  A -.->|"introductions, relay, saves"| S[("Supabase")]
  B -.-> S
```

Each browser is the authority on its own player. For everything else, the design question was how little needs to be sent:

| What is shared | How it stays the same |
|---|---|
| A player's body | 74 bytes for position and every joint, or 94 bytes in a vehicle. That is about 1.5 KB per second at most. ([`pose.ts`](src/net/pose.ts)) |
| Rides | Fixed 1/60 s steps counted from a shared clock. Boarding or pressing a button sends the ride's new state. ([`together.ts`](src/world/park/together.ts)) |
| Matches and board games | The first player to sit down hosts. If they leave, the other browser continues from the last shared state. ([`table.ts`](src/net/table.ts)) |
| Things only one player can hold | The earliest claim wins, and a late claimer is told. ([`team.ts`](src/net/team.ts)) |
| Random events | Both browsers derive the same "random" numbers from the same text seed. ([`story.ts`](src/net/story.ts)) |

![The same roller coaster at the same moment in two browsers](docs/images/same-ride-two-browsers.jpg)
*The same ride at the same moment, seen from both browsers.*

### Two levels, one game

Turn-taking is dull for whoever is waiting. In a team duel, both children get a question at their own level at the same moment, and their right answers add up. Missions split jobs the same way, and stop waiting if one child wanders off.

![The same monster in two browsers: one player gets a multiplication question, the other a rhyme](docs/images/two-levels-one-duel.jpg)
*One monster, two browsers. The left player gets 8 × 4, the right player gets rhymes.*

The [learning engine](src/learn/engine.ts) decides what comes next. A missed question returns within a few turns. A skill counts as learned only after right answers on three or four separate days, and is checked again a month later. New material pauses when a child is struggling. The reading track never asks for a word that uses a letter the child has not met.

### Private worlds in a public repo

Each family picks a name and a password, and gets a world of its own. There are no email addresses or accounts. Since anyone can read this code, it must not contain anything that opens a family's world:

- The browser never sends the password, only a [proof derived from it](src/net/family.ts) with PBKDF2.
- [Postgres functions](supabase/migrations/20261228165525_families.sql) check that proof, limit wrong guesses and release the family's random secret only when it matches.
- Saves are encrypted in the browser with AES-GCM, using a key made from that secret. Row-level security keeps families apart in the database.

### Smooth before pretty

A stutter ruins a game faster than a plain texture does, so performance shaped the architecture:

- Shaders and geometry are [prepared behind the loading screen](src/engine/warm.ts), not when a player first sees them.
- [Distance culling](src/engine/cull.ts) swaps far monsters for single-mesh stand-ins and drops tiny parts from shadows and reflections.
- [Resolution scaling](src/engine/quality.ts) times the graphics card directly. It lowers sharpness only when the card is the bottleneck, because fewer pixels cannot fix a busy processor.
- [Pathfinding](src/engine/walkway.ts) spreads its search over many frames.

### Speech and sound without recordings

[Kokoro](https://github.com/hexgrad/kokoro), an open speech model, runs through ONNX Runtime in a [worker](src/audio/speech/worker.ts) on the processor, so it never competes with rendering. Common words and stories are generated ahead of time. The sound effects are [synthesized by a script](tools/sound/make.mjs). The soundtrack is 22 of my own songs, released as ilzworld.

## How it was built

I set the product direction, the priorities and the limits, tried the builds, and decided what to fix, cut or change. AI agents (Claude Code) wrote the code. The commit history shows this openly.

What made it work was mostly engineering management:

- **Foundation first, then parallel work.** One agent built the multiplayer core. Others then worked at the same time on separate features, each with its own folder and small pull requests.
- **Written context.** A living guide in the repo records every system, rule and past mistake, so a new agent starts with what the last one learned.
- **Clear priorities.** "Smoothness comes first" settled many arguments before they started.
- **Agents that test by playing.** Scripts ran two copies of the game side by side, with bots playing through missions and leaving halfway. Separate review passes covered gameplay, learning and performance.

The change from a single-player game to a shared world landed in one day, across 40 pull requests.

## What I would improve next

- **Play every mission through.** Bots have run the missions, but we have not yet tested and played all of them ourselves.
- **Measure frame rate on more hardware.** The target is 60 fps at 1080p on a strong PC. I have not benchmarked a range of machines, so I do not claim it.
- **Bring the tests into the repo.** The two-browser test scripts live outside it today, and there is no CI yet.
- **Split up `main.ts`.** At nearly 2,800 lines it does too much of the wiring.
- **Fix the edge cases from the last playtest.** For example, two invitations sent at the same instant cancel each other.

## What you need to play

**Phones and tablets are not supported.** There are no touch controls for moving around, and the world needs more memory than most phones give a browser tab. In a test of an earlier build, it used about 2 GB of memory plus nearly 3 GB of graphics memory.

| | Recommended |
|---|---|
| Computer | Desktop or gaming laptop |
| Browser | Current desktop version of Chrome |
| Processor | Recent and fast, 8 cores or more. This matters most, because the processor is usually the limit |
| Graphics | Dedicated card with 8 GB of memory or more |
| Memory | 16 GB for one player, 32 GB for two games on one computer |
| Screen | 1080p or larger |
| Controls | Keyboard and mouse, or a PlayStation or Xbox controller |

These are recommendations, not tested minimums. Development and play happen on a high-end PC with an RTX 4080 Super and 64 GB of memory. For two players, two computers are the smoother choice.

## Run it

You need Node 22.12 or newer and a computer like the one [described above](#what-you-need-to-play). A full clone is close to 300 MB because the voice model and music are included.

```bash
git clone https://github.com/ilemberg/monster-world-team.git
cd monster-world-team
npm ci
npm run dev
```

Open the address it prints. On `localhost` the game runs offline as a single player, with no family or password needed. Use WASD or a controller to move and E to interact.

`npm run typecheck` and `npm run build` check and build the project.

| Folder | What is in it |
|---|---|
| [`src/net`](src/net) | Multiplayer: connection, shared state, matches, stories for two |
| [`src/learn`](src/learn) | Learning engine, skills, stories, saved games |
| [`src/engine`](src/engine) | Input, camera, physics, culling, quality scaling, pathfinding |
| [`src/world`](src/world) | Every place, ride, game and mission |
| [`src/audio`](src/audio) | Voices, music, sound effects |
| [`tools`](tools) | Scripts that make the maps, sounds and voice packs |

## About me

I'm [Ilya Lemberg](https://github.com/ilemberg), an engineering leader with 15+ years of scaling SaaS platforms and launching AI-powered software and hardware products. If you want to talk about building real products with AI agents, open an issue or reach me through my GitHub profile.
