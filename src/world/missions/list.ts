// The big missions from the third on: which there are, in their order. Kept apart from the missions
// themselves, so that the saved game and the trophy screen do not need the whole world.
export type MissionId = 'lights' | 'tooth' | 'mixup' | 'songs' | 'baby' | 'weather' | 'plug' | 'boo' | 'copy' | 'nothing';
export interface MissionInfo { id: MissionId; /** the number the child knows it by */ no: number; name: string; icon: string }
export const MISSIONS: MissionInfo[] = [
  { id: 'lights', no: 3, name: 'The night the lights went out', icon: '💡' },
  { id: 'tooth', no: 4, name: 'The king has a toothache', icon: '🦷' },
  { id: 'mixup', no: 5, name: 'The mix-up machine', icon: '🌀' },
  { id: 'songs', no: 6, name: 'The stolen songs', icon: '🎵' },
  { id: 'baby', no: 7, name: 'The giant baby', icon: '🍼' },
  { id: 'weather', no: 8, name: 'The weather is broken', icon: '⛈️' },
  { id: 'plug', no: 9, name: 'The plug of the sea', icon: '🛁' },
  { id: 'boo', no: 10, name: 'Where is Boo?', icon: '👻' },
  { id: 'copy', no: 11, name: 'The copy machine', icon: '🤖' },
  { id: 'nothing', no: 12, name: 'The big Nothing', icon: '🎨' },
];
