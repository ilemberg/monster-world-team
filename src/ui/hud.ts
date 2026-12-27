// On-screen bits for using things: the floating "press E" label over the nearest
// thing you can use, the black fade through doors, and the car's button panel.
import * as THREE from 'three';
import type { Input } from '../engine/input';

const css = `
#use { position: fixed; left: 0; top: 0; transform: translate(-50%, -100%); pointer-events: none; display: none;
  font: 600 22px Fredoka, system-ui, sans-serif; color: #23305a; background: #fffbef; border-radius: 18px; padding: 6px 14px 6px 8px;
  box-shadow: 0 4px 0 #0003, 0 0 0 3px #ffc928; white-space: nowrap; align-items: center; gap: 8px; }
#use .k { display: inline-grid; place-items: center; min-width: 30px; height: 30px; border-radius: 50%; background: #23305a; color: #fff; font-size: 17px; }
#use .k.pad { background: #ff5d73; }
#fade { position: fixed; inset: 0; background: #0b1020; opacity: 0; pointer-events: none; transition: opacity .25s; display: grid; place-items: center; }
/* when it takes longer than a moment, a little monster hops along, so nobody thinks the game is stuck */
#fade svg { width: 130px; opacity: 0; overflow: visible; } #fade.on svg { animation: fade-in .3s .7s forwards; }
#fade .b { animation: fade-hop .5s ease-in-out infinite alternate; } #fade .l { animation: fade-step .5s ease-in-out infinite alternate; } #fade .r { animation-direction: alternate-reverse; }
@keyframes fade-in { to { opacity: 1; } } @keyframes fade-hop { from { transform: translateY(0) rotate(-5deg); } to { transform: translateY(-9px) rotate(5deg); } } @keyframes fade-step { from { transform: translate(-6px, 0); } to { transform: translate(6px, -4px); } }
body.mw-white :is(#where, #mw-toast) { color: #23305a; text-shadow: 0 0 12px #fff, 0 0 5px #fff, 0 0 3px #fff; }
#where { position: fixed; top: 18px; left: 50%; transform: translateX(-50%); font: 700 30px Fredoka, system-ui, sans-serif; color: #fff;
  text-shadow: 0 3px 0 #0006; pointer-events: none; opacity: 0; transition: opacity .4s; letter-spacing: 1px; }
#how { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); font: 600 22px Fredoka, system-ui, sans-serif; color: #23305a; background: #fffbef; border-radius: 18px; padding: 8px 18px; box-shadow: 0 4px 0 #0003; width: max-content; max-width: calc(100vw - 170px); box-sizing: border-box; text-align: center; pointer-events: none; opacity: 0; transition: opacity .3s; }
#mw-song { position: fixed; right: 20px; bottom: 84px; z-index: 11; font: 600 20px Fredoka, system-ui, sans-serif; color: #fff; background: #23305acc; border-radius: 16px; padding: 8px 16px; max-width: 40vw; pointer-events: none; opacity: 0; transform: translateY(10px); transition: opacity .5s, transform .5s; } #mw-song.on { opacity: 1; transform: none; }
#more { position: fixed; left: 16px; bottom: 16px; z-index: 12; width: 44px; height: 44px; border-radius: 50%; border: 0; padding: 0; background: #fffbefcc; color: #23305a; font: 700 22px Fredoka, system-ui, sans-serif; box-shadow: 0 3px 0 #0003; cursor: pointer; }
#more:hover { background: #fffbef; }
#help { position: fixed; left: 16px; bottom: 72px; z-index: 12; display: none; max-height: 70vh; overflow: auto; background: #fffbef; color: #23305a; border-radius: 20px; padding: 14px 20px; box-shadow: 0 6px 0 #0003; font: 500 17px Fredoka, system-ui, sans-serif; }
#help div { display: flex; gap: 14px; padding: 3px 0; } #help b { min-width: 150px; }
#carpanel { position: fixed; bottom: 16px; left: 72px; display: none; gap: 8px; }
#carpanel button { font-size: 22px; background: #fffbef; border: 0; border-radius: 50%; width: 44px; height: 44px; padding: 0; box-shadow: 0 3px 0 #0003; cursor: pointer; }
#carpanel button.on { background: #ffc928; }
`;

