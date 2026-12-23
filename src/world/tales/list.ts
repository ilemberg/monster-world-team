// The mini adventures: which there are, and what their trophies look like. Kept apart from the
// adventures themselves, so that the saved game and the trophy screen do not need the whole world.
export type TaleId = 'cookie' | 'mail' | 'pup' | 'penguins' | 'troll' | 'hide' | 'pizza' | 'paint' | 'drums' | 'granny' | 'whale' | 'bottle' | 'sheep' | 'star' | 'robot' | 'party';
export interface TaleInfo { id: TaleId; name: string; icon: string; /** where to look for it, for a trophy that is still missing */ hint: string }
export const TALES: TaleInfo[] = [
  { id: 'cookie', name: 'The cookie thief', icon: '🍪', hint: 'A baker by the park is very upset.' },
  { id: 'mail', name: 'Monster mail', icon: '📬', hint: 'The mail monster on the north street needs help.' },
  { id: 'pup', name: 'The lost puddle pup', icon: '🐶', hint: 'Somebody in the park has lost a pet.' },
  { id: 'penguins', name: 'Penguin parade', icon: '🐧', hint: 'Something is wrong at the zoo gate.' },
  { id: 'troll', name: 'The bridge troll', icon: '🌉', hint: 'Who is grumbling at the river bridge?' },
  { id: 'hide', name: 'Invisible Ivy', icon: '👣', hint: 'There are footprints on the beach, but nobody is there!' },
  { id: 'pizza', name: 'The giant pizza', icon: '🍕', hint: 'A cook is making a very big pizza south of the city.' },
  { id: 'paint', name: 'Mix it, Splat!', icon: '🎨', hint: 'The skate park has lost its colours.' },
  { id: 'drums', name: 'The drum master', icon: '🥁', hint: 'Follow the music to the party desert.' },
  { id: 'granny', name: 'Race Granny Zoom', icon: '👵', hint: 'A very fast granny waits by the fountain street.' },
  { id: 'whale', name: 'The baby whale', icon: '🐋', hint: 'Somebody little is crying at the dock.' },
  { id: 'bottle', name: 'Message in a bottle', icon: '🍾', hint: 'Look for a bottle in the sand on the beach.' },
  { id: 'sheep', name: 'The cloud sheep', icon: '🐑', hint: 'A shepherd in Dragon Land cannot find his sheep.' },
  { id: 'star', name: 'The fallen star', icon: '🌟', hint: 'Something bright fell down in the jungle.' },
  { id: 'robot', name: 'Rusty in pieces', icon: '🤖', hint: 'A robot on Robot Island has lost his head.' },
  { id: 'party', name: 'Shh! A surprise party', icon: '🎂', hint: 'Ask at the ski hill. But tell nobody!' },
];
