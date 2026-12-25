// Where the paths of the theme park run, for everything that has to know: the paving, the grass
// that keeps off it, the trees and the crowd.
export const PLAZA = { x: -1760, z: -290, r: 28 };
/** [x0, z0, x1, z1] */
export const WAYS: [number, number, number, number][] = [
  [-1740, -301.4, -1590, -279.6], [-1590, -295, -1462, -285], [-1475, -338, -1465, -285], [-1872, -296, -1784, -284],
  [-1767, -431, -1753, -314], [-1767, -437, -1672, -431], [-1753, -371, -1739, -359], [-1796, -365, -1767, -355], [-1791, -405, -1767, -395], [-1852, -383, -1767, -377], [-1872, -398, -1852, -377],
  [-1767, -146, -1753, -69], [-1962, -82, -1630, -69], [-1660, -69, -1624, -52.6], [-1831, -69, -1793, -52.6], [-1969, -69, -1933, -51.4], // to the wild coasters
  [-1767, -266, -1753, -146], [-1793, -230, -1767, -220], [-1753, -230, -1725, -220], [-1803, -164, -1767, -152],
];
export function onWay(x: number, z: number, pad = 0) {
  if (x > -1455 || x < -1975) return false; if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + pad) return true;
  return WAYS.some(([a, b, c, d]) => x > a - pad && x < c + pad && z > b - pad && z < d + pad);
}
/** round places that are taken: rides and buildings [x, z, how far trees keep off, how far grass does] */
const TAKEN: [number, number, number, number][] = [[-1880, -290, 42, 12], [-1880, -160, 82, 60], [-1800, -360, 9, 6], [-1800, -400, 17, 10.5], [-1800, -225, 19, 11], [-1715, -225, 12, 10.6], [-1720, -365, 24, 22.8], [-1937, -119, 17, 13], [-2036, -308, 13, 7.5], [-2034, -296, 14, 8], [-2036, -283, 14, 8], [-2039, -270, 13, 7.5]];
export const taken = (x: number, z: number) => onWay(x, z, 3) || TAKEN.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || x > -1735 && x < -1600 && z > -314 && z < -266;
/** does wild grass grow here? (not on the paving, not under the rides) */
export const parkGrass = (x: number, z: number) => !(onWay(x, z, 0.6) || TAKEN.some(([a, b, , g]) => Math.hypot(x - a, z - b) < g) || x > -1735 && x < -1600 && z > -310 && z < -268);

/** corners the crowd walks between, and which are joined */
export const NODES: [number, number][] = [[-1604, -290], [-1680, -290], [-1738, -290], [-1760, -311], [-1760, -269], [-1782, -290], [-1862, -290], [-1760, -362], [-1760, -380], [-1760, -400], [-1760, -430], [-1690, -434], [-1787, -360], [-1854, -380], [-1861, -394], [-1786, -400], [-1760, -225], [-1787, -225], [-1730, -225], [-1760, -158], [-1794, -158], [-1743, -365], [-1530, -290], [-1470, -298], [-1640, -290], [-1712, -290], [-1760, -76], [-1642, -75], [-1700, -75], [-1812, -75], [-1870, -75], [-1951, -75]];
export const LINKS: [number, number][] = [[23, 22], [22, 0], [0, 24], [24, 1], [1, 25], [25, 2], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6], [3, 7], [7, 8], [8, 9], [9, 10], [10, 11], [7, 12], [8, 13], [13, 14], [9, 15], [4, 16], [16, 17], [16, 18], [16, 19], [19, 20], [7, 21], [19, 26], [26, 28], [28, 27], [26, 29], [29, 30], [30, 31]];