/** The thing to do, said as the end of "Press E to ...". */
const SAY: Record<string, string> = {
  'Pie duel': 'play pie duel', Race: 'race', 'Balloon pop': 'play balloon pop', 'Magic spell': 'play magic spell', 'Fire-breath duel': 'start the fire-breath duel',
  'Down to my home': 'go down to your home', 'Down to the lobby': 'go down to the lobby', 'Up to my home': 'go up to your home', 'Up to the roof pool': 'go up to the roof pool',
};
function plain(v: string) {
  if (SAY[v]) return SAY[v];
  const sw = v.match(/^(.+) (on|off)$/); // "Lamp on" is "turn the lamp on"
  if (sw && !/^(Get|Hop|Climb)$/.test(sw[1])) return `turn the ${sw[1] === 'TV' ? 'TV' : sw[1].toLowerCase()} ${sw[2]}`;
  return v[0].toLowerCase() + v.slice(1);
}
/** What to press while riding something: shown for a few seconds as you start, then it goes away. */
export const HOW: Record<string, [string, string]> = {
  car: ['Press W to go, A and D to turn, hold Space for TURBO', 'Hold R2 to go, L2 to stop, hold ✕ for TURBO'],
  firetruck: ['Press F to shoot WATER, 2 for the siren, 4 for the ladder', '△ shoots WATER, d-pad down is the siren, d-pad right the ladder'],
  police: ['Press 2 for the siren, hold Space for TURBO', 'D-pad down for the siren, hold ✕ for TURBO'],
  ambulance: ['Press 2 for the siren, 4 opens the back doors', 'D-pad down for the siren, d-pad right opens the back doors'],
  dumptruck: ['Press W to go, A and D to turn, 4 to tip out the candy', 'Hold R2 to go, L2 to stop, d-pad right to tip out the candy'],
  wingcar: ['This car can FLY! Press F for wings, hold Space for TURBO', 'This car can FLY! Press △ for wings, hold ✕ for TURBO'],
  flycar: ['Hold Space to go up, W to go, F to land, Shift for TURBO', 'Hold ✕ to go up, R2 to go, △ to land, R1 for TURBO'],
  shake: ['Press Space when your hands meet! F makes up a new one', 'Press ✕ when your hands meet! △ makes up a new one'],
  inkyslap: ['Press Space to SLAP!', 'Press ✕ to SLAP!'],
  inkyflip: ['Press Space in the air for an extra FLIP!', 'Press ✕ in the air for an extra FLIP!'],
  inkyslide: ['Hold Space to go FASTER!', 'Hold ✕ to go FASTER!'],
  brush: ['A and D to steer, hold Space to go FASTER', 'Stick to steer, hold ✕ to go FASTER'],
  breathe: ['Hold Space to breathe IN, let go to breathe OUT', 'Hold ✕ to breathe IN, let go to breathe OUT'],
  tall: ['W to walk, A and D to steer, hold Space to go FASTER', 'Stick to walk and steer, hold ✕ to go FASTER'],
  clap: ['Press Space once for every beat, then stop', 'Press ✕ once for every beat, then stop'],
  hum: ['Hold Space as long as the note, then let go', 'Hold ✕ as long as the note, then let go'],
  ponies: ['Press Space to hop when the next pony is DOWN', 'Press ✕ to hop when the next pony is DOWN'],
  drumsled: ['A and D to steer, hold Space to go FASTER', 'Stick to steer, hold ✕ to go FASTER'],
  peekaboo: ['He hides! Press Space: PEEKABOO!', 'He hides! Press ✕: PEEKABOO!'],
  pump: ['Press Space once for every push, then stop', 'Press ✕ once for every push, then stop'],
  milk: ['A and D to aim, hold Space to pour. Let go at the right line!', 'Stick to aim, hold ✕ to pour. Let go at the right line!'],
  blocks: ['A and D to move his hand, Space to choose', 'Stick to move his hand, ✕ to choose'],
  babyswim: ['A and D to steer, Space to jump over the waves', 'Stick to steer, ✕ to jump over the waves'],
  scrub: ['A, D, W and S to move the sponge over the spots', 'Stick to move the sponge over the spots'],
  spoon: ['A, D, W and S to fly the spoon into his mouth', 'Stick to fly the spoon into his mouth'],
  mobile: ['A and D to pick a toy, E to hang it up', 'Stick to pick a toy, □ to hang it up'],
  stride: ['Up and down for the number · Space to walk', 'Stick up and down · ✕ to walk'],
  whirl: ['A and D to steer on the water · Space to jump', 'Stick to steer on the water · ✕ to jump'],
  crane9: ['W A S D to steer Jilly · Space to let go', 'Stick to steer Jilly · ✕ to let go'],
  ghostwalk: ['W A S D or arrow keys to float', 'Stick to float'],
  boo10: ['Hold Space: louder and louder · Let go: BOO!', 'Hold ✕: louder and louder · Let go: BOO!'],
  way10: ['A and D to look at the ways · E or Space: this way!', 'Stick to look at the ways · ✕: this way!'],
  beam10: ['A and D to move the light · Hold it on a sign', 'Stick to move the light · Hold it on a sign'],
  tower10: ['W A S D or arrow keys to walk', 'Stick to walk'],
  fit10: ['A and D to turn it · W and S to move it', 'Stick left and right to turn it · Up and down to move it'],
  turn10: ['A and D to turn the cubes', 'Stick left and right to turn the cubes'],
  prog11: ['W step · A and D turn · S takes a card away · Space starts Two', 'Stick up = step, left and right = turn, down takes a card away · ✕ starts Two'],
  loop11: ['W step · A and D turn · S takes a card away · F how often · Space starts Two', 'Stick up = step, left and right = turn, down takes a card away · △ how often · ✕ starts Two'],
  drum12: ['Space or E: say it!', '✕: say it!'],
  fold12: ['W A S D: run with the paper', 'Stick: run with the paper'],
  sail12: ['A and D steer the boat', 'Stick left and right steers the boat'],
  draw12: ['W A S D move the big crayon', 'The stick moves the big crayon'], dots12: ['W A S D move the big crayon', 'The stick moves the big crayon'], walk12: ['Hold D to walk on your line', 'Stick to the right: walk on your line'],
  down12: ['W A S D to fly', 'The stick flies'], swing12: ['A and D to swing', 'Stick left and right to swing'],
  face12: ['A and D: another one · Space or E: this one!', 'Stick left or right: another one · ✕: this one!'], scrib12: ['W A S D to move · hold Space or E to draw', 'Stick to move · hold ✕ to draw'], paint12: ['A and D turn · W and S up and down', 'The stick flies'],
  pick12: ['W A S D to walk · Space or E: this one!', 'Stick to walk · ✕: this one!'],
  king12: ['W A S D to walk · Space or E: STOMP!', 'Stick to walk · ✕: STOMP!'],
  mach11: ['A and D pick a machine · W and S change it · Space starts', 'Stick left and right picks a machine, up and down changes it · ✕ starts'],
  word11: ['A and D pick a letter · W and S change it · Space starts', 'Stick left and right picks a letter, up and down changes it · ✕ starts'],
  says11: ['W jump · S duck · A and D step left and right', 'Stick up jump, down duck, left and right a step'],
  move11: ['W A S D: make your dance', 'Stick: make your dance'],
  hall11: ['W A S D to walk', 'Stick to walk'],
  loops11: ['W A D for a card · S takes a card away · F how often · Space starts Two', 'Stick for a card, down takes one away · △ how often · ✕ starts Two'],
  path11: ['W A S D for a card · F takes a card away · Space starts Two', 'Stick for a card · △ takes a card away · ✕ starts Two'],
  mirror11: ['W A S D to walk. The copy does it too, like in a mirror!', 'Stick to walk. The copy does it too, like in a mirror!'],
  cups10: ['A and D to choose a cup · Space to lift it', 'Stick to choose a cup · ✕ to lift it'],
  turn9: ['A and D to steer · In the air: Space = a quarter turn', 'Stick to steer · In the air: ✕ = a quarter turn'],
  read9: ['A left · D right · Space jump · S splash', 'Stick left · Stick right · ✕ jump · Stick down splash'],
  islandsteer: ['A and D to steer the walking island', 'Stick to steer the walking island'],
  pool: ['Arrow keys or W A S D to walk · Space to dig', 'Stick to walk · ✕ to dig'],
  wheel: ['Press Space to STOP the wheel', 'Press ✕ to STOP the wheel'],
  thermo: ['W for warmer, S for colder, then Space', 'Stick up for warmer, down for colder, then ✕'],
  snowball: ['A and D to steer the big snowball', 'Stick to steer the big snowball'],
  leaves: ['A and D to pick a leaf, Space to JUMP', 'Stick to pick a leaf, ✕ to JUMP'],
  bucket: ['A and D to run, and catch the right drops', 'Stick to run, and catch the right drops'],
  shades: ['A and D to change the glasses, then Space', 'Stick to change the glasses, then ✕'],
  stormride: ['A, D, W and S to fly. Eat the lightning!', 'Stick to fly. Eat the lightning!'],
  lean: ['W A S D to lean into the wind', 'Stick to lean into the wind'],
  slide8: ['Hold on! WHEEEE!', 'Hold on! WHEEEE!'],
  rock: ['Press A and D slowly, one after the other', 'Push the stick left and right, slowly'],
  drums: ['A, W and D: the left, the middle and the right drum', 'Stick left, up and right: the three drums'],
  sort: ['A, W or D: into the left, the middle or the right ring', 'Stick left, up or right: into that ring'],
  pull: ['Press Space to PULL!', 'Press ✕ to PULL!'],
  wires: ['Arrow keys choose a wire, Space turns it', 'Stick chooses a wire, ✕ turns it'],
  race: ['A and D to steer, W for faster, Space for TURBO', 'Stick to steer, R2 for faster, ✕ for TURBO'],
  mini: ['W A S D to walk, Space to JUMP, F for a rocket PUNCH, Esc to climb out', 'Stick to walk, ✕ to JUMP, △ for a rocket PUNCH, ○ to climb out'],
  space: ['W A S D to fly, hold Space for TURBO, F to roll over', 'Stick to fly, hold ✕ for TURBO, △ to roll over'],
  float: ['W A S D to float, hold Space to go UP, Shift to go DOWN, F to flip', 'Stick to float, hold ✕ to go UP, R2 to go DOWN, △ to flip'],
  round: ['W A S D to run, Space to JUMP, Esc to fly on', 'Stick to run, ✕ to JUMP, ○ to fly on'],
  roborun: ['W to run, Space to JUMP', 'Stick to run, ✕ to JUMP'],
  colossa: ['W A S D to walk, Space to STOMP, F to ROAR, E to slide down', 'Stick to walk, ✕ to STOMP, △ to ROAR, □ to slide down'],
  colslide: ['A and D to lean', 'Stick to lean'],
  stampede: ['A and D to choose, Space to JUMP', 'Stick to choose, ✕ to JUMP'],
  dinorace: ['A and D to steer, Space to JUMP over the logs', 'Stick to steer, ✕ to JUMP over the logs'],
  rexchase: ['A and D to steer, Space to JUMP, F to throw a cookie', 'Stick to steer, ✕ to JUMP, △ to throw a cookie'],
  lavasurf: ['A and D to steer, Space to JUMP, Space again in the air for a FLIP', 'Stick to steer, ✕ to JUMP, ✕ again in the air for a FLIP'],
  whoosh: ['Hold Space to go FASTER!', 'Hold ✕ to go FASTER!'],
  freerace: ['A and D to steer, W for faster, Space for TURBO, E to get out', 'Stick to steer, R2 for faster, ✕ for TURBO, □ to get out'],
  climb: ['Up to climb, Space to leap, down and Space to let go', 'Up to climb, ✕ to leap, down and ✕ to let go'],
  board: ['Space to jump, Space again in the air for flips, land on benches and walls to GRIND, Shift for TURBO', '✕ to jump, ✕ again in the air for flips, land on benches and walls to GRIND, R2 for TURBO'],
  skates: ['Space to jump, Space again in the air for flips, land on benches and walls to GRIND, Shift for TURBO', '✕ to jump, ✕ again in the air for flips, land on benches and walls to GRIND, R2 for TURBO'],
  skirun: ['A and D to steer, Space to JUMP, again in the air for a FLIP, Shift goes FASTER, S slows down', 'Stick to steer, ✕ to JUMP, ✕ again in the air for a FLIP, R2 goes FASTER, pull back to slow down'],
  snowboard: ['Point downhill! A and D to turn, Space to jump, Shift for TURBO, V puts it away', 'Point downhill! Stick to turn, ✕ to jump, R2 for TURBO, d-pad down puts it away'],
  skis: ['Point downhill! A and D to turn, Space to jump, Shift for TURBO, V puts them away', 'Point downhill! Stick to turn, ✕ to jump, R2 for TURBO, d-pad down puts them away'],
  slide: ['A and D to swing up the sides, hold Space to go FASTER', 'Stick to swing up the sides, hold ✕ to go FASTER'],
  parkride: ['Press E to get off', 'Press □ to get off'],
  coaster: ['Press A and D to lean and catch the STARS, hold Space to put your hands UP', 'Stick left and right to lean and catch the STARS, hold ✕ to put your hands UP'],
  bumper: ['Press W to go, A and D to turn, E to get out', 'Hold the stick forward to go, left and right to turn, □ to get out'],
  cups: ['Press A or D to spin your cup faster, E to get off', 'Push the stick left or right to spin your cup faster, □ to get off'],
  jetski: ['Press W to go, A and D to turn, hold Space for TURBO, E to get off', 'Hold R2 to go, stick to turn, hold ✕ for TURBO, □ to get off'],
  bike: ['Hold Shift for TURBO, Space to jump, E to get off', 'Hold R2 for TURBO, ✕ to jump, □ to get off'],
  ebike: ['Hold Shift for TURBO, Space to jump, E to get off', 'Hold R2 for TURBO, ✕ to jump, □ to get off'],
  scooter: ['Hold Shift for TURBO, Space to jump, E to get off', 'Hold R2 for TURBO, ✕ to jump, □ to get off'],
  hover: ['It floats over water too! Shift for TURBO, V puts it away', 'It floats over water too! R2 for TURBO, d-pad down puts it away'],
  moto: ['Hold Shift for TURBO, Space to jump, E to get off', 'Hold R2 for TURBO, ✕ to jump, □ to get off'],
  quad: ['Hold Shift for TURBO, Space to jump, E to get off', 'Hold R2 for TURBO, ✕ to jump, □ to get off'],
  sled: ['Hold Shift for TURBO, Space to jump, E to get off', 'Hold R2 for TURBO, ✕ to jump, □ to get off'],
  jetsuit: ['Hold Space to fly up, let go to float down, Shift to go FASTER', 'Hold ✕ to fly up, let go to float down, R2 to go FASTER'],
  springsuit: ['Space for a GIANT jump. Jump again when you land: even higher!', '✕ for a GIANT jump. Jump again when you land: even higher!'],
  rollsuit: ['Hold Shift for TURBO, Space to jump, Space again in the air for flips', 'Hold R2 for TURBO, ✕ to jump, ✕ again in the air for flips'],
  bubblesuit: ['Hold F to blow bubbles at monsters. Jump and hold Space to float!', 'Hold △ to blow bubbles at monsters. Jump and hold ✕ to float!'],
  giantsuit: ['You are HUGE! Press Space to jump and STOMP', 'You are HUGE! Press ✕ to jump and STOMP'],
  discosuit: ['Everybody near you dances! Hold F for a dance party', 'Everybody near you dances! Hold △ for a dance party'],
  isleplane: ['Sit back and enjoy the view! Or press F to fly it yourself', 'Sit back and enjoy the view! Or press △ to fly it yourself'],
  train: ['Press F to DRIVE the train!', 'Press △ to DRIVE the train!'],
  traindrive: ['Hold W to go, S to stop, Space for TURBO. Let go near a station and it stops there. F: sit down', 'Hold the stick forward to go, back to stop, ✕ for TURBO. Let go near a station and it stops there. △: sit down'],
  bigboat: ['W to go, A and D to turn, Space for TURBO, E to get out', 'R2 to go, stick to turn, ✕ for TURBO, □ to get out'],
  jet: ['Hold Space to fly up, let go to float down, E to land', 'Hold ✕ to fly up, let go to float down, □ to land'],
  boat: ['W to go, A and D to turn, Space for TURBO, stop and press F to FISH, E to get out', 'R2 to go, stick to turn, ✕ for TURBO, stop and press △ to FISH, □ to get out'],
  fishaim: ['Aim with W A S D, press E to throw the line, Esc to stop', 'Aim with the stick, press □ to throw the line, ○ to stop'],
  fishwait: ['Wait until the red ball goes under. Then press E, quick!', 'Wait until the red ball goes under. Then press □, quick!'],
  fishshow: ['E: into your bucket, to sell it. Esc: let it go', '□: into your bucket, to sell it. ○: let it go'],
  fishreel: ['Hold Space to pull it in. Let go when the line is RED!', 'Hold ✕ to pull it in. Let go when the line is RED!'],
  sub: ['W to go, F goes DOWN, Space goes up, Shift for TURBO, E to get out', 'Stick to go, △ goes DOWN, ✕ goes up, R2 for TURBO, □ to get out'],
  coil: ['Hold on tight! E to jump off', 'Hold on tight! □ to jump off'],
  deepwalk: ['Hold Space to swim up, let go to float down', 'Hold ✕ to swim up, let go to float down'],
  plane: ['Hold W to take off, A and D to turn, hold Space for TURBO, E lands by itself', 'Hold R2 to take off, stick to turn, hold ✕ for TURBO, □ lands by itself'],
  planeair: ['Hold Space for TURBO, E lands by itself, F to JUMP OUT with a parachute', 'Hold ✕ for TURBO, □ lands by itself, △ to JUMP OUT with a parachute'],
  jetride: ['Press F to JUMP OUT with a parachute!', 'Press △ to JUMP OUT with a parachute!'],
  heli: ['Hold Space to go up, Shift to go down, W to go. Press E and it lands by itself. F to JUMP OUT', 'Hold ✕ to go up, R2 to go down, stick to go. Press □ and it lands by itself. △ to JUMP OUT'],
  sky: ['WASD to steer, Space opens your parachute!', 'Stick to steer, ✕ opens your parachute!'],
  chute: ['A and D to turn, W to go faster, S to slow down', 'Stick to turn, push up to go faster, pull back to slow down'],
  ufo: ['Press W to go, Space to go up, stop over a monster to beam it up, F to JUMP OUT', 'Stick to go, ✕ to go up, stop over a monster to beam it up, △ to JUMP OUT'],
  bird: ['Press Space to flap, A and D to turn, E to land, F to JUMP OFF', 'Press ✕ to flap, stick to turn, □ to land, △ to JUMP OFF'],
  dragon: ['Hold F to BREATHE FIRE! Space to flap, Shift to go fast, E to land', 'Hold △ to BREATHE FIRE! ✕ to flap, R2 to go fast, □ to land'],
  animal: ['Press Space to jump, E to get off', 'Press ✕ to jump, □ to get off'],
  swim: ['Press F to CALL THE FISH', 'Press △ to CALL THE FISH'],
  dive: ['Hold Space to swim up', 'Hold ✕ to swim up'],
  seadive: ['Hold Space to swim up, press F to CALL THE FISH', 'Hold ✕ to swim up, press △ to CALL THE FISH'],
  tubby: ['Space at the top to LEAP, Shift for TURBO, E to dive', '✕ at the top to LEAP, R2 for TURBO, □ to dive'],
};

