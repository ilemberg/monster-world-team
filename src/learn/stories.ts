// The books of the big library: 25 short stories made up for this game. Each has six pages with a
// picture and a few sentences that are read aloud, and one question at the end. `easy` books have
// short words and short sentences (for a 6 year old who starts to read); the others are longer
// (3rd grade: harder words, and a question that asks you to think).
//
// A picture is a line of text: the place first, then who and what is in it, with ";" between.
//   "night; gus 50 0 40 happy hop; 🎩 50 48 14 fly"
// means: at night, Gus in the middle (50 of 100), on the ground (0), 40 big, happy and hopping, and
// a hat above. A few things have a drawing of their own (THINGS in book.ts: bus, rocket, jar...). The words after the size are a mood, a way to move, and "flip". See src/ui/book.ts.
import { STORE_BOOKS, ownBook, type StoreShelf } from './storeBooks';

export type Shelf = 'silly' | 'space' | 'dino' | 'sea' | 'magic' | 'animal';
/** how a story monster looks: colour, shape, eyes, what is on its head, belly colour, extra */
export interface Look { c: string; s?: 'blob' | 'egg' | 'tall' | 'box' | 'drop' | 'ghost' | 'fish' | 'snail'; e?: 1 | 2 | 3; top?: 'horns' | 'ears' | 'antenna' | 'spikes' | 'bow' | 'hair' | 'crown' | 'leaf' | 'hat' | 'cap'; b?: string; x?: 'glasses' | 'trunk' | 'wings' | 'cape' | 'mustache' | 'tail' | 'scarf' | 'claws' }
export interface Story {
  id: string; title: string; icon: string; color: string; shelf: Shelf | StoreShelf | 'mine'; easy: boolean; who: Record<string, Look>;
  /** [picture, words] */ pages: [string, string][];
  /** the question, the right answer, two wrong ones */ q: [string, string, string, string];
  /** a new word and what it means */ word?: [string, string];
}

export const SHELVES: Record<Shelf, { name: string; icon: string; color: number }> = {
  silly: { name: 'Silly stories', icon: '🤪', color: 0xf2b035 }, space: { name: 'Space stories', icon: '🚀', color: 0x5b5fd6 }, dino: { name: 'Dino stories', icon: '🦕', color: 0x57a84f },
  sea: { name: 'Sea stories', icon: '🐙', color: 0x2f9fc4 }, magic: { name: 'Magic stories', icon: '✨', color: 0xa255c8 }, animal: { name: 'Animal stories', icon: '🐻', color: 0xe06a3c },
};

