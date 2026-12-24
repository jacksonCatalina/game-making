// Models for the weird stuff, plus makeBeer for the normal stuff.
import {drink} from './old3d.js';
export const WILD = {
  shine: {jar: 1, c: '#dfe9ea', lid: '#c9a227', bg: '#f3e7c4', fg: '#3a2412', a: "GRANDPA'S", b: 'SHINE', s: '180 proof-ish'},
  milk: {jug: 1, c: '#f4f2ea', lid: '#2f6fc0', bg: '#ffffff', fg: '#1d4a8c', a: 'MUSKIE', b: 'MILK', s: 'do not refrigerate'},
  worm: {can: 1, c: '#5a2a68', lid: '#c9ced3', bg: '#5a2a68', fg: '#b6ff3a', a: 'LIQUID', b: 'CRAWLER', s: 'now with real dirt'},
  thunder: {can: 1, c: '#15171b', lid: '#c9ced3', bg: '#15171b', fg: '#ffe11f', a: 'THUNDER', b: 'JUICE', s: 'banned in 14 states'},
  mystery: {jug: 1, c: '#7a4a2a', lid: '#222', bg: '#d9c39a', fg: '#5b1a12', a: 'MYSTERY', b: 'JUG', s: '???'},
  wine: {jug: 1, c: '#5a1228', lid: '#d9b14c', bg: '#f6ecd8', fg: '#6b1230', a: 'CHÂTEAU', b: 'TEMU', s: '5 liters of red-ish'},
  nightcap: {can: 1, c: '#8d6bc0', lid: '#e6dff2', bg: '#e9defa', fg: '#5b2f96', a: "GRANDMA'S", b: 'NIGHTY', s: 'sparkling. 10 mg.'},
  jungle: {jug: 1, c: '#ff5a2a', lid: '#1f8a3b', bg: '#ffe14a', fg: '#0f6a2c', a: 'JUNGLE', b: 'JUICE', s: 'do not light on fire'}};
export function drinkModel(T, kind) {
  const w = WILD[kind]; return w ? drink(kind, w) : globalThis.makeBeer(T, kind);
}
