// Every business in the city by the name on its sign: what is inside. The child's own
// rooms (lobby, apartment, cabin) are in world/interiors.ts, the special buildings in their own folders.
import type * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Room } from '../interiors';
import type { HallTools } from '../halls/hall';
import type { World } from './place';
import { piePalace, growlCafe, burpSoda, droolDiner } from './food';
import { tickleGym, slimeWash, monsterBank, roarRadio } from './play';
import { fuzzSalon, clawNails, scaleSpa, fangFloss, hornPolish } from './salons';
import { hotelZzz, snoreInn } from './hotels';
import { munchMart } from './market';
import { tailTailor, booTique } from './wear';
import { trainHome, tubHome, giantHome, gizmoHome, toneOf } from './homes';
import { jungleHome, babyHome, starHome, ninjaHome } from './homes2';

type Build = (RAPIER: R, world: World, env: THREE.Texture | null, T: HallTools, /** which building it is: homes differ */ index: number) => Room;
/** the homes: the building's number says which kind */
export const HOMES: Build[] = [trainHome, jungleHome, tubHome, babyHome, giantHome, starHome, gizmoHome, ninjaHome];
/** homes that look the same from the street: the kind, and its colours where they change */ export const homeKey = (i: number) => `home ${i % HOMES.length}${[1, 5, 7].includes(i % HOMES.length) ? '' : ` ${toneOf(i)}`}`;
export const INSIDE: Record<string, Build> = { 'PIE PALACE': piePalace, 'GROWL CAFE': growlCafe, 'BURP SODA': burpSoda, 'DROOL DINER': droolDiner,
  'TICKLE GYM': tickleGym, 'SLIME WASH': slimeWash, 'MONSTER BANK': monsterBank, 'ROAR RADIO': roarRadio,
  'FUZZ SALON': fuzzSalon, 'CLAW NAILS': clawNails, 'SCALE SPA': scaleSpa, 'FANG & FLOSS': fangFloss, 'HORN POLISH': hornPolish,
  'HOTEL ZZZ': hotelZzz, 'SNORE INN': snoreInn, 'MUNCH MART': munchMart, 'TAIL TAILOR': tailTailor, 'BOO-TIQUE': booTique,
  'MONSTER FLATS': (r, w, e, t, i) => HOMES[i % HOMES.length](r, w, e, t, i) };