export const STORIES: Story[] = [
  // ------------------------------------------------------------------ easy books
  { id: 'hat', title: 'The Hat That Hopped', icon: '🎩', color: '#e2574c', shelf: 'silly', easy: true, who: { gus: { c: '#ff9a3c', s: 'blob', e: 1, b: '#ffd9a8', top: 'horns' }, frog: { c: '#5cc86a', s: 'blob', e: 2, b: '#d8f7c8' } }, pages: [
    ['park; gus 50 0 44 happy bob; 🎩 50 38 22 bob', 'Gus has a big black hat. He puts it on.'],
    ['park; gus 30 0 40 wow bob; 🎩 62 14 22 hop', 'The hat hops off! Hop, hop, hop!'],
    ['road; gus 24 0 38 wow run; 🎩 74 6 22 hop', 'Gus runs. The hat runs too!'],
    ['pond; frog 66 0 34 laugh hop; 🎩 66 28 20 hop; gus 22 0 36 mad bob', 'The hat sits on a frog. "My hat!" says the frog.'],
    ['pond; 🦆 50 2 26 bob; 🎩 50 34 24 fly; gus 18 0 34 wow bob; frog 84 0 28 wow bob', 'Gus lifts the hat. Look! A duck is in it!'],
    ['park; gus 50 0 42 laugh hop; frog 24 0 30 happy hop; 🦆 78 0 22 hop; 🎩 50 36 20 hop; 🎈 90 50 18 fly', 'Now Gus has a hat, a frog and a duck. What a good day!'],
  ], q: ['What was in the hat?', 'A duck', 'A dog', 'A bug'] },

  { id: 'soup', title: 'Moon Soup', icon: '🍲', color: '#4a4fb8', shelf: 'space', easy: true, who: { zib: { c: '#8fe07a', s: 'egg', e: 3, b: '#e4ffd8', top: 'antenna' } }, pages: [
    ['moon; zib 40 0 44 sad bob; 🌍 82 66 26 still', 'Zib lives on the moon. Zib wants hot soup.'],
    ['moon; zib 26 0 40 happy bob; 🍲 62 0 40 still; ⭐ 62 48 18 fly', 'He puts in a star. Plop!'],
    ['moon; zib 26 0 40 happy bob; 🍲 62 0 40 still; 🧦 62 46 18 fly', 'He puts in a red sock. Plop!'],
    ['moon; zib 34 0 42 wow bob; 🍲 64 0 42 shake; ✨ 64 44 20 fly; ✨ 78 30 14 fly', 'He mixes and mixes. The soup glows!'],
    ['moon; zib 50 0 52 laugh bob; ✨ 50 3 18 spin; ✨ 24 44 14 fly; ✨ 78 44 14 fly', 'Zib has a sip. Now his tummy glows too!'],
    ['night; zib 50 0 46 sleep bob; 🌙 82 66 24 still; ✨ 50 3 16 spin', 'Zib is the best night light on the moon. Good night, Zib!'],
  ], q: ['What did Zib put in the soup?', 'A star and a sock', 'A fish and a hat', 'A rock and a bug'] },

  { id: 'dot', title: 'Dot the Tiny Dino', icon: '🦕', color: '#57a84f', shelf: 'dino', easy: true, who: { dot: { c: '#ff7fb0', s: 'drop', e: 2, b: '#ffd9e8', top: 'spikes', x: 'tail' }, big: { c: '#4fa868', s: 'drop', e: 2, b: '#d0f0c0', top: 'spikes', x: 'tail' }, bo: { c: '#7a86e0', s: 'drop', e: 2, b: '#dfe3ff', top: 'horns', x: 'tail' } }, pages: [
    ['jungle; dot 32 0 20 happy hop; big 70 0 60 happy bob', 'Dot is a very small dino.'],
    ['jungle; big 72 0 60 laugh bob; bo 44 0 54 laugh bob; dot 14 0 20 wow hop', 'The big dinos say, "ROAR!" Dot says, "Eep!"'],
    ['mud; big 70 -18 58 scared shake; bo 40 -18 52 scared shake; dot 12 0 20 wow bob', 'Oh no! The big dinos are stuck in the mud!'],
    ['mud; dot 46 4 22 proud run; big 84 -20 50 scared shake', 'Dot is small. She can run on top of the mud!'],
    ['mud; dot 18 0 24 mad shake; 🌿 46 12 26 shake; big 78 -8 54 wow shake', 'She gets a long, long vine. Pull, Dot, pull!'],
    ['jungle; big 50 0 58 laugh bob; dot 58 52 20 laugh hop; bo 82 0 46 laugh hop; 🎉 16 40 24 spin', 'The big dinos are out! They all say, "Eep! Eep! Eep!"'],
  ], q: ['How did Dot help?', 'She got a vine to pull', 'She made it rain', 'She went to bed'] },

  { id: 'finn', title: 'Shh! Finn Wants to Sleep', icon: '🐟', color: '#2f9fc4', shelf: 'sea', easy: true, who: { finn: { c: '#ffb03c', s: 'fish', e: 2, b: '#ffe2a8' }, crab: { c: '#e85a4a', s: 'blob', e: 2, x: 'claws' }, whale: { c: '#5a8ee0', s: 'fish', e: 2, b: '#d8e8ff' } }, pages: [
    ['under; finn 50 26 34 sleep swim; 🌙 84 72 18 still', 'Finn is a fish. It is time for bed.'],
    ['under; finn 30 24 32 mad swim; whale 78 34 54 laugh swim; crab 56 0 24 laugh hop', 'But the sea is loud! Splash! Bop! Glub!'],
    ['under; finn 30 20 32 mad swim flip; crab 68 0 34 wow bob', '"Stop!" says Finn. The crab stops.'],
    ['under; finn 24 20 30 mad swim flip; whale 70 26 62 wow swim', '"Stop!" says Finn. The big whale stops.'],
    ['under; finn 50 26 34 wow swim; 🐚 20 2 16 still; coral 84 0 28 still', 'Now it is still. It is TOO still! Finn can not sleep.'],
    ['under; finn 46 30 32 sleep swim; whale 78 18 46 sleep swim; crab 18 0 24 sleep bob; note 40 64 14 fly; note 60 70 12 fly', 'So Finn sings a song. Soon they all sleep. Good night, sea.'],
  ], q: ['Why was Finn mad?', 'The sea was too loud', 'He lost his hat', 'He had no lunch'] },

  { id: 'burp', title: 'The Big, Big Burp', icon: '💨', color: '#f2b035', shelf: 'silly', easy: true, who: { max: { c: '#5cc0e8', s: 'blob', e: 2, b: '#d8f2ff', top: 'hair' }, mim: { c: '#c07be0', s: 'egg', e: 1, b: '#eedaff', top: 'bow' } }, pages: [
    ['kitchen; max 50 0 48 happy bob; 🌭 22 24 18 bob; 🎂 80 20 24 bob', 'Max ate ten hot dogs and a cake.'],
    ['kitchen; max 50 0 52 wow shake; 💢 74 44 14 shake', 'His tummy said, "Grum, grum, grum!"'],
    ['park; max 40 0 48 scared shake; 💨 74 34 40 blow', 'Up, up, up came a big, big BURP!'],
    ['park; max 20 0 40 wow bob; 🎩 52 50 18 fly; 🦆 72 58 18 fly; 🦆 88 40 16 fly; mim 60 0 30 wow bob', 'It blew the hats off! It blew the ducks up!'],
    ['park; max 28 0 42 laugh hop; ☁️ 86 70 30 blow; ☀️ 60 66 28 spin', 'It blew the rain cloud away. Out came the sun!'],
    ['park; max 40 0 44 laugh hop; mim 70 0 34 laugh hop; 🎂 18 0 26 bob; ☀️ 84 68 22 spin', '"Yay for Max!" they said. "Have more cake!"'],
  ], q: ['What did the burp do at the end?', 'It blew the rain away', 'It broke a bus', 'It made it snow'] },

  { id: 'bus', title: 'The Bug Bus', icon: '🚌', color: '#e06a3c', shelf: 'animal', easy: true, who: { sam: { c: '#a8d860', s: 'snail', e: 2, b: '#e08a4a' }, bug: { c: '#e2574c', s: 'blob', e: 2, top: 'antenna' }, bee: { c: '#ffcf3c', s: 'blob', e: 2, top: 'antenna', x: 'wings' } }, pages: [
    ['road; bus 50 0 50 bob; 🐞 20 0 14 hop; 🐝 80 46 14 fly; 🐜 88 0 12 hop', 'The bug bus is red. Ten bugs get on.'],
    ['road; bus 72 0 46 bob; sam 20 0 30 wow bob', '"Stop!" says Sam the snail. Sam is slow.'],
    ['road; bus 72 0 46 still; bug 46 0 24 mad bob; bee 58 44 18 mad fly; sam 14 0 26 happy bob', 'The bugs wait, and wait, and wait.'],
    ['mud; bus 56 -10 50 shake; bug 18 0 24 scared bob', 'At last they go. Oh no! The bus is stuck in the mud!'],
    ['mud; sam 74 0 34 proud run; 💧 58 0 14 still; 💧 46 0 12 still; bus 24 -4 46 shake', 'Sam makes a wet, slick trail. The bus slides out!'],
    ['road; bus 40 0 48 bob; sam 78 0 30 laugh hop; bee 60 56 18 laugh fly; bug 14 0 20 laugh hop', '"Thank you, Sam! Next time, we will wait for you!"'],
  ], q: ['How did Sam get the bus out?', 'With his slick trail', 'With a big rope', 'With a red flag'] },

  { id: 'toast', title: 'A Pet for Pip', icon: '🐲', color: '#a255c8', shelf: 'magic', easy: true, who: { pip: { c: '#ffd23c', s: 'egg', e: 2, b: '#fff2c0', top: 'ears' }, dra: { c: '#e8624a', s: 'drop', e: 2, b: '#ffd8b0', top: 'horns', x: 'wings' } }, pages: [
    ['room; pip 34 0 40 happy bob; 🥚 66 0 30 shake', 'Pip has an egg. Pip rubs the egg.'],
    ['room; pip 26 0 38 wow hop; dra 64 0 26 happy hop; 💥 64 20 40 grow', 'Crack! Out pops a wing. Out pops a leg.'],
    ['room; dra 42 0 34 scared shake; 🔥 70 10 26 blow; pip 16 0 34 wow bob', 'It is a tiny dragon! "Ah, ah, ACHOO!" Fire!'],
    ['kitchen; dra 28 0 34 happy bob; 🔥 50 8 20 blow; 🍞 74 6 28 bob', 'The fire hits the bread. It is toast! Yum!'],
    ['kitchen; dra 24 0 32 proud bob; 🔥 46 14 14 blow; 🎂 70 0 38 bob; pip 90 0 34 laugh hop', 'The fire hits the cake. All the candles are lit!'],
    ['room; pip 38 0 40 laugh hop; dra 66 0 32 laugh hop; ❤️ 52 50 18 grow', 'Pip names him Toast. He is the best pet.'],
  ], q: ['Why is the pet named Toast?', 'He made toast with fire', 'He is a slice of bread', 'He sleeps in a box'] },

  { id: 'socks', title: 'Ten Wet Socks', icon: '🧦', color: '#f28a35', shelf: 'silly', easy: true, who: { bop: { c: '#6fd0a8', s: 'tall', e: 2, b: '#dcf7ec', top: 'cap' } }, pages: [
    ['room; bop 34 0 50 sad bob; 🧦 62 0 18 still; 🧦 76 0 18 still; 🧦 88 0 16 still', 'Mom says, "Pick up the socks." Bop picks up one sock.'],
    ['room; bop 30 0 50 wow bob; 🧦 62 24 30 shake; 👃 63 34 9 shake', 'The sock wiggles! It has a nose!'],
    ['room; 🧦 20 0 20 hop; 🧦 36 0 20 hop; 🧦 52 0 20 hop; 🧦 68 0 20 hop; 🚪 90 0 44 still', 'Ten socks wiggle. They hop to the door!'],
    ['kitchen; 🛁 62 0 44 still; 🧦 50 34 18 hop; 🧦 72 40 18 hop; 💦 86 34 20 blow; bop 18 0 46 wow bob', 'They hop in the tub. Splash, splash, splash!'],
    ['room; 🛏️ 58 0 50 still; 🧦 50 22 16 bob; 🧦 66 22 16 bob; 💤 82 48 18 fly', 'Now the socks are clean. The socks go to bed.'],
    ['room; bop 44 0 50 scared shake; 👟 72 0 20 run; 👟 90 0 20 run', 'Bop looks down. "Oh no! Where do my shoes go?"'],
  ], q: ['Where did the socks get clean?', 'In the tub', 'In the mud', 'In the bed'] },

  { id: 'yeti', title: 'Yeti and the Snow Pal', icon: '⛄', color: '#6aa8d8', shelf: 'animal', easy: true, who: { yeti: { c: '#dfe9f7', s: 'tall', e: 2, b: '#9fc4e8', top: 'horns' } }, pages: [
    ['snow; yeti 50 0 58 sad bob; 🌨️ 20 66 24 bob', 'Yeti is big. Yeti is all alone.'],
    ['snow; yeti 30 0 54 happy bob; ⚪ 66 0 34 spin', 'He rolls a ball of snow. He rolls two more.'],
    ['snow; yeti 34 0 54 happy bob; ⛄ 68 0 50 still; 🥕 50 32 12 fly', 'He gives it a nose. He gives it a big hug.'],
    ['night; yeti 26 0 52 wow bob; ⛄ 66 0 52 hop; ✨ 84 44 18 fly', 'At night, the snow pal winks at him!'],
    ['snow; 🛷 50 4 30 run; yeti 44 14 44 laugh run; ⛄ 64 14 34 hop', 'They sled. They slip. They sing.'],
    ['cave; yeti 38 0 54 laugh bob; ⛄ 66 0 46 bob; ❤️ 52 58 16 grow; ☀️ 90 66 20 spin', 'Then the sun is hot. Quick! Into the ice cave! Now they are pals all year.'],
  ], q: ['Where did they go when it got hot?', 'Into the ice cave', 'To the shop', 'Up a tree'] },

  { id: 'rocket', title: 'The Little Red Rocket', icon: '🚀', color: '#e2574c', shelf: 'space', easy: true, who: { mo: { c: '#7fd0ff', s: 'blob', e: 1, b: '#e0f5ff', top: 'antenna' } }, pages: [
    ['launch; rocket 50 0 60 shake; mo 20 0 24 happy hop', 'The little rocket is red. It wants to go up.'],
    ['launch; rocket 50 10 56 shake; 💨 50 -8 40 blow; mo 18 0 24 wow bob', 'Five, four, three, two, one... POP!'],
    ['space; rocket 50 30 40 fly tilt; ⭐ 16 60 12 spin; ⭐ 82 24 12 spin', 'Up, up, up! It zips past the sun.'],
    ['space; rocket 30 30 34 bob tilt; ⭐ 70 24 34 sad shake; ☄️ 88 66 20 fly', 'A little star is lost. It wants to go home.'],
    ['space; rocket 46 30 40 fly tilt; ⭐ 40 58 18 hop; 🌙 84 60 30 still', '"Hop on my back!" says the rocket. Zip!'],
    ['night; rocket 24 0 40 bob; ⭐ 60 62 28 spin; ✨ 76 50 14 fly; mo 50 0 26 laugh hop', 'Now the star is home. It winks at the rocket each night.'],
  ], q: ['Who did the rocket help?', 'A lost star', 'A sad cat', 'A red bus'] },

  { id: 'cab', title: 'Crab Wants a Cab', icon: '🦀', color: '#2f9fc4', shelf: 'sea', easy: true, who: { crab: { c: '#ff6a4a', s: 'blob', e: 2, x: 'claws', b: '#ffc0a0' }, squid: { c: '#b88af0', s: 'ghost', e: 2, top: 'hat' } }, pages: [
    ['beach; crab 50 0 40 sad bob; ☀️ 84 66 24 spin', 'Crab wants a cab. The sand is hot, hot, hot!'],
    ['beach; crab 26 0 34 mad bob; 🐢 64 0 34 bob', '"Are you a cab?" "No," says the turtle. "I am a nap."'],
    ['beach; crab 26 0 34 mad bob; 🐚 66 0 36 still', '"Are you a cab?" "No," says the shell. "I am a shell!"'],
    ['beach; crab 22 0 34 wow bob; squid 62 0 50 happy sway', 'Then comes Squid in a black hat. "I am a cab!" says Squid.'],
    ['under; squid 50 20 50 laugh swim; crab 50 56 24 laugh hop', 'Zoom! They zip and dip and flip in the sea.'],
    ['under; crab 34 0 38 laugh hop; squid 70 8 46 happy sway; coin 52 30 16 fly', '"That was fun!" says Crab. "Now, where was I going?"'],
  ], q: ['Who was the cab?', 'Squid', 'Turtle', 'Shell'] },

  { id: 'egg', title: 'Who Took My Egg?', icon: '🥚', color: '#8a9a3c', shelf: 'dino', easy: true, who: { mum: { c: '#f0924a', s: 'drop', e: 2, b: '#ffe0b8', top: 'spikes', x: 'tail' }, rex: { c: '#6a8ae0', s: 'drop', e: 2, b: '#dce4ff', top: 'horns', x: 'tail' }, baby: { c: '#ffd86a', s: 'drop', e: 2, top: 'spikes' } }, pages: [
    ['jungle; mum 40 0 58 scared shake; nest 74 0 28 still', 'Mom looks in the nest. The egg is gone!'],
    ['jungle; mum 26 0 52 mad bob; rex 70 0 50 wow bob', '"Rex! Did you take my egg?" "No!" says Rex.'],
    ['jungle; 🥚 40 0 20 run; 👣 62 0 14 still; 👣 76 0 14 still; 👣 88 0 14 still', 'They see little feet in the mud. Who has little feet?'],
    ['jungle; 🥚 56 0 30 hop; rex 88 0 44 wow bob; mum 18 0 48 wow bob', 'Look! The egg has legs! The egg can run!'],
    ['pond; 🥚 58 18 28 fly; 💦 58 0 30 blow; mum 20 0 48 scared bob', 'Hop, hop, hop, SPLASH! Crack!'],
    ['pond; baby 54 0 28 laugh hop; mum 26 0 54 laugh bob; rex 84 0 44 laugh bob; ❤️ 44 56 16 grow', '"Mom!" says the baby. "I wanted to see the pond!"'],
  ], q: ['Who took the egg?', 'No one. The egg ran!', 'Rex took it', 'A fox took it'] },

  // ------------------------------------------------------------------ longer books
  { id: 'cheese', title: 'Detective Snout and the Missing Moon Cheese', icon: '🕵️', color: '#7a5a3a', shelf: 'silly', easy: false, who: { snout: { c: '#c98a5a', s: 'egg', e: 2, b: '#f0d8b8', top: 'hat', x: 'mustache' }, mayor: { c: '#6fc8a0', s: 'tall', e: 2, b: '#d8f5e6', top: 'crown' }, tilly: { c: '#ff9ac0', s: 'blob', e: 2, b: '#ffe0ec', top: 'bow' }, grub: { c: '#8f8fe8', s: 'tall', e: 1, b: '#dcdcff', top: 'horns' } }, pages: [
    ['city; mayor 34 0 54 scared shake; snout 70 0 46 proud bob; 🧀 90 60 0 still', 'The mayor called Detective Snout at midnight. "The Moon Cheese is missing!" she cried. "It is as big as a bathtub, and the party is tomorrow!"'],
    ['room; snout 34 0 48 mad bob; 🔍 54 26 24 sway; 👣 78 0 14 still; 👣 90 0 14 still', 'Snout looked at the empty table. He found three clues: crumbs on the floor, a wet footprint, and a long pink ribbon.'],
    ['street; snout 24 0 44 mad bob; grub 66 0 54 wow bob; 🥾 84 0 18 still', 'First he visited Grub. "I was asleep!" said Grub. "And my boots are dry." Snout touched the boots. It was true.'],
    ['street; snout 22 0 44 wow bob; tilly 62 0 44 scared shake; 💧 78 0 14 still; 🎀 86 24 14 bob', 'Next he visited Tilly. Her shoes were soaking wet, and there was only one ribbon in her hair. "Where is the other one?" asked Snout.'],
    ['kitchen; tilly 24 0 42 sad bob; 🧀 58 0 50 still; 🐭 50 44 12 hop; 🐭 64 46 12 hop; 🐭 82 0 14 hop', 'Tilly opened her cellar door. Forty tiny mice were sitting on the cheese! "They were hungry and cold in the rain," she whispered. "I only wanted to help."'],
    ['party; mayor 26 0 50 laugh hop; snout 50 0 42 laugh hop; tilly 74 0 38 laugh hop; 🧀 90 0 26 still; 🐭 62 0 12 hop; 🐭 38 0 12 hop', 'The mayor was quiet for a moment. Then she smiled. "Next time, just ask! There is plenty for everyone." And that night, forty mice danced at the party.'],
  ], q: ['Why did Tilly take the cheese?', 'To help the hungry mice', 'To win a prize', 'To make the mayor sad'], word: ['cellar', 'a room under a house where people keep food'] },

  { id: 'dark', title: 'The Dragon Who Was Afraid of the Dark', icon: '🐉', color: '#6a4fb8', shelf: 'magic', easy: false, who: { ember: { c: '#d8504a', s: 'drop', e: 2, b: '#ffc890', top: 'horns', x: 'wings' }, bat: { c: '#6a5a8a', s: 'blob', e: 2, top: 'ears', x: 'wings' } }, pages: [
    ['cave; ember 50 0 56 scared shake; 👀 84 40 14 still', 'Ember was a big, strong dragon with teeth like swords. But she had a secret. When the sun went down, her knees began to shake.'],
    ['cave; ember 44 0 52 wow bob; 🔥 74 20 24 blow; 🕯️ 14 0 20 still; 🕯️ 90 0 20 still', 'Every night she lit a hundred candles. She breathed fire until her throat was sore. She was always too tired to play in the morning.'],
    ['cave; ember 34 0 50 wow bob; bat 72 40 26 happy fly; 💨 54 20 20 blow', 'One night the wind blew out every candle. "Who is there?" squeaked Ember. "Only me," said a small voice. "I am Pim. I am a bat. The dark is my favorite!"'],
    ['night; ember 34 0 48 scared bob; bat 60 48 24 happy fly; ⭐ 20 70 10 spin; ⭐ 80 66 12 spin; ⭐ 90 44 8 spin', '"Your favorite? Why?" asked Ember. "Come outside," said Pim. "Shut your eyes, count to ten, and then look up."'],
    ['stars; ember 40 0 48 wow bob; bat 68 26 22 proud fly; 🌠 80 64 22 fly', 'Ember counted. She looked up. The sky was full of stars, more than all her candles. "They were always here," said Pim. "Your fire was too bright to see them."'],
    ['stars; ember 44 0 52 sleep bob; bat 54 46 20 sleep bob; 💤 74 50 18 fly', 'That night Ember lit just one candle. The next night she lit none. The dark was not empty after all. It was full of things that glow.'],
  ], q: ['Why could Ember not see the stars before?', 'Her own fire was too bright', 'It was always cloudy', 'She had no window'], word: ['favorite', 'the one you like best'] },

  { id: 'sunset', title: 'The Robot Who Collected Sunsets', icon: '🤖', color: '#e8762e', shelf: 'space', easy: false, who: { unit: { c: '#9fb4c8', s: 'box', e: 2, top: 'antenna', b: '#4a5a78' }, rosa: { c: '#ff8f6a', s: 'blob', e: 2, b: '#ffdcc8', top: 'hair' } }, pages: [
    ['mars; unit 50 0 48 happy bob; 🪐 82 64 24 still', 'Unit Seven lived alone on a small red planet. Its job was to count rocks. It had counted nine million, and every one of them was a rock.'],
    ['sunset; unit 34 0 46 wow bob', 'One evening Unit Seven looked up by accident. The sky was orange, pink and gold. The robot forgot its number. It had to start again at one, and it did not mind at all.'],
    ['sunset; unit 34 0 46 happy bob; jar 66 0 26 bob; ✨ 66 10 14 spin', 'So it built a special jar and caught a sunset. Then it caught another. Soon there were a hundred jars on the shelf, glowing like honey.'],
    ['mars; rosa 66 0 38 sad bob; 🚀 88 0 40 still; unit 28 0 46 wow bob', 'Then a rocket landed with a bump. A pilot named Rosa climbed out. "My lights are broken," she said. "I cannot fly home in the dark."'],
    ['night; unit 30 0 46 proud bob; jar 52 10 20 hop; ✨ 52 18 14 spin; rosa 74 0 36 laugh hop', 'Unit Seven looked at its beautiful jars. Then it opened them, one by one, inside the rocket. The whole ship shone like morning.'],
    ['sunset; unit 40 0 46 laugh bob; 💌 68 30 20 fly; 🚀 88 66 18 fly', 'The shelf was empty, but not for long. Every week a letter came from Rosa. Unit Seven put them in the jars. They glowed just as well.'],
  ], q: ['What did Unit Seven keep in the jars at the end?', 'Letters from Rosa', 'Red rocks', 'Moon dust'], word: ['by accident', 'when you do something without meaning to'] },

  { id: 'cookie', title: 'Captain Crumb and the Cookie Island', icon: '🏴‍☠️', color: '#c9803a', shelf: 'sea', easy: false, who: { cap: { c: '#5aa8d8', s: 'blob', e: 1, b: '#d0ecff', top: 'hat', x: 'mustache' }, parrot: { c: '#5cd06a', s: 'egg', e: 2, x: 'wings', top: 'hair' } }, pages: [
    ['ocean; ⛵ 50 4 56 sway; cap 50 20 26 proud sway; parrot 74 56 16 happy fly', 'Captain Crumb had a map, a boat, and a very empty stomach. "Somewhere out there," she said, "is an island made of cookies."'],
    ['storm; ⛵ 50 0 54 shake; cap 50 18 24 scared shake; ⚡ 82 56 26 shake; parrot 24 40 16 scared fly', 'A storm shook the boat for three days. The parrot was sick. The map blew away. "Turn back!" squawked the parrot. "Not yet," said the captain.'],
    ['beach; 🍪 70 -16 80 still; cap 30 0 38 laugh hop; parrot 50 44 16 wow fly', 'On the fourth morning they smelled butter and sugar. The beach was brown sugar. The rocks were chocolate chips. It was true!'],
    ['beach; cap 40 0 44 laugh bob; 🍪 66 20 24 bob; 🍪 84 0 22 still; parrot 16 0 24 laugh hop', 'They ate a palm tree. They ate a hill. "Fill the boat!" yelled Captain Crumb. They ate all day long, and nobody looked at the ground.'],
    ['ocean; 🍪 50 -14 34 shake; cap 50 12 28 scared shake; parrot 72 44 16 mad fly', 'That night their feet got wet. The island was tiny! "We ate the ground we were standing on," groaned the parrot. There was one cookie left.'],
    ['beach; 🍪 28 -6 34 grow; 🌱 28 26 14 grow; cap 60 0 40 happy bob; 💧 40 30 12 fly; parrot 82 0 22 happy hop', 'The captain was hungry. But she planted that last cookie in the wet sand, and she waited. By spring there was a new island. This time, they took only two each.'],
  ], q: ['What did the captain learn?', 'Do not take everything at once', 'Cookies float on water', 'Parrots like storms'], word: ['groaned', 'made a long, low, unhappy sound'] },

  { id: 'giggle', title: 'The Town That Ran Out of Giggles', icon: '😂', color: '#f2b035', shelf: 'silly', easy: false, who: { nan: { c: '#d08ae8', s: 'egg', e: 2, b: '#f2dcff', top: 'hair', x: 'glasses' }, kid: { c: '#6fd8c0', s: 'blob', e: 2, b: '#dcfaf2', top: 'antenna' }, man: { c: '#e8a05a', s: 'tall', e: 2, b: '#ffe6c8', top: 'hat' } }, pages: [
    ['city; man 34 0 54 sad bob; nan 68 0 42 sad bob; 🌧️ 50 68 24 bob', 'In Bumbletown, the giggles ran out on a Tuesday. Clowns fell over and nobody laughed. Even the hyenas at the zoo said, "Hmm."'],
    ['city; kid 28 0 36 wow bob; man 62 0 52 sad bob; 🔧 80 20 18 sway', 'The town called an engineer. He checked the pipes, the wires and the weather. "Everything works," he said. "You must have used them all up."'],
    ['street; kid 34 0 38 mad bob; 📖 62 20 22 bob; 🎩 82 22 20 bob', 'A girl named Kit did not believe him. She tried jokes. She tried funny hats. She even read the dictionary in a duck voice. Nothing happened.'],
    ['street; kid 38 0 40 sad bob; 🐕 74 0 30 bob', 'Tired out, Kit sat down on the step. A little dog sat down next to her. Then it sneezed so hard that it rolled over backward and looked very surprised.'],
    ['street; kid 34 0 42 laugh shake; 🐕 66 0 30 spin; nan 88 0 38 laugh shake', 'A tiny sound came out of Kit. "Hee!" Her grandma heard it. "Hee hee!" said Grandma. The man next door heard them both. "Ha!" he said.'],
    ['party; kid 50 0 42 laugh hop; nan 24 0 42 laugh hop; man 78 0 50 laugh hop; 🐕 62 0 18 hop; 🎉 88 58 20 spin', 'By lunch the whole town was howling. The giggles had never run out at all. They were just waiting for somebody to catch the first one.'],
  ], q: ['What does the story say about giggles?', 'They spread from one to another', 'They come from pipes', 'You can only use ten a day'], word: ['engineer', 'a person who plans, builds and fixes things'] },

  { id: 'umbrella', title: "Professor Whisker's Time Umbrella", icon: '☂️', color: '#4a8a5a', shelf: 'dino', easy: false, who: { prof: { c: '#b8a89a', s: 'egg', e: 2, b: '#f2e8dc', top: 'ears', x: 'glasses' }, ty: { c: '#7ac86a', s: 'blob', e: 2, b: '#e2f7d8', top: 'cap' }, trex: { c: '#8a6a4a', s: 'drop', e: 2, b: '#e8d0a8', top: 'spikes', x: 'tail' } }, pages: [
    ['room; prof 34 0 44 proud bob; ty 66 0 36 wow bob; ☂️ 50 46 30 sway', '"It looks like an umbrella," said Ty. "It IS an umbrella," said Professor Whisker. "But if you open it indoors, it goes back in time. Hold on tight!" WHOOSH!'],
    ['jungle; prof 24 0 40 wow bob; ty 42 0 32 wow hop; 🦕 78 0 70 bob; ☂️ 24 40 20 sway', 'The room was gone. They stood in warm green ferns. A neck as long as a bus reached over their heads. "Plant eater," whispered the professor. "Look at the flat teeth."'],
    ['jungle; trex 72 0 62 mad bob; ty 26 0 32 scared shake; prof 12 0 38 scared shake', 'Then the ground went BOOM. BOOM. BOOM. "And that one?" asked Ty. The professor cleaned his glasses. "Sharp teeth. Meat eater. Now we run."'],
    ['jungle; ty 30 0 34 wow run; prof 14 0 38 scared run; trex 78 0 56 mad run; ☂️ 48 0 18 shake', 'They ran past a volcano. They ran under a giant dragonfly. But the umbrella was stuck in a bush, and the T. rex was right behind them!'],
    ['jungle; ty 28 0 36 proud bob; trex 70 0 58 laugh shake; feather 48 30 20 shake', 'Ty had an idea. He pulled a long feather from the bush and tickled the giant foot. The T. rex giggled. It fell on its back and kicked its little arms in the air.'],
    ['room; ty 34 0 36 laugh hop; prof 60 0 44 laugh hop; ☂️ 84 0 24 still; feather 48 36 12 fly', 'WHOOSH! They were home in time for tea. "Nobody will believe us," said Ty. The professor smiled and pointed. The feather was still in Ty\'s hand.'],
  ], q: ['How did the professor know the first dino ate plants?', 'It had flat teeth', 'It was green', 'It told him so'], word: ['whispered', 'said something in a very quiet voice'] },

  { id: 'seed', title: 'The Elephant Seed', icon: '🌱', color: '#6a9a4a', shelf: 'animal', easy: false, who: { mira: { c: '#a8b4c8', s: 'blob', e: 2, b: '#e2e8f2', top: 'ears', x: 'trunk' }, fox: { c: '#f0843c', s: 'egg', e: 2, b: '#ffe6cc', top: 'ears', x: 'tail' }, owl: { c: '#a07850', s: 'egg', e: 2, b: '#ead2b0', top: 'horns', x: 'glasses' } }, pages: [
    ['desert; mira 40 0 40 happy bob; 🌰 66 0 16 still; owl 86 0 34 proud bob', 'It had not rained for a year. Mira, the smallest elephant, found one seed. "Plant it," said the old owl. "But a seed is a promise. You must keep it every day."'],
    ['desert; mira 30 0 40 wow bob; 💧 50 20 12 bob; 🌵 86 0 34 still', 'Each morning Mira walked an hour to the last well. Each morning she carried home one trunk of water. She gave half to the seed.'],
    ['desert; mira 28 0 38 sad bob; fox 66 0 38 laugh shake', '"Silly elephant!" laughed the fox. "All that walking for a bump in the dirt!" Mira was thirsty and her feet hurt. But a promise is a promise.'],
    ['desert; 🌱 56 0 24 grow; mira 28 0 40 laugh hop', 'On day forty, a green leaf waved hello. On day one hundred, it was taller than Mira. On day two hundred, it was taller than her mother.'],
    ['farm; 🌳 54 0 86 sway; mira 20 0 34 happy bob; fox 84 0 32 sad bob; ☀️ 90 72 18 spin', 'Summer came, hot as an oven. The only shade in the land was under one tree. All the animals came to sit there. The fox came last and could not look up.'],
    ['farm; 🌳 52 0 86 sway; mira 30 0 34 laugh bob; fox 72 0 32 happy bob; 🥭 50 30 12 bob; owl 88 0 28 proud bob', '"There is room," said Mira. The fox sat down. After a while he said, "Tomorrow, may I carry the water?" And that is how the forest began.'],
  ], q: ['Why could the fox not look up?', 'He felt bad for laughing', 'He was asleep', 'The sun was behind him'], word: ['promise', 'when you say you will surely do something'] },

  { id: 'giant', title: 'The Smallest Giant', icon: '🦶', color: '#a255c8', shelf: 'magic', easy: false, who: { tom: { c: '#8fb85a', s: 'tall', e: 2, b: '#e6f2cc', top: 'hair' }, dad: { c: '#6a9a6a', s: 'tall', e: 1, b: '#d2e8d0', top: 'horns' }, mole: { c: '#7a6a8a', s: 'blob', e: 2, b: '#e6dcf0', x: 'glasses' } }, pages: [
    ['mountain; dad 68 0 90 laugh bob; tom 26 0 28 sad bob', 'All giants are tall. Tom was not. His brothers could tie clouds in knots. Tom could only just reach the jam.'],
    ['mountain; dad 74 0 88 proud bob; tom 26 0 28 mad bob; rock 50 0 30 still', 'On Giant Day everyone had to do something big. One brother threw a hill. One brother drank a lake. Tom tried to lift a rock and sat down hard.'],
    ['cave; mole 60 0 34 scared shake; tom 28 0 36 wow bob; 💧 80 40 14 bob', 'Then he heard crying. It came from a crack in the ground. "Help!" said a mole. "The lake is gone! Our tunnels are dry, and the door is jammed!"'],
    ['mountain; dad 60 0 88 sad shake; tom 22 0 28 wow bob', 'The big giants wanted to help. But their fingers were too fat for the crack, and when they stamped, the tunnels shook. "Stop!" cried the moles.'],
    ['cave; tom 40 0 36 proud run; mole 72 0 32 laugh hop; 🔦 54 18 14 bob', 'Tom looked at the crack. He looked at his hands. He was exactly the right size. He slid down, unjammed the door, and led ninety moles up to the river.'],
    ['mountain; tom 44 26 30 laugh hop; dad 44 0 60 laugh bob; mole 80 0 28 laugh hop; 🏅 66 40 18 spin', 'That year the prize for the biggest thing went to the smallest giant. He wore it on his chest. It covered him all the way down to his knees.'],
  ], q: ['Why was Tom the one who could help?', 'He was small enough to fit', 'He was the loudest', 'He could tie clouds'], word: ['exactly', 'just right, not more and not less'] },

  { id: 'letter', title: 'A Letter from the Deep', icon: '✉️', color: '#2f7fa8', shelf: 'sea', easy: false, who: { lou: { c: '#ffb86a', s: 'egg', e: 2, b: '#ffeccc', top: 'cap' }, kra: { c: '#8a5ac8', s: 'ghost', e: 1, b: '#d8c0f0' } }, pages: [
    ['beach; lou 34 0 40 wow bob; bottle 64 0 22 sway', 'Lou found a bottle on the beach. The note inside said: DEAR SOMEBODY, IT IS VERY QUIET DOWN HERE. DO YOU KNOW ANY GOOD JOKES? YOURS, K.'],
    ['room; lou 40 0 42 happy bob; ✏️ 62 22 20 sway; 📄 74 6 20 still', 'Lou wrote back that night. "What do sea monsters eat? Fish and ships! Yours, Lou." He threw the bottle as far as he could.'],
    ['beach; lou 26 0 38 laugh hop; bottle 56 0 20 sway; 🌊 84 0 40 sway', 'A week later the whole beach shook. A wave rolled in, and it sounded like laughing. There was a new bottle in the sand. HA HA HA HA! AGAIN PLEASE! YOURS, K.'],
    ['room; lou 28 0 40 happy bob; 📄 56 4 16 still; 📄 68 4 16 still; 📄 80 4 16 still; ❄️ 88 60 18 spin', 'They wrote all winter. K liked riddles, whales, and the color blue. K did not like storms or being called names. "People run away when they see me," wrote K.'],
    ['storm; lou 40 10 24 scared shake; 🛶 40 0 34 shake; ⚡ 80 56 24 shake', 'In spring Lou\'s little boat was caught in a storm. The waves were as tall as houses. Then something huge and gentle lifted him right out of the water.'],
    ['ocean; kra 60 -10 80 happy sway; lou 46 66 20 laugh hop', 'It had one giant eye and more arms than he could count. Lou did not run. "Hello, K," he said. "Do you want to hear a joke?"'],
  ], q: ['Who was K?', 'A big, kind sea monster', 'A lost sailor', "Lou's teacher"], word: ['gentle', 'soft and careful'] },

  { id: 'shop', title: 'The Night the Stars Went Shopping', icon: '🌟', color: '#3f4fa8', shelf: 'space', easy: false, who: { star: { c: '#ffd84a', s: 'blob', e: 2, b: '#fff4c0', top: 'spikes' }, sta2: { c: '#ffb84a', s: 'blob', e: 2, b: '#ffe8c0', top: 'spikes' }, ana: { c: '#e88ab8', s: 'tall', e: 2, b: '#ffe0ee', top: 'bow' } }, pages: [
    ['night; ana 40 0 46 sleep bob; 🏪 76 0 56 still', 'Ana worked the night shift at the corner shop. Nothing ever happened at night. She counted the soup cans. She counted them again.'],
    ['city; star 56 0 34 wow hop; sta2 78 0 30 happy hop; ana 20 0 46 wow bob; ✨ 66 40 16 spin', 'At two o\'clock the door went DING. In came seven stars, dripping with light. "Hello," said the first one. "We need polish. Also, what is a banana?"'],
    ['kitchen; star 34 0 34 laugh hop; 🍌 58 14 24 spin; 🛒 80 0 34 run; sta2 80 28 24 laugh hop', 'They rode in the carts. They tried on oven gloves. One star ate a whole banana, with the peel. Ana laughed so hard that she forgot to be tired.'],
    ['night; ana 26 0 46 scared bob; star 64 0 34 wow bob', 'Then Ana looked out of the window. The sky was black. Far away on the sea, a ship was blowing its horn. "Oh dear," she said. "The sailors use you to find the way!"'],
    ['night; ana 22 0 46 proud bob; 🔦 40 26 18 sway; star 60 36 28 proud fly; sta2 80 52 24 proud fly', '"We only wanted one night off," said the smallest star. "Then take turns," said Ana. "One of you shops, and six of you shine." The stars had never thought of that.'],
    ['stars; ana 30 0 46 laugh bob; star 66 0 32 laugh hop; 🍌 82 10 16 bob; 🚢 88 0 24 sway', 'Up they flew, and the ship found its harbor. But every night at two o\'clock, if you listen, you can hear the door go DING. It is somebody\'s turn for a banana.'],
  ], q: ["What was Ana's good idea?", 'The stars should take turns', 'The stars should stay in the shop', 'The sailors should buy lamps'], word: ['harbor', 'a safe place where ships stop'] },

  { id: 'fossil', title: 'Bones in the Back Garden', icon: '🦴', color: '#a8743a', shelf: 'dino', easy: false, who: { bea: { c: '#ff9a7a', s: 'blob', e: 2, b: '#ffe2d8', top: 'bow' }, gran: { c: '#a0c0d8', s: 'egg', e: 2, b: '#e4f0f8', top: 'hair', x: 'glasses' }, bones: { c: '#f0ead8', s: 'drop', e: 2, b: '#d8cfb8', top: 'spikes', x: 'tail' } }, pages: [
    ['farm; bea 34 0 38 happy bob; 🕳️ 66 -4 34 still; 🌷 88 0 20 sway', 'Bea was digging a hole for a tulip. CLONK. Her spade hit something hard. It was white and curved, and longer than her arm.'],
    ['farm; bea 26 0 38 wow bob; gran 50 0 42 wow bob; 🦴 78 0 36 still', '"That is not a stick," said Gran. She fetched two soft brushes. "Slowly now. If we rush, we could break it. It has waited millions of years. It can wait for lunch."'],
    ['farm; 🦴 12 0 24 still; 🦴 28 0 28 still; 🦴 44 0 24 still; 🦴 60 0 28 still; bea 84 0 34 happy bob', 'They dug all summer. They drew every bone and gave it a number. A rib. A toe. A tooth like a banana. By August there were three hundred and twelve.'],
    ['room; bones 58 0 74 still; bea 20 0 34 proud hop; gran 90 0 38 happy bob', 'They put them together in the barn like a giant puzzle. There was one bone left over. Bea held it up to the tail, the foot, the neck. It did not fit anywhere.'],
    ['night; bones 56 0 74 happy bob; bea 22 0 34 wow bob; 🌙 86 72 18 still', 'That night a click-clack sound woke her. The skeleton was standing in the garden! It bent down, very politely, and tapped the side of its head.'],
    ['night; bones 56 0 74 laugh hop; bea 24 0 34 laugh hop; note 80 60 16 fly; note 40 64 14 fly', '"Your ear!" said Bea. She pushed in the last little bone. The dinosaur listened to the owls, the wind and the sea. Then it danced until morning. It had missed the music.'],
  ], q: ['Why did they work slowly?', 'So the bones would not break', 'So lunch would be late', 'So the tulip could grow'], word: ['politely', 'in a nice way, with good manners'] },

  { id: 'bear', title: 'The Bear Who Could Not Say No', icon: '🐻', color: '#b0683a', shelf: 'animal', easy: false, who: { bruno: { c: '#a8703c', s: 'tall', e: 2, b: '#e8c898', top: 'ears' }, hare: { c: '#e0d4c4', s: 'egg', e: 2, b: '#fff6ea', top: 'ears' }, hog: { c: '#8a7a6a', s: 'blob', e: 2, b: '#e2d6c6', top: 'spikes' } }, pages: [
    ['forest; bruno 50 0 58 happy bob; hare 20 0 32 happy hop; hog 82 0 26 happy hop', 'Bruno the bear was the kindest animal in the forest. If anybody asked for help, he said yes. He had never said no. He was not sure how.'],
    ['forest; bruno 48 0 56 wow bob; log 74 20 30 bob; 🧺 24 20 24 bob; hare 88 0 28 happy hop', 'On Monday he carried logs for Hare. He picked berries for Hog. He held up a bridge for the ducks. He said yes to nine things before lunch.'],
    ['night; bruno 46 0 56 sad bob; 🧺 74 0 24 still; log 22 0 26 still; 💤 66 58 16 fly', 'By Friday he had yawned so much that his face hurt. He put honey in his boots and his feet in the porridge. And it was almost winter!'],
    ['snow; bruno 40 0 56 sleep shake; hare 74 0 34 scared bob; hog 90 0 26 scared bob', 'On Saturday Hare asked him to paint a fence. Bruno opened his mouth to say yes. He fell asleep standing up, and the first snow landed on his nose.'],
    ['snow; bruno 34 0 56 scared bob; hare 68 0 34 happy bob; hog 86 0 26 happy hop', 'When he woke, his friends were all around him. "N... n... no," said Bruno in a very small voice. "I need to sleep now." He waited for them to be angry.'],
    ['cave; bruno 44 0 54 sleep bob; 💤 62 56 18 fly; hare 80 0 30 happy bob; hog 16 0 24 happy hop; 🍂 36 0 22 still; 🍂 54 0 24 still; 🍂 45 10 18 still', '"Well, of course you do!" said Hare. "You should have told us!" They tucked him in with leaves. And they painted a sign for his door. It said: NO. SEE YOU IN SPRING.'],
  ], q: ['What was hard for Bruno?', 'Telling his friends no', 'Finding honey', 'Climbing trees'], word: ['kindest', 'more kind than all the others'] },

  { id: 'ink', title: 'The Girl Who Fell into a Book', icon: '📖', color: '#8a3f8f', shelf: 'magic', easy: false, who: { ivy: { c: '#f0a0d0', s: 'blob', e: 2, b: '#ffe6f4', top: 'hair' }, wolf: { c: '#8a94a8', s: 'egg', e: 2, b: '#dfe4ee', top: 'ears', x: 'tail' }, pigs: { c: '#ffb0b8', s: 'blob', e: 2, b: '#ffe0e2', top: 'ears' } }, pages: [
    ['room; ivy 40 0 40 sleep bob; 📖 66 0 40 bob; ✨ 66 34 16 spin', 'Ivy leaned in to see the picture better. She leaned a little more. And with a sound like a turning page, she fell right into the book.'],
    ['forest; ivy 26 0 36 wow bob; wolf 68 0 48 sad bob', 'She landed in a forest made of ink. A wolf was sitting on a stump. He was crying. "Every time somebody opens this book," he sniffed, "I have to be the bad one."'],
    ['forest; ivy 28 0 36 mad bob; wolf 62 0 46 wow bob; ✏️ 46 30 16 sway', '"What would you rather do?" asked Ivy. The wolf looked at his paws. "I like to bake," he said. Ivy reached into her pocket. She had half a pencil.'],
    ['farm; pigs 22 0 30 scared shake; pigs 38 0 28 scared shake; 🏠 70 0 56 still; ivy 90 0 32 proud bob', 'She crossed out a line. She wrote a new one. The three pigs peeked out of the window. "Is he going to huff?" they asked. "Only on the candles," said Ivy.'],
    ['kitchen; wolf 36 0 50 laugh bob; 🥧 64 10 30 bob; pigs 88 0 30 laugh hop', 'The wolf knocked at the door. He was holding an enormous apple pie. The pigs had three slices each. Nobody\'s house fell down at all.'],
    ['room; ivy 34 0 40 laugh hop; 📖 68 0 42 bob; 🥧 68 34 16 fly', 'Ivy woke up on the library floor. Was it a dream? She opened the book. There was the wolf in a baker\'s hat, waving. And there was a crumb of pie on her sleeve.'],
  ], q: ['How did Ivy change the story?', 'She wrote a new line', 'She closed the book', 'She baked a pie'], word: ['enormous', 'very, very big'] },
];
/** any book there is: from the library, from the book store, or made by the child */
export const storyById = (id: string) => STORIES.find((s) => s.id === id) ?? STORE_BOOKS.find((s) => s.id === id) ?? ownBook(id);
