// Lap plan: district s-ranges (metres along track) and per-side street profiles.
// side +1 = driver's right (outside of the loop), -1 = left (inside).
export const DISTRICTS = [
  { id: 'beacon', name: 'Beacon St / BU', s0: 4780, s1: 230 },
  { id: 'fenway', name: 'Lansdowne St / Fenway Park', s0: 230, s1: 560 },
  { id: 'kenmore', name: 'Kenmore Square', s0: 560, s1: 1000 },
  { id: 'commave', name: 'Back Bay / Commonwealth Ave', s0: 1000, s1: 1650 },
  { id: 'newbury', name: 'Back Bay / Newbury St', s0: 1650, s1: 2300 },
  { id: 'storrow', name: 'Storrow Drive / Charles River', s0: 2300, s1: 3350 },
  { id: 'harvard', name: 'Harvard / Cambridge', s0: 3350, s1: 4230 },
  { id: 'beaconhill', name: 'Beacon Hill / Downtown', s0: 4230, s1: 4780 },
];

const ROW = { lotW: [6.2, 8.4], depth: [13, 17], floorH: 3.25, trees: 11, lamps: 'gas', lampEvery: 17, parking: true, peds: 0.05, hydrant: 70, newsbox: 0.25 };
// Each profile: list of segments [s0, s1, side, spec]
export const STREETS = [
  // Beacon St / BU (wraps the start line)
  [4780, 4942.7, 1, { ...ROW, facades: ['brownstone', 'redbrick', 'brownstone2', 'bucampus'], floors: [4, 6], mansard: 0.35, bow: 0.35, stoop: 0.7, shops: 0.08, shopList: ["DUNKIN'", 'CVS pharmacy'], farFloors: [6, 12], station: [[4880, 0]], banners: 1 }],
  [4780, 4942.7, -1, { ...ROW, facades: ['bucampus', 'limestone', 'brownstone', 'buffbrick'], floors: [5, 7], mansard: 0.15, bow: 0.2, stoop: 0.4, shops: 0.12, shopList: ['Citizens Bank', "DUNKIN'", 'TATTE'], farFloors: [6, 14], banners: 1 }],
  [0, 230, 1, { ...ROW, facades: ['brownstone', 'redbrick', 'brownstone2', 'redbrick2'], floors: [4, 5], mansard: 0.45, bow: 0.4, stoop: 0.75, shops: 0.05, shopList: ["DUNKIN'"], farFloors: [6, 12], banners: 1 }],
  [0, 230, -1, { ...ROW, facades: ['bucampus', 'buffbrick', 'lightbrick'], floors: [5, 7], mansard: 0.1, bow: 0.1, stoop: 0.2, shops: 0.25, shopList: ['BARNES & NOBLE', 'CVS pharmacy', "DUNKIN'", "BERTUCCI'S"], farFloors: [6, 14], banners: 1 }],
  // Lansdowne: bars/clubs facing the Monster (right); left reserved for the ballpark
  [230, 560, 1, { ...ROW, facades: ['redbrick2', 'darkbrick', 'lightbrick', 'rear'], floors: [3, 5], lotW: [9, 14], mansard: 0, bow: 0, stoop: 0, shops: 1, shopList: ['BLEACHER BAR', "CASK 'N FLAGON", 'LANSDOWNE PUB', 'HOUSE OF BLUES', 'BOSTON BEER WORKS'], parking: false, trees: 0, peds: 0.22, vendors: 0.05, farFloors: [5, 10], banners: 0 }],
  // Kenmore Square
  [560, 1000, 1, { ...ROW, facades: ['lightbrick', 'buffbrick', 'limestone', 'redbrick'], floors: [5, 6], lotW: [9, 15], mansard: 0, bow: 0, stoop: 0, shops: 0.85, shopList: ['EASTERN STANDARD', "DUNKIN'", 'CVS pharmacy', 'Citizens Bank', 'BARNES & NOBLE'], peds: 0.12, farFloors: [7, 14] }],
  [560, 1000, -1, { ...ROW, facades: ['hotelcomm', 'limestone', 'bucampus', 'buffbrick'], floors: [5, 7], lotW: [10, 16], mansard: 0.2, bow: 0, stoop: 0, shops: 0.8, shopList: ['BARNES & NOBLE', "DUNKIN'", 'TATTE', 'CVS pharmacy'], peds: 0.12, farFloors: [7, 16], station: [[650, 0]] }],
  // Commonwealth Ave: rowhouses left, tree mall + far carriageway right
  [1000, 1650, -1, { ...ROW, facades: ['brownstone', 'redbrick', 'brownstone2', 'darkbrick', 'limestone'], floors: [4, 5], mansard: 0.55, bow: 0.55, stoop: 0.85, shops: 0, railing: true, farFloors: [5, 9], station: [[1420, 1]] }],
  [1000, 1650, 1, { ...ROW, mall: true, front: 44, facades: ['brownstone', 'redbrick', 'brownstone2', 'darkbrick'], floors: [4, 5], mansard: 0.55, bow: 0.5, stoop: 0.85, shops: 0, railing: true, parking: false, farFloors: [5, 9] }],
  // Newbury St shops
  [1650, 2300, -1, { ...ROW, facades: ['brownstone', 'redbrick', 'brownstone2', 'redbrick2', 'limestone'], floors: [4, 5], mansard: 0.4, bow: 0.25, stoop: 0.2, shops: 0.8, shopList: ['NEWBURY COMICS', 'TRIDENT BOOKSELLERS', 'J.P. LICKS', 'TATTE', 'LEGAL SEA FOODS', "DUNKIN'", "BERTUCCI'S", 'CVS pharmacy'], awnings: 0.8, peds: 0.12, farFloors: [6, 12], station: [[1900, 6], [2180, 2]] }],
  [1650, 2300, 1, { ...ROW, facades: ['brownstone', 'redbrick', 'darkbrick', 'limestone'], floors: [4, 5], mansard: 0.4, bow: 0.2, stoop: 0.2, shops: 0.8, shopList: ['LEGAL SEA FOODS', 'J.P. LICKS', 'NEWBURY COMICS', 'TATTE', "MIKE'S PASTRY", 'Citizens Bank'], awnings: 0.8, peds: 0.12, farFloors: [6, 12] }],
  // Storrow Drive: Back Bay rear facades on the left; river right is built by river.js
  [2300, 3350, -1, { ...ROW, facades: ['rear', 'rear2', 'rear', 'redbrick2'], floors: [4, 5], mansard: 0.45, bow: 0, stoop: 0, shops: 0, parking: false, front: 27, lamps: 'none', trees: 14, peds: 0.01, parkway: true, farFloors: [5, 10], hydrant: 0, newsbox: 0 }],
  // Harvard / Cambridge
  [3350, 3700, -1, { ...ROW, facades: ['harvard', 'harvard2', 'cambridge'], floors: [4, 5], lotW: [12, 20], mansard: 0, bow: 0, stoop: 0, shops: 0, parking: false, front: 24, peds: 0.04, farFloors: [4, 6], yardFence: true }],
  [3700, 4230, -1, { ...ROW, facades: ['cambridge', 'redbrick', 'harvard2', 'clapboard'], floors: [3, 5], lotW: [8, 13], mansard: 0.15, bow: 0, stoop: 0.2, shops: 0.75, shopList: ['THE COOP', "DUNKIN'", 'TATTE', 'Citizens Bank', 'CVS pharmacy', "BERTUCCI'S"], awnings: 0.6, peds: 0.15, farFloors: [4, 8], station: [[4060, 4]] }],
  [3600, 4230, 1, { ...ROW, facades: ['cambridge', 'redbrick', 'clapboard', 'harvard2'], floors: [3, 5], lotW: [8, 13], mansard: 0.2, bow: 0, stoop: 0.2, shops: 0.6, shopList: ['THE COOP', "DUNKIN'", 'J.P. LICKS', 'TATTE', 'NEWBURY COMICS'], awnings: 0.6, peds: 0.12, farFloors: [4, 8] }],
  // Beacon Hill / Downtown
  [4230, 4560, -1, { ...ROW, facades: ['beaconhill', 'redbrick', 'darkbrick', 'beaconhill'], floors: [4, 5], lotW: [5.5, 7.5], mansard: 0.2, bow: 0.3, stoop: 0.8, shops: 0.15, shopList: ['CHEERS', 'THE PARAMOUNT', "DUNKIN'"], railing: true, farFloors: [5, 9], lampEvery: 13, station: [[4400, 3]] }],
  [4230, 4400, 1, { ...ROW, facades: ['beaconhill', 'darkbrick', 'redbrick'], floors: [4, 5], lotW: [5.5, 7.5], mansard: 0.2, bow: 0.3, stoop: 0.8, shops: 0.2, shopList: ['CHEERS', 'THE PARAMOUNT'], railing: true, farFloors: [5, 9], lampEvery: 13 }],
  [4560, 4780, -1, { ...ROW, facades: ['granite', 'office', 'limestone', 'redbrick2'], floors: [6, 12], lotW: [12, 20], mansard: 0, bow: 0, stoop: 0, shops: 0.6, shopList: ["MIKE'S PASTRY", 'LEGAL SEA FOODS', "DUNKIN'", 'Citizens Bank', 'CVS pharmacy'], lamps: 'led', farFloors: [10, 30], glassFar: 0.5, station: [[4620, 5]] }],
  [4560, 4780, 1, { ...ROW, facades: ['granite', 'office', 'limestone'], floors: [6, 11], lotW: [12, 20], mansard: 0, bow: 0, stoop: 0, shops: 0.6, shopList: ["DUNKIN'", 'Citizens Bank', 'LEGAL SEA FOODS'], lamps: 'led', farFloors: [10, 30], glassFar: 0.5 }],
];