export type Tool = { id: number; icon: string; label: string; on?: boolean };

const KEYS = [
  ['Move', 'W A S D or the left stick'], ['Run', 'Shift'], ['Jump', 'Space'], ['Climb', 'walk into a wall'], ['Leave a building', 'Esc, or the door button'], ['Use anything', 'E'], ['Look', 'drag the mouse'], ['Zoom', 'mouse wheel'],
  ['Map', 'Tab, or click the map'], ['Backpack', 'V'], ['Clothes', 'C'], ['Pet', 'P'], ['Help in a game', 'H'], ['Music', 'M'], ['Sound effects', 'on and off in the backpack'], ['Rain', 'R'], ['Missions', 'N, or click the picture top left'], ['Boo the ghost', 'B, Esc says bye'], ['Set up a gamepad', 'G'],
];
const CAR_KEYS = [['Drive', 'W and S'], ['Turn', 'A and D'], ['Turbo', 'hold Space or Shift'], ['Wings out and in', 'F (cars with little wings)'], ['Lights', '1'], ['Wipers, or the siren', '2'], ['Honk', '3'], ['Bounce, or ladder, load and back doors', '4'], ['Water (fire truck)', 'F'], ['Get out', 'E']];

const PAD = [
  ['Move', 'left stick'], ['Run', 'R2, or push the stick far'], ['Jump', '✕'], ['Climb', 'walk into a wall'], ['Use anything', '□'], ['Back, get out', '○'], ['Look', 'right stick'], ['Zoom', 'L1 and R1'],
  ['Map', 'Create or the touchpad'], ['Pet', 'Options'], ['Backpack', 'd-pad down'], ['Clothes', 'd-pad up'], ['Missions', 'd-pad left'], ['Boo the ghost', '○ says bye, on and off in the backpack'], ['Music', 'd-pad right'], ['Sound effects', 'on and off in the backpack'], ['Help in a game', '△'], ['Rain', 'press the right stick'],
];
const CAR_PAD = [['Go', 'R2'], ['Brake, go back', 'L2'], ['Turn', 'left stick'], ['Turbo', 'hold ✕ or R1'], ['Wings out and in', '△ (cars with little wings)'], ['Honk', 'press the left stick'], ['Missions', 'd-pad left'], ['Lights', 'd-pad up'], ['Wipers, or the siren', 'd-pad down'], ['Bounce, or ladder, load and back doors', 'd-pad right'], ['Water (fire truck)', '△'], ['Get out', '○ or □']];

