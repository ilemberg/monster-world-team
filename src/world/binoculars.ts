// Binoculars: hold them up (Z, or L2 on the pad) and look at any animal, bird, fish or monster far
// away. Keep one in the middle for a moment and its name comes up with a cool fact, read out loud.
// Look again another time and there is a new fact. Half of the facts are true ones about real animals.
import * as THREE from 'three';
import type { FollowCam } from '../engine/camera';
import type { Actions } from '../engine/input';
import type { Learner } from '../learn/engine';
import { say, monsterVoice } from '../audio/voice';

/** Something to look at: what kind it is (a key of FACTS), its own name if it has one, where it is and how big. */
export interface Sight { kind: string; name?: string; p: THREE.Vector3; r: number }

interface Fact { icon: string; name: string; what: string; facts: string[] }
export const FACTS: Record<string, Fact> = {
  fluffalo: { icon: '🦬', name: 'Fluffalo', what: 'Furry mountain animal', facts: ['A Fluffalo has so much hair that birds nap inside it.', 'A real buffalo can run 35 miles an hour. That is faster than you on a bike!', 'When a Fluffalo sneezes, all its hair stands up for an hour.', 'Real buffalo babies are orange. People call them little red dogs.'] },
  hopperoo: { icon: '🦘', name: 'Hopperoo', what: 'Jumping jungle animal', facts: ['A Hopperoo keeps snacks in its pouch. Mostly bananas.', 'A real kangaroo can jump 25 feet in one hop. That is as long as two cars!', 'Hopperoos say hello by bumping tummies.', 'A baby kangaroo is as small as a jelly bean when it is born.'] },
  snailcorn: { icon: '🐌', name: 'Snailcorn', what: 'Slow and magic', facts: ['The horn of a Snailcorn glows when it is happy.', 'A real snail has thousands of teeth, and they are all on its tongue!', 'A Snailcorn leaves a trail of glitter behind it.', 'A real snail needs about a minute to go three feet.'] },
  swoopbeak: { icon: '🦅', name: 'Swoopbeak', what: 'The biggest bird here', facts: ['You can ride a Swoopbeak. It likes to be asked nicely.', 'The bird with the biggest wings is the albatross. Its wings are 11 feet wide!', 'Swoopbeaks sing in their sleep.', 'A real eagle can see a rabbit from two miles away.'] },
  zipwing: { icon: '🐦', name: 'Zipwing', what: 'City bird', facts: ['Zipwings race each other round the clock tower every morning.', 'A real bird called the swift can fly for ten months without landing!', 'A Zipwing can fly upside down, but then its lunch falls out.', 'Bird bones are hollow. That makes birds light enough to fly.'] },
  puff: { icon: '🐥', name: 'Puff bird', what: 'Tiny round bird', facts: ['A Puff bird puffs up when it hears a joke.', 'A real chickadee hides seeds in hundreds of places and remembers them!', 'Puff birds love the fountain. It is their bathtub.', 'A real robin can hear worms move under the ground.'] },
  dragon: { icon: '🐉', name: 'Cloud Dragon', what: 'The biggest friend you can have', facts: ['Dragons brush their teeth with a whole pine tree.', 'The Komodo dragon is a real lizard. It is as long as a car is wide, and it weighs more than two kids!', 'A dragon\'s fire is warm and cozy, like a blanket.', 'A real bombardier beetle can shoot hot spray out of its back end!'] },
  babydragon: { icon: '🐲', name: 'Baby Dragon', what: 'Small, loud and very bouncy', facts: ['Baby dragons hiccup little sparks.', 'There is a real lizard called Draco that glides from tree to tree with wings of skin!', 'Baby dragons play tag all day long. Nobody ever wins.', 'A baby dragon eats four marshmallows a day.'] },
  dlong: { icon: '🦕', name: 'Longneck', what: 'A dinosaur, a sauropod', facts: ['Longnecks were the biggest animals that ever walked on land!', 'They swallowed leaves without chewing, so they could eat all day long.', 'Their babies came out of eggs no bigger than a football.'] },
  dtrike: { icon: '🦏', name: 'Triceratops', what: 'A dinosaur with three horns', facts: ['Its name means three horned face.', 'Its head was one of the biggest of all land animals: as long as a grown up is tall, and more!', 'It had up to 800 teeth, and it only ate plants.'] },
  dstego: { icon: '🦕', name: 'Stegosaurus', what: 'A dinosaur with plates', facts: ['It was as long as a truck, but its brain was as small as a lime!', 'It had four sharp spikes on its tail.', 'Stegosaurus lived so long before T. rex that they never met.'] },
  danky: { icon: '🛡️', name: 'Ankylosaurus', what: 'A dinosaur in armor', facts: ['Even its eyelids had armor!', 'It could swing the club on its tail hard enough to break bones.', 'It was as wide as a car.'] },
  dduck: { icon: '🦆', name: 'Duckbill', what: 'A dinosaur with a flat beak', facts: ['Duckbills had hundreds and hundreds of teeth in the back of their mouths.', 'They lived in big groups and took care of their babies.', 'Some of them had a hollow crest and could honk like a trumpet!'] },
  draptor: { icon: '🦖', name: 'Raptor', what: 'A small fast dinosaur', facts: ['Real raptors had feathers, just like birds!', 'A real Velociraptor was about as big as a turkey.', 'Birds are the dinosaurs that are still alive today!'] },
  drex: { icon: '👑', name: 'The King T. rex', what: 'The grumpiest dinosaur', facts: ['Tyrannosaurus rex means king of the tyrant lizards.', 'Some of its teeth were as long as a banana!', 'Its arms were short, but they were very strong. Do not laugh at them!'] },
  dptero: { icon: '🪽', name: 'Pterodactyl', what: 'A flying reptile', facts: ['Pterodactyls were not dinosaurs. They were their flying cousins!', 'Their wings were made of skin that hung from one very long finger.', 'The biggest ones were as tall as a giraffe!'] },
  dplesio: { icon: '🌊', name: 'Plesiosaur', what: 'A reptile of the sea', facts: ['Plesiosaurs were not dinosaurs. They were sea reptiles!', 'They flew through the water with four flippers.', 'They had to come up to breathe, just like whales.'] },
  robot: { icon: '🤖', name: 'Robot', what: 'A friend made of metal', facts: ['Real robots drive around on Mars. One is called Perseverance. It takes photos and picks up rocks!', 'The word robot comes from an old word for work.', 'Robots dream of electric cookies.', 'Some real robots are smaller than a coin!'] },
  mini: { icon: '📦', name: 'MINI', what: 'The smallest robot in its family', facts: ['MINI is nine metres tall. That is as high as a house with three floors, and still it is the smallest of its family!', 'Big machines like cranes have a seat up high too, so the driver can see everything.', 'A fist that flies away and comes back is called a rocket punch. MINI has two.'] },
  coachnut: { icon: '🏁', name: 'Coach Nut', what: 'The trainer of the fastest robots', facts: ['A nut is a small ring of metal. Together with a bolt it holds machines tight.', 'Coach Nut has never run a race. Coach Nut has wheels in the head, not in the feet.', 'Athletes warm up before a race, so their muscles are ready. Robots oil their knees.'] },
  giantbot: { icon: '🦾', name: 'MAX', what: 'The tallest robot in the monster world', facts: ['MAX is as tall as six cars standing on top of each other.', 'MAX waves to every plane. It has never missed one.', 'The biggest real walking robot is a huge dragon in Germany. It can even breathe fire!', 'MAX is scared of mice.'] },
  duck: { icon: '🦆', name: 'Horned Quackling', what: 'Duck monster', facts: ['The little horns help it honk louder.', 'Real duck feathers are waterproof. Water rolls right off!', 'Quacklings walk in line because they play follow the leader.', 'A real duck has three eyelids on each eye.'] },
  snake: { icon: '🐍', name: 'Wiggle Snake', what: 'Friendly slider', facts: ['A Wiggle Snake ties itself in a bow for parties.', 'A real snake smells with its tongue!', 'Wiggle Snakes giggle when grass tickles their tummy.', 'A real snake never blinks. It has no eyelids.'] },
  scorpion: { icon: '🦂', name: 'Disco Scorpion', what: 'Desert dancer', facts: ['It clicks its claws to the beat of the song.', 'A real scorpion glows blue and green under a special light!', 'A Disco Scorpion knows 40 dance moves.', 'A real scorpion has eight legs, just like a spider.'] },
  ladybug: { icon: '🐞', name: 'Dotty Bug', what: 'Tiny helper', facts: ['Every dot on a Dotty Bug is a wish.', 'A real ladybug can eat 50 tiny plant bugs in one day!', 'Dotty Bugs wear their dots on the inside when it rains.', 'A real ladybug tucks its wings under its red shell.'] },
  caterpillar: { icon: '🐛', name: 'Crumb Crawler', what: 'Always hungry', facts: ['A Crumb Crawler follows picnics for miles.', 'A real caterpillar has about 4,000 muscles. You have about 600!', 'It hums while it eats leaves.', 'A real caterpillar turns to soup inside its cocoon, then becomes a butterfly.'] },
  dragonfly: { icon: '🪰', name: 'Zoom Fly', what: 'Fast flyer', facts: ['Zoom Flies think stop signs are beautiful.', 'A real dragonfly can fly backwards!', 'Its wings sound like a very small race car.', 'A real dragonfly can see almost all the way around itself.'] },
  'giant-wave': { icon: '🐉', name: 'Wavy', what: 'The giant sea serpent', facts: ['When Wavy wakes up, the tail sleeps for ten more minutes.', 'The longest real sea animal looks like a string. It is longer than a blue whale!', 'Wavy ties a knot in the tail to remember birthdays.', 'Real sea snakes breathe air, just like you. They come up to the top to do it.'] },
  'giant-bubble': { icon: '🐢', name: 'Grandma Shell', what: 'The turtle who is an island', facts: ['Grandma Shell once slept so long that trees grew on her back.', 'A sleeping sea turtle can hold its breath for hours!', 'Grandma Shell knits scarves out of seaweed.', 'The biggest real sea turtle is as heavy as a big cow.'] },
  'giant-rainbow': { icon: '🐙', name: 'Inky', what: 'The giant octopus', facts: ['Inky needs eight mittens in winter.', 'A real octopus has three hearts and blue blood!', 'Inky can play four pianos at once.', 'A real octopus has no bones, so it can squeeze through a tiny hole.'] },
  'giant-garden': { icon: '🪼', name: 'Jilly', what: 'The giant floating jellyfish', facts: ['Jilly laughs so hard that it rains glitter.', 'There were jellyfish in the sea before there were dinosaurs!', 'Jilly thinks clouds are cousins.', 'A real jellyfish has no brain, no heart and no bones.'] },
  giant: { icon: '🧁', name: 'Giant', what: 'As tall as a house, and very nice', facts: ['A giant needs a whole field of wool for one sweater.', 'Giants whisper all the time. When they talk loudly, the clouds move away.', 'The tallest person who ever really lived was as tall as a street sign: almost 9 feet!', 'One giant step is as long as ten of yours.', 'Giants are afraid of mice. Mice think that is silly.'] },
  whale: { icon: '🐋', name: 'Blubbo', what: 'The big friendly whale', facts: ['Blubbo hums so low that the sand dances.', 'The blue whale is the biggest animal that ever lived. Bigger than any dinosaur!', 'Blubbo thinks boats are small, shy whales.', 'A blue whale\'s heart is as big as a small car.'] },
  jumper: { icon: '🐟', name: 'Leaping Gulp', what: 'Fish monster', facts: ['It jumps out of the water to see if you are still there.', 'A real flying fish can glide as far as two soccer fields!', 'Leaping Gulps give each other points for splashes.', 'Real fish breathe with gills. They take air out of the water.'] },
  jelly: { icon: '🪼', name: 'Glow Wobble', what: 'Jelly monster', facts: ['A Glow Wobble is a night light for baby fish.', 'A real jellyfish has no brain, no heart and no bones!', 'If you tickle one, it hiccups light.', 'Jellyfish were in the sea before the dinosaurs.'] },
  turtle: { icon: '🐢', name: 'Shelly', what: 'Turtle you can ride', facts: ['Shelly gives rides because walking makes her sleepy.', 'A real sea turtle can sleep under water for hours.', 'Shelly has been to every beach in Monster World.', 'A real mother turtle goes back to the beach where she was born.'] },
  octopus: { icon: '🐙', name: 'Inky', what: 'Eight arms, eight high fives', facts: ['Inky can play four games of cards at once.', 'A real octopus has three hearts and blue blood!', 'Inky gives the best hugs in the sea.', 'A real octopus can change its color in less than a second.'] },
  seafolk: { icon: '🧜', name: 'Bubble Towner', what: 'Lives under the sea', facts: ['Bubble Towners burp when they are happy. They burp a lot.', 'Most of the earth is covered by ocean. About 7 parts out of 10!', 'They send letters by crab.', 'The deepest part of the real ocean is almost 7 miles down.'] },
  plant: { icon: '🌺', name: 'Snap Dragon Plant', what: 'Plant monster', facts: ['It snaps at flies, but only to say boo.', 'A real plant called the Venus flytrap counts! Two touches and it snaps shut.', 'This plant sneezes flower seeds.', 'Plants eat sunlight. They turn it into sugar.'] },
  dog: { icon: '🐶', name: 'Woofler', what: 'Monster dog', facts: ['A Woofler takes its monster for a walk, not the other way round.', 'A real dog\'s nose print is special, just like your fingerprint!', 'A Woofler can smell pizza through a wall.', 'A real dog can hear sounds you can\'t hear.'] },
  villager: { icon: '🛖', name: 'Village monster', what: 'Lives out in nature', facts: ['Village monsters build their huts in one day and dance in them for a week.', 'Village monsters know every frog by name.', 'They cook soup that changes color.', 'They count the stars every night and always lose count at 99.'] },
  rider: { icon: '🛵', name: 'Rider monster', what: 'Loves wheels and jets', facts: ['Rider monsters give their bikes a bath every Sunday.', 'Rider monsters wear a helmet. Some wear two.', 'Rider monsters learned to ride before they could walk.', 'A bike turns because you lean. Watch them lean!'] },
  townie: { icon: '👾', name: 'City monster', what: 'Lives in the city', facts: ['likes jam on everything. Even on soup.', 'can count to 1,000, but gets hungry at 312.', 'has a pet rock named Steve.', 'once ate 7 pizzas and then asked for lunch.', 'sleeps in a bathtub full of pillows.', 'knows 100 jokes. 99 of them are about cheese.', 'is saving coins to buy a moon.', 'has never lost a staring contest.', 'brushes every tooth with its own little brush.', 'wins the town burping prize every year.', 'collects socks. Only left ones.', 'is afraid of butterflies, but likes spiders.'] },
};