// Footprints kept clear of street rows; landmark code builds there. [s0, s1, side]
export const RESERVED = [
  [228, 560, -1],   // Fenway Park (Green Monster wall along Lansdowne)
  [612, 700, -1],   // Hotel Commonwealth + Kenmore T plaza
  [760, 820, 1],    // 660 Beacon St (CITGO)
  [2620, 2720, -1], // break in rear row (Hatch Shell sightline)
  [3380, 3460, 1],  // Weeks footbridge landing
  [3480, 3600, 1],  // Dunster House tower
  [3520, 3640, -1], // Widener Library
  [3990, 4110, -1], // Harvard Square kiosk plaza
  [4400, 4520, 1],  // State House
  [4640, 4730, 1],  // Faneuil Hall / Quincy Market
];

export const CROSS_STREETS = [
  [60, 'BEACON ST'], [170, 'BROOKLINE AV'], [560, 'BROOKLINE AV'], [890, 'COMMONWEALTH AV'],
  [1130, 'COMMONWEALTH AV'], [1290, 'MASS AVE'], [1480, 'COMMONWEALTH AV'],
  [1800, 'NEWBURY ST'], [1960, 'NEWBURY ST'], [2120, 'BOYLSTON ST'],
  [3780, 'MT AUBURN ST'], [3920, 'JFK ST'], [4180, 'MASS AVE'],
  [4300, 'CHARLES ST'], [4470, 'CAMBRIDGE ST'], [4620, 'TREMONT ST'], [4760, 'CONGRESS ST'], [4880, 'BEACON ST'],
];
export const BLADES = ['BEACON ST', 'COMMONWEALTH AV', 'BROOKLINE AV', 'LANSDOWNE ST', 'JERSEY ST', 'NEWBURY ST', 'BOYLSTON ST', 'STORROW DR', 'MASS AVE', 'MT AUBURN ST', 'JFK ST', 'CHARLES ST', 'CAMBRIDGE ST', 'TREMONT ST', 'CONGRESS ST', 'IPSWICH ST'];