export class Hud {
  private use: HTMLDivElement;
  private fadeEl: HTMLDivElement;
  private where: HTMLDivElement;
  private panel: HTMLDivElement;
  private help: HTMLDivElement;
  private more: HTMLButtonElement;
  private howEl: HTMLDivElement; private songEl: HTMLDivElement; private songT = 0;
  /** the new song's name, bottom right for a few seconds */
  song(name: string) { this.songEl.textContent = `🎵 ${name}`; this.songEl.classList.add('on'); clearTimeout(this.songT); this.songT = window.setTimeout(() => this.songEl.classList.remove('on'), 3500); }
  /** the help card and the car's buttons are tucked away until the ? button is clicked */
  private opened = false;
  private driving = false;
  private whereT = 0;
  private lastKey = '';
  private panelHtml = '';
  private v = new THREE.Vector3();

  constructor(private input: Input) {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const mk = (id: string) => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; };
    this.use = mk('use'); this.fadeEl = mk('fade'); this.fadeEl.innerHTML = '<svg viewBox="-60 -70 120 90" aria-hidden="true"><g class="b"><path d="M-20 -44 L-28 -64 L-8 -50 Z M20 -44 L28 -64 L8 -50 Z" fill="#ffd23f"/><ellipse cx="0" cy="-22" rx="32" ry="30" fill="#5ad8c8"/><circle cx="0" cy="-28" r="13" fill="#fff"/><circle cx="3" cy="-28" r="6" fill="#23305a"/><path d="M-12 -10 Q0 2 12 -10 Z" fill="#23305a"/></g><path class="l" d="M-12 6 V16" stroke="#5ad8c8" stroke-width="9" stroke-linecap="round"/><path class="l r" d="M12 6 V16" stroke="#5ad8c8" stroke-width="9" stroke-linecap="round"/></svg>'; this.where = mk('where'); this.panel = mk('carpanel'); this.help = mk('help'); this.howEl = mk('how'); this.songEl = mk('mw-song');
    this.more = document.createElement('button'); this.more.id = 'more'; this.more.textContent = '?'; this.more.setAttribute('aria-label', 'Show the buttons'); document.body.appendChild(this.more);
    this.more.addEventListener('click', () => { this.more.blur(); this.setOpen(!this.opened); });
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.opened) { this.setOpen(false); this.escUsed = true; } });
  }
  /** This Esc press closed the ? card, so it does nothing else. */
  escUsed = false;

  /** Show the label over a world point, or hide it with null. */
  prompt(at: THREE.Vector3 | null, verb = '', camera?: THREE.Camera, below = 0, /** it is about what the child rides: under it, so the view ahead stays free */ low = false) {
    if (!at || !camera) { this.use.style.display = 'none'; this.lastKey = ''; return; }
    const v = this.v.copy(at).project(camera);
    if (v.z > 1) { this.use.style.display = 'none'; return; }
    this.use.style.display = 'flex';
    // below the words in the middle, and never under the little map
    const y = low ? innerHeight * 0.77 : Math.max((-v.y * 0.5 + 0.5) * innerHeight, below ? below + 46 : 74), side = 60 + verb.length * 9 + 90; this.use.style.top = `${y}px`;
    this.use.style.left = `${Math.min((v.x * 0.5 + 0.5) * innerWidth, innerWidth - side - (y < 250 ? 190 : 0))}px`;
    const pad = this.input.usingPad;
    const key = verb + '|' + pad;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.use.innerHTML = `Press <span class="k${pad ? ' pad' : ''}">${pad ? this.input.useSign : 'E'}</span> to ${plain(verb)}`;
    }
  }

  private howKind: string | null = null;
  private howT = 0;
  /** Riding or swimming: say which buttons to press, once, as it starts. */
  how(kind: string | null) {
    if (kind === this.howKind) return;
    const line = kind ? HOW[kind] : null; // a game without a line has nothing to press
    this.howKind = kind; this.howT = line ? 6 : 0;
    if (line) this.howEl.textContent = line[this.input.usingPad ? 1 : 0];
    this.howEl.style.opacity = line ? '1' : '0';
  }

  private setOpen(on: boolean) {
    this.opened = on;
    this.help.style.display = on ? 'block' : 'none';
    this.panel.style.display = on && this.driving ? 'flex' : 'none';
    if (on) this.help.innerHTML = (this.input.usingPad ? (this.driving ? CAR_PAD : PAD) : this.driving ? CAR_KEYS : KEYS).map(([k, t]) => `<div><b>${k}</b><span>${t}</span></div>`).join('');
  }

  /** Hide the ? button (and close it) while a game or a screen is up. */
  set hidden(h: boolean) { const d = h ? 'none' : 'block'; if (this.more.style.display === d) return; this.more.style.display = d; if (h) this.setOpen(false); }

  /** Black screen on or off (it eases over a quarter second). */
  setFade(on: boolean) { this.fadeEl.style.opacity = on ? '1' : '0'; this.fadeEl.classList.toggle('on', on); }

  /** Fade to black, run the swap, fade back in. */
  async fade(swap: () => void) {
    this.fadeEl.style.opacity = '1';
    await new Promise((r) => setTimeout(r, 260));
    try { swap(); } catch (e) { console.error('ERR swap', e); }
    await new Promise((r) => setTimeout(r, 60));
    this.fadeEl.style.opacity = '0';
  }

  /** A big title at the top for a moment ("PIE PALACE"). */
  title(text: string) { this.where.textContent = text; this.where.style.opacity = '1'; this.whereT = 2.2; }

  update(dt: number) {
    if (this.howT > 0) { this.howT -= dt; if (this.howT <= 0) this.howEl.style.opacity = '0'; }
    if (this.whereT > 0) { this.whereT -= dt; if (this.whereT <= 0) this.where.style.opacity = '0'; }
  }

  /** The car's buttons; null hides the panel. */
  carPanel(tools: Tool[] | null) {
    if (!!tools !== this.driving) { this.driving = !!tools; this.setOpen(false); this.panelHtml = ''; }
    if (!tools) return;
    const html = tools.map((t) => `<button data-id="${t.id}" aria-label="${t.label}" class="${t.on ? 'on' : ''}">${t.icon}</button>`).join('');
    if (this.panelHtml !== html) {
      this.panelHtml = html; this.panel.innerHTML = html;
      this.panel.querySelectorAll('button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.input.press(Number((b as HTMLElement).dataset.id)); }));
    }
  }
}
