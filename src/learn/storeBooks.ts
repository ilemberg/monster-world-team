// The books in the book store: true things about the world, jokes, monster heroes and rhymes. They
// are written like the stories of Library Island (learn/stories.ts) and read in the same big book.
// The book machine makes one more: the child picks who, where and what, and it is printed.
import type { Look, Story } from './stories';

export type StoreShelf = 'fact' | 'joke' | 'hero' | 'rhyme';
export const STORE_SHELVES: Record<StoreShelf, { name: string; icon: string; color: number }> = {
  fact: { name: 'True things', icon: '🔬', color: 0x2f9fc4 }, joke: { name: 'Jokes', icon: '😂', color: 0xf2b035 }, hero: { name: 'Heroes', icon: '🦸', color: 0xe0485a }, rhyme: { name: 'Rhymes', icon: '🎵', color: 0x9a5ad0 },
};
const L = (c: string, s: Look['s'], e: 1 | 2 | 3, top?: Look['top'], x?: Look['x'], b?: string): Look => ({ c, s, e, top, x, b });

export const STORE_BOOKS: Story[] = [
  // ---------- true things ----------
  { id: 'volcano', title: 'Inside a Volcano', icon: '🌋', color: '#c8482f', shelf: 'fact', easy: false, who: { pip: L('#ffb13c', 'egg', 2, 'hat', 'glasses') }, pages: [
    ['mountain; pip 22 0 44 happy bob; 🌋 66 2 62 still', 'Deep under your feet it is very, very hot. It is so hot that rock melts! Melted rock under the ground is called magma.'],
    ['cave; 🔥 30 0 40 shake; 🔥 52 0 54 shake; 🔥 74 0 40 shake; pip 14 0 34 scared', 'Magma is lighter than the hard rock around it, so it slowly pushes up. When it finds a way out, a volcano erupts.'],
    ['mountain; 🌋 50 2 80 shake; pip 14 0 34 wow hop', 'Once magma comes out, it gets a new name: lava. Lava can be about 2,000 degrees. Your oven only goes to about 500!'],
    ['ocean; 🏝️ 52 12 66 bob; pip 20 14 34 happy', 'When lava cools down, it turns into new rock. Some islands were made that way. The islands of Hawaii are the tops of giant volcanoes.'],
    ['night; 🌋 60 2 64 still; 💤 72 56 24 fly; pip 24 0 42 sleep bob', 'Some volcanoes are awake, and some have been quiet for a very long time. A sleeping volcano is called dormant. Shh! Do not wake it!'],
  ], q: ['What is melted rock called once it is outside?', 'Lava', 'Magma', 'Soup'], word: ['dormant', 'Asleep. A dormant volcano is quiet now, but it could wake up one day.'] },
  { id: 'octopus', title: 'The Amazing Octopus', icon: '🐙', color: '#8a4fc0', shelf: 'fact', easy: false, who: {}, pages: [
    ['under; 🐙 50 8 70 swim', 'Meet the octopus. It has eight arms, and it has three hearts! Two hearts push blood to its gills, and one pushes blood to the rest of its body.'],
    ['under; 🐙 40 8 60 swim; 💙 68 30 26 grow; 💙 78 12 20 grow; 💙 82 40 18 grow', 'Its blood is not red like yours. It is blue! There is copper in it, and copper makes it blue.'],
    ['under; 🐙 24 6 54 sway; 🫙 66 4 56 still', 'An octopus has no bones at all. That means a big octopus can squeeze through a hole as small as its own eye... well, almost. Its hard beak must fit too!'],
    ['under; 🪨 30 0 60 still; 🐙 34 14 40 sway; 🦈 76 40 50 swim flip', 'When a hungry shark swims by, the octopus changes its color and hides. Now it looks just like a rock.'],
    ['under; 🐙 26 20 50 swim; 🌫️ 56 18 70 grow; 🦈 84 20 46 shake flip', 'And if the shark still sees it? Squirt! The octopus shoots out a cloud of dark ink and zooms away.'],
  ], q: ['How many hearts does an octopus have?', 'Three', 'One', 'Eight'], word: ['gills', 'The part of a sea animal that takes air out of the water.'] },
  { id: 'weather', title: 'Boom! Zap! Weather!', icon: '⛈️', color: '#4a62b8', shelf: 'fact', easy: false, who: { zed: L('#7fd06a', 'blob', 2, 'antenna') }, pages: [
    ['storm; zed 24 0 42 scared shake; ⚡ 66 30 60 shake', 'Lightning is a giant spark that jumps through the sky. For a moment it makes the air hotter than the outside of the sun!'],
    ['storm; zed 26 0 44 wow; 💥 66 30 60 grow', 'Hot air grows very fast. It grows so fast that it goes BOOM. That boom is thunder.'],
    ['night; zed 24 0 42 proud; ⚡ 56 34 44 shake; ⏱️ 82 6 34 bob', 'Light is much faster than sound. So you see the flash first and hear the boom later. Count five seconds for each mile between you and the storm.'],
    ['park; 🌧️ 24 50 44 bob; ☀️ 80 56 40 spin; zed 50 0 44 happy hop; 🌈 52 22 80 still', 'When the sun shines on raindrops, each drop bends the light and splits it into colors. That is a rainbow.'],
    ['snow; zed 34 0 46 happy bob; ❄️ 66 30 46 spin; ❄️ 84 50 26 spin', 'In very cold clouds, water turns into tiny ice crystals. They stick together and fall down as snow. Every snowflake has six sides.'],
  ], q: ['Why do we see lightning before we hear thunder?', 'Light is faster than sound', 'Thunder is shy', 'Sound is faster than light'], word: ['crystal', 'Something hard with a neat shape, like ice, salt or a gem.'] },
  { id: 'body', title: 'You Are Amazing!', icon: '🫀', color: '#e0607a', shelf: 'fact', easy: false, who: { bo: L('#ff9ec0', 'blob', 2, 'hair') }, pages: [
    ['room; bo 34 0 56 proud bob; ❤️ 74 24 40 grow', 'Your heart is a pump about as big as your fist. It beats around 100,000 times every day, and it never takes a break.'],
    ['room; bo 30 0 50 wow; 🦴 60 6 34 sway; 🦴 76 22 34 sway; 🦴 84 4 26 sway', 'A grown-up has 206 bones. A baby has more, about 300! Some of the bones grow together as you get bigger.'],
    ['room; bo 34 0 54 happy; 👂 74 14 44 grow', 'The smallest bone in your body is deep inside your ear. It is as small as a grain of rice, and it helps you hear.'],
    ['room; bo 34 0 54 laugh bob; 🧠 72 26 44 shake', 'Your brain is always busy, even when you are asleep. When you learn something new, it makes new connections. You are doing it right now!'],
  ], q: ['Who has more bones?', 'A baby', 'A grown-up', 'They have the same'], word: ['connection', 'A place where two things are joined together.'] },
  { id: 'planets', title: 'The Planet Parade', icon: '🪐', color: '#3d3f9a', shelf: 'fact', easy: false, who: { zib: L('#58d6a8', 'egg', 3, 'antenna') }, pages: [
    ['space; zib 30 20 46 happy fly; ☀️ 80 40 60 spin', 'Eight planets go around our sun. Mercury is the smallest and the closest. Zoom! It goes around in only 88 days.'],
    ['mars; zib 30 0 46 sad; 🥵 70 20 44 shake', 'Venus is the hottest planet. Thick clouds keep the heat in, just like a blanket. You could melt a spoon made of lead there!'],
    ['stars; zib 28 0 44 happy hop; 🌍 70 24 60 spin', 'Then comes Earth, our home. It is the only place we know with life on it. And it has pizza!'],
    ['space; zib 20 16 34 wow; 🟠 66 14 96 bob', 'Jupiter is the biggest planet. More than 1,000 Earths could fit inside it. Its red spot is a storm that is wider than Earth!'],
    ['space; zib 24 16 40 laugh fly; 🪐 68 22 78 sway', 'Saturn has big, shiny rings. They are made of ice and rock. Some pieces are tiny like sand, and some are as big as a house.'],
  ], q: ['Which planet is the hottest?', 'Venus', 'Saturn', 'Earth'], word: ['planet', 'A big, round world that goes around a star.'] },
  { id: 'whale', title: 'The Big, Big Whale', icon: '🐋', color: '#2f8fc8', shelf: 'fact', easy: true, who: { kit: L('#ffd23f', 'fish', 2) }, pages: [
    ['under; 🐋 58 14 100 swim; kit 14 10 20 wow swim', 'This is a blue whale. It is big!'],
    ['under; 🐋 58 14 100 swim; 🚌 20 6 34 bob', 'It is as long as 2 big buses. Wow!'],
    ['under; 🐋 70 14 90 swim; 🦐 18 30 12 swim; 🦐 26 18 12 swim; 🦐 14 10 12 swim; 🦐 30 40 12 swim', 'It eats very, very small food. Yum!'],
    ['ocean; 🐋 54 6 90 bob; 💦 40 58 34 grow', 'It has to come up to get air. Puff!'],
  ], q: ['What does the big whale eat?', 'Very small food', 'Big buses', 'Cake'], word: ['air', 'You breathe it in. You need it all day!'] },
  { id: 'bees', title: 'Busy, Busy Bees', icon: '🐝', color: '#e0a020', shelf: 'fact', easy: true, who: {}, pages: [
    ['park; 🐝 34 34 40 fly; 🌻 72 0 60 sway', 'A bee can fly. Buzz, buzz, buzz!'],
    ['park; 🐝 58 32 44 fly; 🌸 70 0 50 sway; 🌼 24 0 40 sway', 'It gets a drink from a flower. Sip, sip!'],
    ['park; 🐝 50 34 60 spin; 🐝 20 14 26 bob; 🐝 80 14 26 bob', 'Then it does a dance. The dance tells its friends where to go!'],
    ['forest; 🍯 60 0 60 still; 🐝 30 30 36 fly; 🐝 84 46 26 fly', 'The bees make honey. Yum! Thank you, bees!'],
  ], q: ['How does a bee tell its friends where to go?', 'It does a dance', 'It rings a bell', 'It sends a letter'], word: ['honey', 'Sweet, sticky food that bees make.'] },
  { id: 'nightlife', title: 'Who Is Up at Night?', icon: '🦉', color: '#3f3f86', shelf: 'fact', easy: true, who: {}, pages: [
    ['night; 🌙 80 60 30 still; 🦉 40 6 62 bob', 'The sun is down. Who is up? The owl is up! Hoo, hoo!'],
    ['night; 🦇 34 44 40 fly; 🦇 66 58 30 fly', 'A bat can hunt in the dark. It uses its big ears!'],
    ['night; 🦊 46 0 60 run; 🐁 82 0 20 run', 'The fox runs in the dark. Run, mouse, run!'],
    ['night; 🦔 50 0 50 bob; 🍎 74 0 24 still', 'This one has a lot of spikes. Do not hug it!'],
    ['room; 🛏️ 52 0 80 still; 💤 72 50 26 fly', 'And you? You go to bed! Good night!'],
  ], q: ['What does a bat use to hunt in the dark?', 'Its big ears', 'A lamp', 'Its hat'] },
  // ---------- jokes ----------
  { id: 'knock', title: 'Knock, Knock!', icon: '🚪', color: '#e8793a', shelf: 'joke', easy: true, who: { mo: L('#58c878', 'blob', 1, 'horns'), ta: L('#ff8fc0', 'egg', 2, 'bow') }, pages: [
    ['street; 🚪 50 0 60 shake; mo 20 0 46 laugh bob; ta 80 0 40 happy', 'Knock, knock! Who is there? Boo! Boo who? Do not cry! It is just me!'],
    ['farm; 🚪 50 0 60 shake; 🐄 22 0 56 bob; ta 82 0 40 wow', 'Knock, knock! Who is there? Cow says. Cow says who? No! A cow says moo!'],
    ['snow; 🚪 50 0 60 shake; mo 20 0 46 sad shake; ta 80 0 40 happy', 'Knock, knock! Who is there? Ice cream. Ice cream who? I scream if you do not let me in!'],
    ['night; 🚪 50 0 60 shake; 🦉 20 4 46 bob; ta 80 0 40 laugh hop', 'Knock, knock! Who is there? Who. Who who? Are you an owl?'],
  ], q: ['What does the cow say?', 'Moo', 'Who', 'Boo'] },
  { id: 'giggle', title: 'Monster Giggles', icon: '🤭', color: '#f2b035', shelf: 'joke', easy: true, who: { bub: L('#ff9b3c', 'blob', 3, 'spikes'), li: L('#6fb8ff', 'drop', 2, 'spikes', 'tail') }, pages: [
    ['room; bub 32 0 56 happy; 🧦 72 10 46 sway', 'What has a foot but can not run? A sock!'],
    ['park; 🐟 34 14 46 sway; 🎹 72 0 50 still', 'Why is a fish so smart? It is always in a school!'],
    ['kitchen; bub 28 0 50 wow; 🍌 70 6 56 hop', 'Why did the banana go to the doctor? It did not peel well!'],
    ['forest; li 34 0 56 sleep bob; 💤 60 50 30 fly', 'What do you call a dino who naps? A dino-snore!'],
    ['party; bub 30 0 54 laugh hop; li 72 0 50 laugh hop flip', 'Ha ha ha! Now you tell one!'],
  ], q: ['What do you call a dino who naps?', 'A dino-snore', 'A dino-sock', 'A dino-moo'] },
  { id: 'badjokes', title: 'The Big Book of Bad Jokes', icon: '🙃', color: '#6a4fc8', shelf: 'joke', easy: false, who: { gus: L('#9a78e8', 'tall', 2, 'hat', 'mustache') }, pages: [
    ['city; gus 28 0 56 proud bob; 🧱 70 0 50 still', 'Why was the math book so sad? It had too many problems.'],
    ['kitchen; gus 26 0 54 happy; 🧀 70 6 54 sway', 'What do you call cheese that is not yours? Nacho cheese!'],
    ['stars; gus 24 0 50 wow; 🌕 72 34 56 bob', 'How do you know when the moon has had enough to eat? When it is full.'],
    ['farm; gus 80 0 48 happy flip; 🐔 34 0 50 run', 'Why did the chicken cross the playground? To get to the other slide!'],
    ['room; gus 26 0 54 laugh hop; ⏰ 72 20 50 fly', 'Why did the monster throw the clock out of the window? He wanted to see time fly!'],
    ['desert; 💀 66 0 56 sway; gus 26 0 54 scared', 'Why did the skeleton not go to the party? He had no body to go with!'],
  ], q: ['Why is "time flies" funny here?', 'The clock really flew', 'The clock was a bird', 'The clock was late'], word: ['pun', 'A joke that plays with a word that means two things.'] },
  { id: 'riddles', title: 'Can You Guess?', icon: '🧩', color: '#1f9aa0', shelf: 'joke', easy: false, who: { sphinx: L('#e0b04a', 'blob', 2, 'ears', 'tail') }, pages: [
    ['desert; sphinx 50 0 66 proud bob', 'I am the riddle monster. Think before you turn the page! I have keys, but I open no door. What am I?'],
    ['party; sphinx 24 0 46 laugh; 🎹 66 0 66 still', 'A piano! Next one: I get wetter the more I dry. What am I?'],
    ['room; sphinx 24 0 46 laugh; 🧻 50 30 1 still; 🛁 66 0 66 bob', 'A towel! Next one: I have a neck but no head, and I wear a cap. What am I?'],
    ['kitchen; sphinx 24 0 46 laugh; 🍾 66 4 66 sway', 'A bottle! Last one: the more you take, the more you leave behind. What are they?'],
    ['beach; sphinx 76 0 50 proud flip; 👣 30 0 44 still; 👣 48 6 34 still', 'Footsteps! You are as clever as a riddle monster now. Go and ask a grown-up!'],
  ], q: ['What gets wetter the more it dries?', 'A towel', 'A piano', 'A bottle'], word: ['riddle', 'A tricky question with a clever answer.'] },
  // ---------- heroes ----------
  { id: 'sock', title: 'Captain Sock', icon: '🧦', color: '#e0485a', shelf: 'hero', easy: true, who: { cap: L('#ff5d73', 'tall', 2, 'cap', 'cape'), kid: L('#ffd23f', 'blob', 1, 'leaf') }, pages: [
    ['room; cap 40 0 60 proud bob; 🧦 76 6 30 sway', 'This is Captain Sock. He is a hero!'],
    ['street; kid 64 0 50 sad; 🧦 84 40 24 fly; cap 20 0 40 wow run', '"Help! My sock ran off!" said Bim.'],
    ['park; 🧦 80 6 34 run; cap 40 0 54 mad run', 'Run, Captain, run! Get that sock!'],
    ['park; cap 44 0 58 laugh hop; 🧦 62 50 30 spin', 'He got it! Hop, hop, hop!'],
    ['street; kid 68 0 50 laugh hop; cap 30 0 56 proud', 'But the sock has a hole. "It is a hat now!" said Bim.'],
  ], q: ['What ran off?', 'A sock', 'A hat', 'A cat'] },
  { id: 'tina', title: 'Tiny Tina Saves the Day', icon: '🐜', color: '#c04f8a', shelf: 'hero', easy: true, who: { tina: L('#ff6fb0', 'egg', 2, 'bow', 'cape'), big: L('#6a8ae0', 'blob', 2, 'horns') }, pages: [
    ['park; tina 50 0 20 proud bob; big 80 0 80 happy', 'Tina is very, very small.'],
    ['street; big 40 0 80 sad shake; 🚪 82 0 60 still', 'Big Bob can not get in. The door is shut!'],
    ['street; tina 72 6 20 happy hop; 🚪 82 0 60 still; big 26 0 76 wow', '"I can fit!" said Tina. In she went!'],
    ['street; 🔑 60 20 30 spin; tina 74 0 24 laugh hop; big 26 0 76 laugh hop', 'Click! Tina got the key. Now Bob can go in!'],
    ['party; tina 60 40 26 proud; big 50 0 80 laugh bob', 'It is good to be big. It is good to be small, too!'],
  ], q: ['How did Tina get in?', 'She is so small', 'She is so big', 'She had a bus'] },
  { id: 'burp', title: 'Super Burp', icon: '💨', color: '#4f9a3f', shelf: 'hero', easy: false, who: { bert: L('#7fd06a', 'blob', 2, 'hair', 'cape'), robot: L('#aab4c8', 'box', 1, 'antenna') }, pages: [
    ['kitchen; bert 34 0 58 happy bob; 🥤 70 6 44 shake', 'Bert was a quiet monster with one secret. When he drank soda, his burps were stronger than the wind.'],
    ['city; robot 66 0 96 mad shake; bert 16 0 30 scared', 'One evening a giant robot stomped into town. "I AM LOST AND I AM GRUMPY!" it roared. Windows rattled. Everyone hid.'],
    ['city; bert 22 0 44 proud; 🥤 38 4 30 shake; robot 74 0 88 mad', 'Bert took a deep breath. Then he drank one, two, THREE cans of soda. His tummy began to rumble like a train.'],
    ['city; bert 18 0 44 laugh shake; 💨 44 14 50 blow; robot 78 10 80 scared fly', 'BUUUUURP! The robot tipped over, rolled down the street, and landed softly in a haystack.'],
    ['farm; robot 56 0 66 laugh bob; bert 24 0 46 laugh hop', 'The robot blinked. Then it giggled. "Nobody ever made me laugh before," it said. And that is how Bert got his very best friend.'],
  ], q: ['Why was the robot grumpy?', 'It was lost', 'It was hungry', 'It hated soda'], word: ['rattle', 'To shake and make a lot of short, quick sounds.'] },
  { id: 'invisible', title: 'The Hero Nobody Saw', icon: '👻', color: '#5a6ab8', shelf: 'hero', easy: false, who: { wisp: L('#dfe6ff', 'ghost', 2), mo: L('#ff9b3c', 'blob', 2, 'horns') }, pages: [
    ['night; wisp 50 6 60 sad fly', 'Wisp was a hero, but she was invisible. Nobody ever knew that she was there.'],
    ['street; mo 60 0 50 scared run; 🛹 60 0 34 run; wisp 34 14 50 wow fly', 'When Mo rolled down the hill on a runaway skateboard, something soft stopped him. "How lucky I am!" said Mo.'],
    ['storm; ⛵ 60 8 60 shake; wisp 28 20 50 mad fly', 'When a small boat was caught in a storm, something pushed it all the way home. "What a kind wind," said the sailors.'],
    ['park; mo 30 0 50 happy; 🎨 60 6 40 hop; wisp 78 6 50 wow', 'Then one day Wisp bumped into a bucket of paint. SPLASH! Now she was blue and pink and yellow, and everybody could see her.'],
    ['party; wisp 50 10 70 laugh fly; mo 20 0 46 laugh hop; 🎉 84 10 40 shake', '"It was YOU!" they all cheered. Wisp turned pink. Or maybe that was the paint.'],
  ], q: ['How could people see Wisp at last?', 'Paint splashed on her', 'She turned on a lamp', 'She wore a hat'], word: ['invisible', 'You can not see it, but it is there.'] },
  // ---------- rhymes ----------
  { id: 'fivemon', title: 'Five in the Bed', icon: '🛌', color: '#4f8ad8', shelf: 'rhyme', easy: true, who: { a: L('#ff7a8a', 'blob', 1, 'horns'), b: L('#ffd23f', 'egg', 2, 'ears'), c: L('#6cd06a', 'blob', 3, 'spikes'), d: L('#6fb8ff', 'tall', 2, 'antenna'), e: L('#b98cff', 'egg', 1, 'hair') }, pages: [
    ['room; a 14 0 34 sleep; b 32 0 34 sleep; c 50 0 34 happy; d 68 0 34 sleep; e 86 0 34 sleep', '5 in the bed! And the red one said, "Roll! I am not fed!"'],
    ['room; b 24 0 36 sleep; c 44 0 36 sleep; d 64 0 36 wow; e 84 0 36 sleep; a 8 0 24 sad spin', '4 in the bed! And the blue one said, "Get your foot off my head!"'],
    ['room; b 28 0 40 laugh; c 52 0 40 sleep; e 76 0 40 mad', '3 in the bed! And the pink one said, "I want my bread!"'],
    ['room; c 34 0 46 happy; e 66 0 46 sleep', '2 in the bed! And the green one said, "Me too! Let us get fed!"'],
    ['room; e 50 0 60 sleep bob; 💤 72 46 30 fly', '1 in the bed. Good night, sleepy head!'],
  ], q: ['How many were in the bed at first?', 'Five', 'Two', 'Ten'] },
  { id: 'petcloud', title: 'My Pet Is a Cloud', icon: '☁️', color: '#58a8e0', shelf: 'rhyme', easy: false, who: { kay: L('#ff9b6a', 'egg', 2, 'hair') }, pages: [
    ['park; kay 26 0 46 happy hop; ☁️ 60 40 50 fly', 'My neighbor has a poodle and my cousin has a cat, but I have got a little cloud who sleeps upon my hat.'],
    ['street; kay 34 0 46 laugh; ☁️ 40 48 46 bob; 🌧️ 76 40 40 bob', 'I take him for a walk each day. He never needs a lead. He waters all the flowers and he helps the tiny seed.'],
    ['room; kay 28 0 46 mad; ⛈️ 64 40 56 shake', 'He gets a little grumpy when I make him brush his hair. He rumbles and he grumbles and there is lightning everywhere!'],
    ['snow; kay 30 0 48 laugh hop; 🌨️ 62 44 54 bob; ⛄ 80 0 40 still', 'But when it is my birthday he is full of something new. He snows on just my own backyard. I wish you had one, too.'],
  ], q: ['What does the cloud do when he is grumpy?', 'He makes lightning', 'He eats the hat', 'He hides under the bed'], word: ['neighbor', 'Somebody who lives next door or close to you.'] },
];

