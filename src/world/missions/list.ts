// The big missions from the third on: which there are, in their order. Kept apart from the missions
// themselves, so that the saved game and the trophy screen do not need the whole world.
export type MissionId = 'lights';
export interface MissionInfo { id: MissionId; /** the number the child knows it by */ no: number; name: string; icon: string }
export const MISSIONS: MissionInfo[] = [
  { id: 'lights', no: 3, name: 'The night the lights went out', icon: '💡' },
];
