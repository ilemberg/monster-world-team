// The eight magical powers. Logan and Caleb each have one, never the same (ilya, 2026-12-27). It is always with them:
// F or △ outside. The magic is short in the beginning and lasts longer with every finished mission (`secsOf`; ilya, 2026-12-27). Each one also does something for the other player.
export type PowerId = 'fly' | 'speed' | 'giant' | 'ice' | 'rainbow' | 'bubble' | 'hands' | 'animal';
export interface Kind {
  id: PowerId; name: string; icon: string; color: number;
  /** what it does, said when it is looked at */ tell: string;
  /** what it does for the other player (% = their name) */ help: string;
  /** the line of buttons: keyboard, pad */ how: [string, string];
  /** how many seconds it lasts before the first mission, and after all twelve */ secs: [number, number];
}
export const POWERS: Kind[] = [
  { id: 'fly', name: 'Flying', icon: '🕊️', color: 0x7fd8ff, tell: 'You can fly like a bird!', help: '% can hold your hand and fly with you.', how: ['F: fly and land. Space goes up, Shift goes down', '△: fly and land. ✕ goes up, R2 goes down'], secs: [6, 30] },
  { id: 'speed', name: 'Lightning', icon: '⚡', color: 0xffe14d, tell: 'You run as fast as lightning!', help: '% runs behind you, just as fast.', how: ['Hold F and run: LIGHTNING speed!', 'Hold △ and run: LIGHTNING speed!'], secs: [5, 25] },
  { id: 'giant', name: 'Giant', icon: '🦶', color: 0xff9a3c, tell: 'You grow as big as a house!', help: '% can sit on your shoulder.', how: ['F: grow BIG, and small again', '△: grow BIG, and small again'], secs: [10, 45] },
  { id: 'ice', name: 'Ice', icon: '❄️', color: 0x9fe8ff, tell: 'Water turns to ice under your feet!', help: '% can walk on your ice too.', how: ['F: ice feet! Now run over the water', '△: ice feet! Now run over the water'], secs: [8, 40] },
  { id: 'rainbow', name: 'Rainbow', icon: '🌈', color: 0xff7ac8, tell: 'You make rainbow bridges, even up to a roof!', help: 'Everybody can walk on your rainbow.', how: ['Look where you want to go, then F: a rainbow bridge!', 'Look where you want to go, then △: a rainbow bridge!'], secs: [15, 45] },
  { id: 'bubble', name: 'Bubbles', icon: '🫧', color: 0xbdf3ff, tell: 'You blow giant bubbles that float up!', help: '% floats up in one of them.', how: ['F: bubbles for everybody. Hold it: one for you too', '△: bubbles for everybody. Hold it: one for you too'], secs: [8, 30] },
  { id: 'hands', name: 'Magic hands', icon: '🖐️', color: 0xc08bff, tell: 'You lift heavy things from far away!', help: 'You can lift % up onto a roof.', how: ['F: lift it, and let go. Space: higher, Shift: lower', '△: lift it, and let go. ✕: higher, R2: lower'], secs: [8, 40] },
  { id: 'animal', name: 'Animal friend', icon: '🐾', color: 0x8fe07a, tell: 'Animals come running when you call!', help: 'One comes for you and one for %.', how: ['F: call two animals to ride', '△: call two animals to ride'], secs: [20, 90] },
];
/** seconds the magic lasts after `missions` finished ones */
export const secsOf = (k: Kind, missions: number) => Math.round(k.secs[0] + (k.secs[1] - k.secs[0]) * Math.min(1, missions / 12));
/** The first power comes after this many seconds of play or at this level, whatever is first (ilya, 2026-12-28; everybody starts at level 1). */ export const EARN = { secs: 600, level: 3 };
/** seconds until all of it is back */ export const REST = 20;
export const kindOf = (id: PowerId | null | undefined) => POWERS.find((k) => k.id === id) ?? null;
/** what is kept in the family's world under `power:<name>` */
export interface Own { id: PowerId; /** when it was picked: whoever was first keeps it */ t: number }