const css = `
#scope { position: fixed; inset: 0; z-index: 9; display: none; pointer-events: none; }
#scope svg { position: absolute; inset: 0; width: 100%; height: 100%; }
#scope .card { position: absolute; left: 50%; bottom: 7%; transform: translate(-50%, 20px); opacity: 0; transition: opacity .25s, transform .25s; background: #fffbef; color: #23305a; border-radius: 24px; padding: 14px 26px 16px; box-shadow: 0 6px 0 #0004; font: 500 22px Fredoka, system-ui, sans-serif; max-width: min(680px, 80vw); text-align: center; }
#scope .card.on { opacity: 1; transform: translate(-50%, 0); }
#scope .card b { font-size: 32px; display: block; line-height: 1.1; } #scope .card i { font-style: normal; opacity: .65; font-size: 18px; display: block; margin: 2px 0 6px; }
#scope .n { position: absolute; top: 5%; left: 50%; transform: translateX(-50%); color: #fff; font: 700 22px Fredoka, system-ui, sans-serif; text-shadow: 0 2px 0 #0008; }
#scope .ring { position: absolute; left: 50%; top: 50%; width: 74px; height: 74px; margin: -37px; }
`;

export class Binoculars {
  on = false;
  private el = document.createElement('div'); private card: HTMLElement; private count: HTMLElement; private arc: SVGCircleElement;
  private yaw = 0; private pitch = 0; private fov = 15; private fov0 = 0;
  private dwell = 0; private key = ''; private told = ''; private lost = 0; private list: Sight[] = []; private look = 0;
  private seen = new Map<string, number>();