// ---------- the book machine ----------
export const HEROES: { icon: string; name: string; it: Look }[] = [
  { icon: '🟢', name: 'Gob', it: L('#6cd06a', 'blob', 1, 'horns') }, { icon: '🩷', name: 'Pinky', it: L('#ff8fc0', 'egg', 2, 'bow') }, { icon: '🐉', name: 'Blaze', it: L('#ff7a3c', 'drop', 2, 'spikes', 'wings') },
  { icon: '👻', name: 'Boo', it: L('#dfe6ff', 'ghost', 2) }, { icon: '🤖', name: 'Clank', it: L('#9fb4d8', 'box', 2, 'antenna') }, { icon: '🐌', name: 'Slow Joe', it: L('#c89a5a', 'snail', 2) },
];
export const PLACES: { icon: string; name: string; scene: string; the: string }[] = [
  { icon: '🌕', name: 'Moon', scene: 'moon', the: 'on the moon' }, { icon: '🏖️', name: 'Beach', scene: 'beach', the: 'on the beach' }, { icon: '🌴', name: 'Jungle', scene: 'jungle', the: 'in the jungle' },
  { icon: '⛄', name: 'Snow', scene: 'snow', the: 'in the snow' }, { icon: '🏙️', name: 'City', scene: 'street', the: 'in the city' }, { icon: '🐠', name: 'Sea', scene: 'under', the: 'under the sea' },
];
export const THINGS_: { icon: string; name: string; a: string }[] = [
  { icon: '🍕', name: 'Pizza', a: 'a pizza' }, { icon: '🎈', name: 'Balloon', a: 'a balloon' }, { icon: '🥚', name: 'Egg', a: 'an egg' }, { icon: '🚲', name: 'Bike', a: 'a bike' }, { icon: '👑', name: 'Crown', a: 'a crown' }, { icon: '🎸', name: 'Guitar', a: 'a guitar' },
];
/** one of the endings, by what the book is made of, so the same picks always print the same book */
const ENDS: [string, string, string][] = [
  ['It is as big as a house now!', 'the {t} began to grow. It grew as big as a bus, and then as big as a house!', 'grow'], ['It can fly! Up, up, up!', 'the {t} grew two tiny wings and flapped up into the air!', 'fly'], ['It can sing! La, la, la!', 'the {t} opened a little mouth and began to sing, louder and louder!', 'shake'],
];
export const ownId = (h: number, p: number, t: number, easy: boolean) => `own:${h}:${p}:${t}:${easy ? 1 : 0}`;
export function ownBook(id: string): Story | undefined {
  const m = /^own:(\d):(\d):(\d):([01])$/.exec(id); if (!m) return undefined; const h = HEROES[+m[1]], p = PLACES[+m[2]], t = THINGS_[+m[3]], easy = m[4] === '1', T = t.name.toLowerCase(), e = ENDS[(+m[1] + +m[2] * 2 + +m[3]) % 3]; if (!h || !p || !t) return undefined; const g = t.icon, s = p.scene;
  const pages: [string, string][] = easy ? [
    [`${s}; me 40 0 58 happy bob`, `This is ${h.name}. ${h.name} is ${p.the}.`], [`${s}; me 28 0 52 wow; ${g} 70 2 40 bob`, `Look! It is ${t.a}! Who put it here?`], [`${s}; me 34 0 50 happy run; ${g} 64 4 44 sway`, `${h.name} gives it a hug. Oh no! What is this?`],
    [`${s}; me 20 0 40 wow hop; ${g} 64 6 ${e[2] === 'grow' ? 90 : 60} ${e[2]}`, e[0]], [`party; me 36 0 56 laugh hop; ${g} 72 4 46 bob`, `"You are my best friend!" said ${h.name}. The end!`],
  ] : [
    [`${s}; me 40 0 58 happy bob`, `Once upon a time, ${h.name} was all alone ${p.the}. It was a very boring day.`], [`${s}; me 26 0 50 wow; ${g} 70 2 40 bob`, `Suddenly ${h.name} tripped over something. It was ${t.a}! "How did you get here?" asked ${h.name}. The ${T} said nothing, of course.`],
    [`${s}; me 34 0 50 happy run; ${g} 64 4 44 shake`, `${h.name} cleaned it, and hugged it, and even gave it a name: Steve. Then something strange happened.`], [`${s}; me 18 0 40 wow hop; ${g} 64 6 ${e[2] === 'grow' ? 92 : 62} ${e[2]}`, `With a loud POP, ${e[1].replace('{t}', T)}`],
    [`${s}; me 58 44 34 laugh; ${g} 54 6 80 ${e[2] === 'shake' ? 'sway' : 'fly'}`, `${h.name} jumped on and held on tight. "This is the best day of my life!"`], [`party; me 36 0 56 laugh hop; ${g} 72 4 46 bob`, `They had cake for dinner and stayed friends for ever. And if you go ${p.the} today, you may still hear them laughing.`],
  ];
  return { id, title: `${h.name} and the ${t.name}`, icon: g, color: ['#e0607a', '#3f8fd0', '#4f9a4f', '#9a5ad0', '#e0913a', '#1f9aa0'][+m[3]], shelf: 'mine', easy, who: { me: h.it }, pages, q: [`What did ${h.name} find?`, t.a[0].toUpperCase() + t.a.slice(1), THINGS_[(+m[3] + 2) % 6].a.replace(/^a/, 'A'), THINGS_[(+m[3] + 4) % 6].a.replace(/^a/, 'A')] };
}