  constructor(private cam: FollowCam, private k: { learner: () => Learner | null; sights: (eye: THREE.Vector3) => Sight[]; clear: (from: THREE.Vector3, to: THREE.Vector3, r: number) => boolean; onNew: (kind: string) => void }) {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    this.el.id = 'scope';
    this.el.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><filter id="sb"><feGaussianBlur stdDeviation="9"/></filter><mask id="sm"><rect x="-400" y="-400" width="2400" height="1700" fill="#fff"/><g filter="url(#sb)"><circle cx="560" cy="450" r="395"/><circle cx="1040" cy="450" r="395"/></g></mask></defs><rect x="-400" y="-400" width="2400" height="1700" fill="#0b0f1e" mask="url(#sm)"/></svg><svg class="ring" viewBox="-37 -37 74 74"><circle r="30" fill="none" stroke="#ffffff66" stroke-width="3"/><circle class="a" r="30" fill="none" stroke="#ffc928" stroke-width="6" stroke-linecap="round" stroke-dasharray="189" stroke-dashoffset="189" transform="rotate(-90)"/></svg><div class="n"></div><div class="card"></div>`;
    document.body.append(this.el); this.card = this.el.querySelector('.card')!; this.count = this.el.querySelector('.n')!; this.arc = this.el.querySelector('.a')!;
  }
  /** which way it looks and how far the view reaches, so far-away animals are drawn */
  dir(out = new THREE.Vector3()) { return out.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)); }
  open(yaw: number) { if (this.on) return; this.on = true; this.yaw = yaw; this.pitch = 0.02; this.fov = 15; this.fov0 = this.cam.camera.fov; this.el.style.display = 'block'; this.key = this.told = ''; this.dwell = 0; this.show(); }
  close() { if (!this.on) return; this.on = false; this.el.style.display = 'none'; this.card.classList.remove('on'); this.cam.camera.fov = this.fov0; this.cam.camera.updateProjectionMatrix(); this.cam.yaw = this.yaw + Math.PI; window.speechSynthesis?.cancel(); }
  private show() { const n = this.k.learner()?.p.spotted?.length ?? 0; this.count.textContent = `🔭 ${n} of ${Object.keys(FACTS).length} found`; }

  /** `eye`: the child's eyes. The stick, the keys and the mouse all turn it, the wheel (L1, R1) zooms. */
  update(dt: number, a: Actions, eye: THREE.Vector3) {
    const c = this.cam.camera, slow = this.fov / 45; this.fov = Math.max(4, Math.min(34, this.fov * Math.pow(1.14, a.zoom)));
    let best: Sight | null = null, bs = 1;
    this.look -= dt; if (this.look <= 0) { this.look = 0.12; this.list = this.k.sights(eye); }
    const d = this.dir(), v = new THREE.Vector3();
    for (const s of this.list) { v.copy(s.p).sub(eye); const n = v.length(); if (n < 1.5) continue; const ang = v.angleTo(d), give = Math.max(s.r / n * 1.3, (this.fov * Math.PI) / 180 * 0.2), sc = ang / give; if (sc < bs && this.k.clear(eye, s.p, s.r)) { bs = sc; best = s; } }
    // it slows down over an animal, so it is easy to keep in the middle, and follows it a little
    const stick = best ? 0.45 : 1; this.yaw -= (a.lookX * 0.9 + a.moveX * 1.5 * dt) * slow * 1.6 * stick; this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch - a.lookY * slow * 1.5 * stick + a.moveY * 1.1 * dt * slow * 1.6 * stick));
    if (best) { v.copy(best.p).sub(eye); const wy = Math.atan2(v.x, v.z) - this.yaw, wp = Math.atan2(v.y, Math.hypot(v.x, v.z)) - this.pitch, e = Math.min(1, dt * (Math.hypot(a.moveX, a.moveY) > 0.2 || a.lookX || a.lookY ? 0.6 : 2.6)); this.yaw += Math.atan2(Math.sin(wy), Math.cos(wy)) * e; this.pitch += wp * e; }
    c.position.copy(eye); c.up.set(0, 1, 0); c.lookAt(eye.clone().add(this.dir(v))); c.fov += (this.fov - c.fov) * Math.min(1, dt * 9); c.updateProjectionMatrix();
    const key = best ? best.kind + '|' + (best.name ?? '') : '';
    if (key && key === this.key) { this.dwell += dt; this.lost = 0; } else if (!key && this.key) { this.lost += dt; if (this.lost > 0.5) { this.key = ''; this.dwell = 0; } } else if (key) { this.key = key; this.dwell = 0; this.lost = 0; if (key !== this.told) { this.card.classList.remove('on'); } }
    if (!this.key && this.told) { this.told = ''; this.card.classList.remove('on'); }
    this.arc.style.strokeDashoffset = String(this.key && this.key !== this.told ? 189 * (1 - Math.min(1, this.dwell / 0.55)) : best ? 0 : 189);
    if (best && this.dwell > 0.55 && this.told !== key) { this.told = key; this.tell(best); }
  }
  private tell(s: Sight) {
    const f = FACTS[s.kind]; if (!f) return; const L = this.k.learner(), n = this.seen.get(s.kind) ?? Math.floor(Math.random() * f.facts.length); this.seen.set(s.kind, n + 1);
    const who = s.name ?? f.name, h = [...who].reduce((q, ch) => (q * 31 + ch.charCodeAt(0)) >>> 0, 7), own = s.kind === 'townie', fact = own ? `${who} ${f.facts[(h + (n >> 3)) % f.facts.length]}` : f.facts[n % f.facts.length], fresh = !!L && !(L.p.spotted ?? []).includes(s.kind);
    this.card.innerHTML = '<b></b><i></i><span></span>'; const [b, i, sp] = [...this.card.children] as HTMLElement[]; b.textContent = `${f.icon} ${who}`; i.textContent = fresh ? `⭐ New! ${f.what}` : f.what; sp.textContent = fact; this.card.classList.add('on');
    say(`${who}. ${fact}`, monsterVoice(5, 1)); if (fresh) { (L!.p.spotted ??= []).push(s.kind); L!.save(); this.k.onNew(s.kind); } this.show();
  }
}
