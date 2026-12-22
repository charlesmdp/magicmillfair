// Makes the map of Robot Empire: the world laid flat, cut into 130 lands in seven regions, with its mountain ranges,
// its great lakes and its cities — and WRITES A TRACKED FILE, src/world/zones/games/empire/map.js (never by hand).
//
// From what: the outlines of the countries of the world (tools/geo/countries-50m.json: Natural Earth, public domain,
// as packed by the world-atlas project — its licence is beside it), and the tables below, which are this game's own:
// which countries make a land, where a great country is cut (a land grows from a seed until it meets its neighbours
// or a range), where the ranges and the lakes are, which lands have a city. The outlines are laid flat (a Miller
// projection, cut in the Bering Strait), painted on a grid, and the borders between lands are traced along the grid
// — each border once, shared by the two lands it parts, then drawn smooth.
//
// usage: node tools/empire-make.mjs            writes the map
//        node tools/empire-make.mjs --check    writes nothing: fails if the file is not what it would write
//        node tools/empire-make.mjs --dry      writes nothing: prints what it made
//        node tools/empire-make.mjs --picture=some.png   also paints the map (to look at it)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/world/zones/games/empire/map.js');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? true]; }));

// ---------------------------------------------------------------------------------------------- the tables
const NA = 0, SA = 1, EU = 2, NE = 3, AF = 4, AS = 5, OC = 6;
/** The seven regions: their name, where it is written (lat, lon: in the sea), what holding all of one yields each spring ($). */
const REGIONS = [
  { name: 'North America', at: [27, -52], bonus: 2700 },
  { name: 'South America', at: [-33, -98], bonus: 2200 },
  { name: 'Europe', at: [60.5, -22], bonus: 3900 },
  { name: 'North Africa & Arabia', at: [13.5, 62.5], bonus: 2200 },
  { name: 'Africa', at: [-24, -2], bonus: 2500 },
  { name: 'Asia', at: [26, 152], bonus: 4200 },
  { name: 'Oceania', at: [-41, 108], bonus: 1600 },
];
const PLAINS = 0, FOREST = 1, HILLS = 2, PEAKS = 3, DESERT = 4, ICE = 6;
const C = (...countries) => ({ countries });
const S = (of, lat, lon) => ({ of, at: [lat, lon] });
const B = (of, lat0, lon0, lat1, lon1) => ({ of, box: [lat0, lon0, lat1, lon1] });
const USA = 'United States of America', DRC = 'Dem. Rep. Congo';
/**
 * The lands: [name, region, ground, what it yields a spring (hundreds of $), what it is made of…, city]. A city:
 * { city: name, at: [lat, lon], home: the empire whose home it is (its number in rules.js) }.
 */
const LANDS = [
  // ---- North America
  ['Alaska', NA, ICE, 1, S(USA, 64, -152)],
  ['Northwest Territories', NA, ICE, 1, S('Canada', 63.5, -124), B('Canada', 68.6, -141, 79, -104)],
  ['Nunavut', NA, ICE, 1, S('Canada', 65, -93), B('Canada', 61.2, -96, 79, -60.5)],
  ['British Columbia', NA, PEAKS, 2, S('Canada', 54, -125)],
  ['Prairies', NA, PLAINS, 2, S('Canada', 53, -107)],
  ['Ontario', NA, FOREST, 2, S('Canada', 50, -86)],
  ['Quebec', NA, FOREST, 2, S('Canada', 51, -72)],
  ['Greenland', NA, ICE, 1, C('Greenland')],
  ['Pacific Coast', NA, HILLS, 3, S(USA, 41.5, -122.6), { city: 'San Francisco', at: [37.8, -122.3] }],
  ['Rocky Mountains', NA, PEAKS, 2, S(USA, 41, -113.5)],
  ['Great Plains', NA, PLAINS, 2, S(USA, 42, -99)],
  ['Texas', NA, PLAINS, 2, S(USA, 31, -99)],
  ['Midwest', NA, PLAINS, 3, S(USA, 41, -87)],
  ['Dixie', NA, FOREST, 2, S(USA, 32.5, -86.5)],
  ['East Coast', NA, PLAINS, 4, S(USA, 39.5, -76), { city: 'Washington', at: [38.9, -77], home: 4 }],
  ['Mexico', NA, HILLS, 3, C('Mexico'), { city: 'Mexico', at: [19.4, -99.1] }],
  ['Central America', NA, FOREST, 2, C('Guatemala', 'Belize', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panama')],
  ['Caribbean', NA, PLAINS, 2, C('Cuba', 'Haiti', 'Dominican Rep.', 'Jamaica', 'Bahamas', 'Puerto Rico', 'Trinidad and Tobago')],
  // ---- South America
  ['Venezuela', SA, PLAINS, 2, C('Venezuela')],
  ['Colombia', SA, HILLS, 2, C('Colombia')],
  ['Guianas', SA, FOREST, 1, C('Guyana', 'Suriname'), S('France', 4, -53)],
  ['Peru', SA, PEAKS, 2, C('Peru', 'Ecuador'), { city: 'Lima', at: [-12, -77] }],
  ['Bolivia', SA, PEAKS, 2, C('Bolivia')],
  ['Chile', SA, HILLS, 2, C('Chile')],
  ['Pampas', SA, PLAINS, 3, S('Argentina', -32, -63), { city: 'Buenos Aires', at: [-34.6, -58.6] }],
  ['Patagonia', SA, PLAINS, 1, S('Argentina', -45, -69), C('Falkland Is.')],
  ['Uruguay', SA, PLAINS, 2, C('Uruguay')],
  ['Paraguay', SA, FOREST, 1, C('Paraguay')],
  ['Amazonas', SA, FOREST, 1, S('Brazil', -4.5, -63)],
  ['Pará', SA, FOREST, 2, S('Brazil', -4, -51)],
  ['Nordeste', SA, PLAINS, 2, S('Brazil', -8, -41)],
  ['Mato Grosso', SA, FOREST, 2, S('Brazil', -14.5, -55)],
  ['Rio de Janeiro', SA, HILLS, 4, S('Brazil', -23, -47), { city: 'Rio de Janeiro', at: [-22.8, -43.4], home: 5 }],
  // ---- Europe
  ['Iceland', EU, ICE, 1, C('Iceland')],
  ['Ireland', EU, PLAINS, 2, C('Ireland'), B('United Kingdom', 53.9, -8.4, 55.5, -5.3)],
  ['Scotland', EU, HILLS, 2, S('United Kingdom', 57, -4.2)],
  ['England', EU, PLAINS, 4, S('United Kingdom', 52.4, -1.4), { city: 'London', at: [51.5, -0.2], home: 2 }],
  ['Portugal', EU, HILLS, 2, C('Portugal')],
  ['Spain', EU, HILLS, 3, C('Spain', 'Andorra')],
  ['France', EU, PLAINS, 4, S('France', 47, 2.5), C('Monaco'), { city: 'Paris', at: [48.85, 2.35], home: 1 }],
  ['Low Countries', EU, PLAINS, 3, C('Belgium', 'Netherlands', 'Luxembourg')],
  ['Germany', EU, PLAINS, 4, C('Germany'), { city: 'Berlin', at: [52.5, 13.4] }],
  ['Denmark', EU, PLAINS, 2, C('Denmark')],
  ['Norway', EU, PEAKS, 2, C('Norway')],
  ['Sweden', EU, FOREST, 2, C('Sweden')],
  ['Finland', EU, FOREST, 2, C('Finland', 'Åland')],
  ['Switzerland', EU, PEAKS, 2, C('Switzerland', 'Liechtenstein')],
  ['Italy', EU, HILLS, 3, C('Italy', 'San Marino', 'Vatican', 'Malta'), { city: 'Rome', at: [41.9, 12.5] }],
  ['Poland', EU, PLAINS, 2, C('Poland')],
  ['Austria-Hungary', EU, HILLS, 3, C('Austria', 'Czechia', 'Slovakia', 'Hungary', 'Slovenia', 'Croatia')],
  ['Balkans', EU, HILLS, 2, C('Bosnia and Herz.', 'Serbia', 'Montenegro', 'Kosovo', 'Macedonia', 'Albania', 'Bulgaria')],
  ['Romania', EU, PLAINS, 2, C('Romania', 'Moldova')],
  ['Greece', EU, HILLS, 2, C('Greece')],
  ['Baltic', EU, FOREST, 2, C('Estonia', 'Latvia', 'Lithuania'), B('Russia', 54, 19, 55.6, 23)],
  ['Belarus', EU, FOREST, 2, C('Belarus')],
  ['Ukraine', EU, PLAINS, 3, C('Ukraine'), B('Russia', 44, 32, 46.4, 36.7)],
  ['Muscovy', EU, PLAINS, 4, S('Russia', 55.7, 37.6), { city: 'Moscow', at: [55.75, 37.6], home: 0 }],
  ['Novgorod', EU, FOREST, 1, S('Russia', 62, 38)],
  ['Volga', EU, PLAINS, 2, S('Russia', 50.5, 45)],
  // ---- North Africa & Arabia
  ['Morocco', NE, HILLS, 2, C('Morocco', 'W. Sahara')],
  ['Algeria', NE, DESERT, 2, C('Algeria')],
  ['Tunisia', NE, PLAINS, 2, C('Tunisia')],
  ['Libya', NE, DESERT, 1, C('Libya')],
  ['Egypt', NE, DESERT, 3, C('Egypt'), { city: 'Cairo', at: [30, 31.2] }],
  ['Mali', NE, DESERT, 1, C('Mali', 'Mauritania')],
  ['Chad', NE, DESERT, 1, C('Chad', 'Niger')],
  ['Sudan', NE, DESERT, 2, C('Sudan')],
  ['Turkey', NE, HILLS, 3, C('Turkey', 'Cyprus', 'N. Cyprus'), { city: 'Constantinople', at: [41, 29] }],
  ['Levant', NE, DESERT, 2, C('Syria', 'Lebanon', 'Israel', 'Palestine', 'Jordan')],
  ['Mesopotamia', NE, DESERT, 2, C('Iraq', 'Kuwait')],
  ['Arabia', NE, DESERT, 2, C('Saudi Arabia', 'Qatar', 'Bahrain', 'United Arab Emirates', 'Yemen', 'Oman')],
  ['Persia', NE, PEAKS, 3, C('Iran'), { city: 'Tehran', at: [35.7, 51.4] }],
  ['Caucasus', NE, PEAKS, 2, C('Georgia', 'Armenia', 'Azerbaijan')],
  // ---- Africa
  ['Senegambia', AF, PLAINS, 2, C('Senegal', 'Gambia', 'Guinea-Bissau', 'Guinea', 'Sierra Leone', 'Liberia')],
  ['Gold Coast', AF, FOREST, 2, C("Côte d'Ivoire", 'Ghana', 'Togo', 'Benin', 'Burkina Faso')],
  ['Nigeria', AF, PLAINS, 3, C('Nigeria'), { city: 'Lagos', at: [6.6, 3.5] }],
  ['Cameroon', AF, FOREST, 2, C('Cameroon', 'Eq. Guinea', 'Gabon', 'Congo')],
  ['Central Africa', AF, PLAINS, 1, C('Central African Rep.', 'S. Sudan')],
  ['Congo', AF, FOREST, 2, S(DRC, -0.5, 21)],
  ['Katanga', AF, HILLS, 2, S(DRC, -8.5, 25.5)],
  ['Angola', AF, PLAINS, 2, C('Angola')],
  ['Ethiopia', AF, PEAKS, 3, C('Ethiopia', 'Eritrea', 'Djibouti'), { city: 'Addis Ababa', at: [9, 38.8], home: 6 }],
  ['Somalia', AF, DESERT, 1, C('Somalia', 'Somaliland')],
  ['East Africa', AF, PLAINS, 2, C('Kenya', 'Uganda', 'Rwanda', 'Burundi')],
  ['Tanganyika', AF, PLAINS, 2, C('Tanzania'), { city: 'Zanzibar', at: [-6.7, 39] }],
  ['Zambezi', AF, PLAINS, 2, C('Zambia', 'Malawi', 'Zimbabwe')],
  ['Mozambique', AF, PLAINS, 2, C('Mozambique')],
  ['Kalahari', AF, DESERT, 1, C('Namibia', 'Botswana')],
  ['Cape', AF, HILLS, 3, C('South Africa', 'Lesotho', 'eSwatini'), { city: 'Cape Town', at: [-33.7, 18.9] }],
  ['Madagascar', AF, FOREST, 2, C('Madagascar')],
  // ---- Asia
  ['West Siberia', AS, FOREST, 2, S('Russia', 60, 70)],
  ['Yenisei', AS, FOREST, 1, S('Russia', 63, 93)],
  ['Baikal', AS, PEAKS, 2, S('Russia', 54, 107)],
  ['Yakutia', AS, ICE, 1, S('Russia', 65, 124)],
  ['Kolyma', AS, ICE, 1, S('Russia', 64, 158)],
  ['Amur', AS, FOREST, 2, S('Russia', 50, 133)],
  ['Kazakh Steppe', AS, PLAINS, 2, C('Kazakhstan')],
  ['Turkestan', AS, DESERT, 2, C('Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan')],
  ['Afghanistan', AS, PEAKS, 2, C('Afghanistan')],
  ['Indus', AS, DESERT, 2, C('Pakistan')],
  ['Hindustan', AS, PLAINS, 4, S('India', 26, 79), C('Siachen Glacier'), { city: 'Delhi', at: [28.6, 77.2] }],
  ['Bengal', AS, PLAINS, 3, S('India', 24.5, 87.8), C('Bangladesh')],
  ['Deccan', AS, HILLS, 3, S('India', 16, 77.5)],
  ['Himalaya', AS, PEAKS, 1, C('Nepal', 'Bhutan')],
  ['Ceylon', AS, FOREST, 2, C('Sri Lanka')],
  ['Tibet', AS, PEAKS, 1, S('China', 32, 88)],
  ['Xinjiang', AS, DESERT, 1, S('China', 41, 85)],
  ['Mongolia', AS, PLAINS, 1, C('Mongolia')],
  ['Manchuria', AS, PLAINS, 2, S('China', 45.5, 126)],
  ['North China', AS, PLAINS, 4, S('China', 38, 114.5), { city: 'Beijing', at: [39.9, 116.4] }],
  ['Sichuan', AS, HILLS, 3, S('China', 30, 104.5)],
  ['South China', AS, HILLS, 3, S('China', 25, 113.5), C('Taiwan', 'Hong Kong', 'Macao')],
  ['Korea', AS, HILLS, 2, C('North Korea', 'South Korea')],
  ['Japan', AS, HILLS, 4, S('Japan', 35.5, 137), { city: 'Tokyo', at: [35.7, 139.6], home: 3 }],
  ['Hokkaido', AS, FOREST, 2, S('Japan', 43.3, 142.6)],
  ['Burma', AS, FOREST, 2, C('Myanmar')],
  ['Siam', AS, FOREST, 3, C('Thailand', 'Laos', 'Cambodia'), { city: 'Bangkok', at: [13.9, 100.6] }],
  ['Annam', AS, FOREST, 2, C('Vietnam')],
  ['Malaya', AS, FOREST, 2, S('Malaysia', 4, 102), C('Singapore')],
  // ---- Oceania
  ['Sumatra', OC, FOREST, 2, S('Indonesia', 0, 101.5)],
  ['Java', OC, PLAINS, 3, S('Indonesia', -7.3, 110), { city: 'Batavia', at: [-6.4, 106.9] }],
  ['Borneo', OC, FOREST, 2, S('Indonesia', -0.5, 114), S('Malaysia', 3.5, 114.5), C('Brunei')],
  ['Celebes', OC, FOREST, 1, S('Indonesia', -2, 121), C('Timor-Leste')],
  ['Philippines', OC, FOREST, 2, C('Philippines')],
  ['New Guinea', OC, FOREST, 1, S('Indonesia', -4, 138), C('Papua New Guinea')],
  ['Western Australia', OC, DESERT, 1, S('Australia', -25.5, 123)],
  ['Queensland', OC, PLAINS, 2, S('Australia', -21, 143.5)],
  ['New South Wales', OC, PLAINS, 3, S('Australia', -33, 146.5), { city: 'Sydney', at: [-33.8, 150.9] }],
  ['New Zealand', OC, HILLS, 2, C('New Zealand')],
  ['Melanesia', OC, FOREST, 1, C('Solomon Is.', 'Vanuatu', 'New Caledonia', 'Fiji')],
];
/** What is not on the map: the far south, and islands too small to be a land or part of one. */
const LEFT_OUT = new Set(['Antarctica', 'Fr. S. Antarctic Lands', 'S. Geo. and the Is.', 'Heard I. and McDonald Is.', 'Br. Indian Ocean Ter.', 'Saint Helena', 'American Samoa', 'Samoa', 'Tonga', 'Niue', 'Cook Is.', 'Fr. Polynesia', 'Pitcairn Is.', 'Kiribati', 'Marshall Is.', 'Micronesia', 'Nauru', 'Palau', 'Guam', 'N. Mariana Is.', 'Wallis and Futuna Is.', 'Norfolk Island', 'Ashmore and Cartier Is.', 'Indian Ocean Ter.', 'Bermuda', 'Cabo Verde', 'São Tomé and Principe', 'Comoros', 'Mauritius', 'Seychelles', 'Maldives', 'Faeroe Is.', 'Isle of Man', 'Jersey', 'Guernsey', 'St. Pierre and Miquelon', 'Anguilla', 'Antigua and Barb.', 'Aruba', 'Barbados', 'British Virgin Is.', 'Cayman Is.', 'Curaçao', 'Dominica', 'Grenada', 'Montserrat', 'Saint Lucia', 'Sint Maarten', 'St-Barthélemy', 'St-Martin', 'St. Kitts and Nevis', 'St. Vin. and Gren.', 'Turks and Caicos Is.', 'U.S. Virgin Is.']);
/** Land that is left off the picture although its country is on it: islands by the top edge (lat0, lon0, lat1, lon1). */
const CLEARED = [[75.5, 8, 82, 36], [78, 44, 82, 68], [77.5, 88, 82, 110], [18, -162, 23, -154], [50, 165, 56, 180], [50, -180, 56, -169.5]];
/**
 * The mountain ranges, as lines (lat, lon): a land does not grow across one, and a border that runs along one is
 * shut to armies — and the mountains are drawn on it: on the border, nowhere else.
 */
const RANGES = [
  { name: 'Rocky Mountains', pts: [[61, -128], [57, -124], [53.5, -118.5], [49.5, -114.5], [45, -111.5], [41, -106.5], [37, -105.5], [34, -106]] },
  { name: 'Sierra Nevada', pts: [[49.2, -121.2], [44, -122], [40.5, -121.6], [37.5, -119], [35, -118.2], [33.5, -116.2], [32.4, -115.5]] },
  { name: 'Appalachians', pts: [[46, -69], [43, -73], [41, -76.5], [38.5, -79.5], [36, -82], [34.5, -84.5]] },
  { name: 'Andes', pts: [[8, -72.5], [4, -74.5], [0, -78.3], [-6, -78], [-11, -75.5], [-15.5, -71.5], [-19, -68.3], [-24, -68], [-30, -69.8], [-35, -70.2], [-41, -71.6], [-48, -73.2]] },
  { name: 'Pyrenees', pts: [[43.3, -1.8], [42.7, 0.6], [42.4, 3]] },
  { name: 'Alps', pts: [[44.1, 7.3], [45.9, 7.2], [46.5, 9.8], [46.9, 11.8]] },
  { name: 'Carpathians', pts: [[49.4, 19.4], [48.7, 22.6], [47.7, 24.9], [46.1, 26.2], [45.5, 25], [45.2, 22.9]] },
  { name: 'Scandinavian Mountains', pts: [[60.6, 12.4], [61.7, 12.3], [62.8, 12.1], [63.8, 12.6], [64.6, 13.8], [65.6, 14.5], [66.6, 15.6], [67.8, 16.9], [68.7, 18.6]] },
  { name: 'Urals', pts: [[68, 66], [64, 60], [59, 59.5], [54, 58.5], [51.3, 58]] },
  { name: 'Caucasus', pts: [[43.6, 39.8], [43, 43.5], [42.2, 46], [41.2, 48.2]] },
  { name: 'Zagros', pts: [[37.6, 44.4], [34.6, 46.3], [31.6, 49.8], [28.6, 53.4]] },
  { name: 'Mitumba', pts: [[-2.3, 28.9], [-5.5, 29.1], [-8.6, 30.2]] },
  { name: 'Hindu Kush', pts: [[36.9, 67.5], [36.4, 71.5], [35.9, 74.6]] },
  { name: 'Karakoram', pts: [[35.9, 74.6], [35.6, 77.4], [34.6, 79.4]] },
  { name: 'Himalaya', pts: [[35, 75.6], [32, 78.6], [30.2, 81.2], [28.3, 85.6], [27.9, 89.4], [28.3, 93], [28.9, 96.2]] },
  { name: 'Kunlun', pts: [[36.6, 77.6], [36.1, 84], [35.9, 90], [35.6, 96]] },
  { name: 'Tian Shan', pts: [[41, 71.2], [42, 76], [42.6, 80.4], [43.2, 86], [43.1, 91]] },
  { name: 'Altai', pts: [[51, 84.4], [49, 88], [46.6, 93], [45.2, 97]] },
  { name: 'Sayan', pts: [[52, 90], [52.6, 96], [51.6, 100.4]] },
  { name: 'Stanovoy', pts: [[51, 112.4], [54, 118], [56.5, 125], [57.6, 133]] },
  { name: 'Verkhoyansk', pts: [[67, 128.4], [64.6, 133], [62, 138.4]] },
  { name: 'Khingan', pts: [[51, 121.6], [47, 119.6], [43.6, 118]] },
  { name: 'Qinling', pts: [[34.2, 103.6], [33.6, 108], [32.2, 110.6]] },
  { name: 'Hengduan', pts: [[32.4, 98.6], [28.6, 99], [25.6, 99.2]] },
  { name: 'Arakan', pts: [[27, 96.6], [24, 94], [20.6, 93.6]] },
  { name: 'Annamite Range', pts: [[19.6, 104], [16.6, 106.4], [13.2, 108]] },
];
/** The great lakes of the world: water inside the land — a blot (lat, lon, half-width and half-height in degrees) or a line (its width in degrees). */
const LAKES = [
  { at: [47.6, -87.6], rx: 2.7, ry: 0.95 }, { at: [44, -87], rx: 0.85, ry: 2.1 }, { at: [44.8, -82.4], rx: 1.15, ry: 1.3 }, { at: [42.2, -81.2], rx: 1.7, ry: 0.45 }, { at: [43.7, -77.9], rx: 1.25, ry: 0.42 },
  { at: [66, -121], rx: 1.5, ry: 0.75 }, { at: [61.7, -114], rx: 1.9, ry: 0.6 }, { at: [52.6, -97.8], rx: 0.6, ry: 1.5 },
  { at: [-15.8, -69.4], rx: 0.5, ry: 0.4 },
  { at: [60.8, 31.6], rx: 0.9, ry: 0.6 }, { at: [45, 60], rx: 1.2, ry: 1.3 }, { line: [[46.2, 74], [46.7, 78.6]], w: 0.45 }, { line: [[51.7, 104], [53.6, 107.6], [55.6, 109.6]], w: 0.5 },
  { at: [13.2, 14.2], rx: 0.7, ry: 0.6 }, { at: [-1, 33], rx: 1.45, ry: 1.35 }, { line: [[-3.6, 29.3], [-6.4, 29.7], [-8.6, 30.9]], w: 0.45 }, { line: [[-9.8, 34], [-12, 34.5], [-14.2, 34.9]], w: 0.42 },
];
/** Lands that are not neighbours although islands of theirs touch on the grid: the sea parts them. */
const APART = [['Java', 'Celebes'], ['Celebes', 'New Guinea'], ['Sumatra', 'Java'], ['Borneo', 'Celebes'], ['Java', 'Borneo'], ['Sumatra', 'Malaya'], ['Japan', 'Hokkaido'], ['Ireland', 'Scotland'], ['Scotland', 'Iceland']];
/**
 * Borders a range shuts although the line drawn above does not follow most of them — the real range does: [land,
 * land, the name of the range]. And borders left open although a range runs along them (a pass, a gap).
 */
const SHUT = [
  ['Mesopotamia', 'Persia', 'Zagros'], ['Turkestan', 'Xinjiang', 'Tian Shan'], ['Yakutia', 'Kolyma', 'Verkhoyansk'], ['Bengal', 'Burma', 'Arakan'],
  ['Alaska', 'British Columbia', 'Coast Mountains'], ['Indus', 'Xinjiang', 'Karakoram'], ['Afghanistan', 'Indus', 'Hindu Kush'],
];
const OPEN = [];
/** Where the sea is known to be the sea (lat, lon): what is joined to none of these is a lake, and makes no coast. */
const SEAS = [[30, -40], [35, 18], [43, 34], [58, 19.5], [20, 38.5], [26, 52], [60, -86], [40, 135], [66, 37]];

// ---------------------------------------------------------------------------------------------- the projection, the grid
const W = 2880, CUT = -169, LAT1 = 78, LAT0 = -57;
const my = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * ((lat * Math.PI) / 180)));
const Y1 = my(LAT1), Y0 = my(LAT0), H = Math.round((W * (Y1 - Y0)) / (2 * Math.PI));
/** Where a point of the world is on the grid: [x, y] (cells; x grows east from the cut, y grows south). */
const px = (lon, lat) => [(((lon < CUT ? lon + 360 : lon) - CUT) / 360) * W, ((Y1 - my(Math.max(-85, Math.min(85, lat)))) / (Y1 - Y0)) * H];
const cell = (lat, lon) => { const [x, y] = px(lon, lat); return [Math.max(0, Math.min(W - 1, Math.floor(x))), Math.max(0, Math.min(H - 1, Math.floor(y)))]; };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
/** A slow wave over the grid, 0 to 1 (the same each time): borders that are grown follow it, and are not ruled lines. */
const wave = (x, y) => { const s = 26, gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (hash(gx, gy) * (1 - u) + hash(gx + 1, gy) * u) * (1 - v) + (hash(gx, gy + 1) * (1 - u) + hash(gx + 1, gy + 1) * u) * v; };

// ---------------------------------------------------------------------------------------------- the countries, painted
const topo = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/geo/countries-50m.json'), 'utf8'));
const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
const arcsLL = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
const ringLL = (ids) => { const out = []; for (const i of ids) { const a = i < 0 ? arcsLL[~i].slice().reverse() : arcsLL[i]; for (let k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]); } return out; };
const countries = topo.objects.countries.geometries.map((g) => ({ name: g.properties.name, polys: (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => p.map(ringLL)) }));
const byName = new Map(countries.map((c, i) => [c.name, i]));
const country = new Int16Array(W * H).fill(-1);
countries.forEach((c, ci) => {
  if (LEFT_OUT.has(c.name)) return;
  for (const poly of c.polys) {
    const rings = poly.map((r) => r.map(([lon, lat]) => px(lon, lat)));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of rings[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 - x0 > W * 0.55) continue; // (a piece that straddles the cut of the map: an islet in the strait)
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
      const yc = y + 0.5, xs = [];
      for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[j], [bx, by] = r[i]; if ((ay > yc) !== (by > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(W - 1, Math.floor(xs[k + 1] - 0.5)); x++) country[y * W + x] = ci;
    }
  }
});
for (const [la0, lo0, la1, lo1] of CLEARED) { const [x0, y1] = cell(la0, lo0), [x1, y0] = cell(la1, lo1); for (let y = y0; y <= y1; y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) country[y * W + x] = -1; }
// the lakes: water inside the land
const disc = (grid, cx, cy, rx, ry, v) => { for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(H - 1, Math.ceil(cy + ry)); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(W - 1, Math.ceil(cx + rx)); x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) grid[y * W + x] = v; };
const along = (pts, step, fn) => { for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = px(pts[i][1], pts[i][0]), [bx, by] = px(pts[i + 1][1], pts[i + 1][0]), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step)); for (let k = 0; k <= n; k++) fn(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n); } };
const DEG = W / 360; // cells a degree of longitude
for (const l of LAKES) {
  if (l.at) { const [cx, cy] = px(l.at[1], l.at[0]), [, cy2] = px(l.at[1], l.at[0] + l.ry); disc(country, cx, cy, l.rx * DEG, Math.max(1.5, Math.abs(cy - cy2)), -1); }
  else along(l.line, 0.5, (x, y) => disc(country, x, y, l.w * DEG, l.w * DEG * 1.25, -1));
}
// the ranges: where no land grows across, and what is near enough to one to be "along" it
const wall = new Uint8Array(W * H), near = new Uint8Array(W * H); // (near: which range runs close by — its number, from 1)
RANGES.forEach((r, k) => along(r.pts, 0.5, (x, y) => { disc(wall, x, y, 1.6, 1.6, 1); disc(near, x, y, 4, 4, k + 1); }));

// ---------------------------------------------------------------------------------------------- the lands, on the grid
const N = LANDS.length;
const land = new Int16Array(W * H).fill(-1);
const used = new Map(); // country → how it is used: 'whole' | 'cut'
const seedsOf = new Map(); // country → [{ id, x, y }]
LANDS.forEach((row, id) => {
  for (const part of row.slice(4)) {
    if (part.city) continue; // (its city: placed further down)
    if (part.countries) for (const name of part.countries) { if (!byName.has(name)) throw new Error(`no country called ${name}`); if (used.has(name)) throw new Error(`${name} is used twice`); used.set(name, 'whole'); const ci = byName.get(name); for (let i = 0; i < W * H; i++) if (country[i] === ci) land[i] = id; }
    if (part.of) { if (!byName.has(part.of)) throw new Error(`no country called ${part.of}`); if (used.get(part.of) === 'whole') throw new Error(`${part.of} is used whole and cut`); used.set(part.of, 'cut'); }
    if (part.box) { const ci = byName.get(part.of), [x0, y1] = cell(part.box[0], part.box[1]), [x1, y0] = cell(part.box[2], part.box[3]); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (country[y * W + x] === ci) land[y * W + x] = id; }
    if (part.at) { const [x, y] = cell(part.at[0], part.at[1]); if (!seedsOf.has(part.of)) seedsOf.set(part.of, []); seedsOf.get(part.of).push({ id, x, y }); }
  }
});
const missing = countries.filter((c) => !used.has(c.name) && !LEFT_OUT.has(c.name) && country.includes(byName.get(c.name))).map((c) => c.name);
if (missing.length) throw new Error(`countries on the map that no land has: ${missing.join(', ')}`);
// a great country, cut: each of its lands grows from its seed — slower where the wave is high, never across a range —
// until all of it is taken; what the ranges kept, and the islands, go to the land that is nearest
class Heap { constructor() { this.k = []; this.v = []; } get size() { return this.k.length; } push(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; } pop() { const K = this.k, V = this.v, top = V[0], k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return top; } }
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
for (const [name, seeds] of seedsOf) {
  const ci = byName.get(name), dist = new Float32Array(W * H).fill(1e9), heap = new Heap();
  const grow = (walls) => {
    while (heap.size) {
      const i = heap.pop(), x = i % W, y = (i - x) / W, d = dist[i];
      for (const [dx, dy, c] of STEPS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (country[j] !== ci || (walls && wall[j]) || (land[j] >= 0 && dist[j] >= 1e9)) continue; // (not this country's, across a range, or taken by a box)
        if (!walls && land[j] >= 0) continue; // (the second time round only what a range kept is taken: nothing changes hands)
        const nd = d + c * (1 + 1.1 * wave(nx, ny));
        if (nd < dist[j]) { dist[j] = nd; land[j] = land[i]; heap.push(nd, j); }
      }
    }
  };
  for (const s of seeds) {
    // (a seed that fell in the water, or on a range, is put on the nearest ground of its country)
    let best = -1, bd = 1e9;
    for (let r = 0; r < 40 && best < 0; r++) for (let y = s.y - r; y <= s.y + r; y++) for (let x = s.x - r; x <= s.x + r; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const j = y * W + x; if (country[j] === ci && !wall[j] && land[j] < 0) { const d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; best = j; } } }
    if (best < 0) throw new Error(`the seed of ${LANDS[s.id][0]} finds no ground in ${name}`);
    dist[best] = 0; land[best] = s.id; heap.push(0, best);
  }
  grow(true);
  // (what a range kept: taken from both sides, wherever they meet)
  for (let i = 0; i < W * H; i++) if (country[i] === ci && land[i] >= 0 && dist[i] < 1e9) heap.push(dist[i], i);
  grow(false);
  // (islands, and pieces nothing reached: to the land of the nearest seed)
  for (let i = 0; i < W * H; i++) if (country[i] === ci && land[i] < 0) { const x = i % W, y = (i - x) / W; let b = seeds[0], bd = 1e9; for (const s of seeds) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = s; } } land[i] = b.id; }
}
// no two cells of one land touch by a corner alone (a border then runs clean through every corner of the grid)
for (let pass = 0, changed = 1; changed && pass < 50; pass++) {
  changed = 0;
  for (let y = 0; y + 1 < H; y++) for (let x = 0; x + 1 < W; x++) {
    const i = y * W + x, a = land[i], b = land[i + 1], c = land[i + W], d = land[i + W + 1];
    if (a === d && a !== b && a !== c) { land[i + W + 1] = b >= 0 || c < 0 ? b : c; changed++; } else if (b === c && b !== a && b !== d) { land[i + W] = a >= 0 || d < 0 ? a : d; changed++; }
  }
}
// specks are taken off: a piece of a land smaller than a small island — unless it is all the land has
{
  const seen = new Int32Array(W * H).fill(-1), sizes = [], owner = [], stack = [];
  for (let i = 0; i < W * H; i++) {
    if (land[i] < 0 || seen[i] >= 0) continue;
    const k = sizes.length; let n = 0; stack.push(i); seen[i] = k;
    while (stack.length) { const j = stack.pop(), x = j % W; n++; for (const d of [1, -1, W, -W]) { const q = j + d; if (q < 0 || q >= W * H || (d === 1 && x === W - 1) || (d === -1 && x === 0)) continue; if (land[q] === land[i] && seen[q] < 0) { seen[q] = k; stack.push(q); } } }
    sizes.push(n); owner.push(land[i]);
  }
  const most = new Array(N).fill(0);
  sizes.forEach((n, k) => { most[owner[k]] = Math.max(most[owner[k]], n); });
  for (let i = 0; i < W * H; i++) if (land[i] >= 0 && sizes[seen[i]] < 26 && sizes[seen[i]] < most[land[i]]) land[i] = -1;
}
// the sea, and what is only a lake
const sea = new Uint8Array(W * H);
{ const stack = []; for (const [la, lo] of SEAS) { const [x, y] = cell(la, lo); if (land[y * W + x] >= 0) throw new Error(`a sea is said to be at ${la}, ${lo}: it is land`); stack.push(y * W + x); sea[y * W + x] = 1; }
  while (stack.length) { const j = stack.pop(), x = j % W; for (const d of [1, -1, W, -W]) { const q = j + d; if (q < 0 || q >= W * H || (d === 1 && x === W - 1) || (d === -1 && x === 0)) continue; if (land[q] < 0 && !sea[q]) { sea[q] = 1; stack.push(q); } } } }

// ---------------------------------------------------------------------------------------------- who is beside whom
const border = new Map(); // "a,b" (a < b) → { n: the length of their border (cell sides), peaks: how much of it is along a range, by: how much along each range }
const coast = new Array(N).fill(false), area = new Array(N).fill(0);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, a = land[i];
  if (a < 0) continue;
  area[a]++;
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const j = ny * W + nx, b = land[j];
    if (b < 0) { if (sea[j]) coast[a] = true; continue; }
    if (b > a) { const key = `${a},${b}`, e = border.get(key) || { n: 0, peaks: 0, by: new Map() }; e.n++; const r = near[i] || near[j]; if (r) { e.peaks++; e.by.set(r - 1, (e.by.get(r - 1) || 0) + 1); } border.set(key, e); }
  }
}
const next = LANDS.map(() => []), shut = LANDS.map(() => []);
const ridgeName = new Map(); // "a,b" (a < b) → the range that shuts that border
const said = (list, a, b) => list.find(([p, q]) => (LANDS[a][0] === p && LANDS[b][0] === q) || (LANDS[a][0] === q && LANDS[b][0] === p));
for (const pair of [...APART, ...SHUT, ...OPEN]) for (const name of pair.slice(0, 2)) if (!LANDS.some((l) => l[0] === name)) throw new Error(`no land called ${name}`);
for (const [key, e] of border) {
  if (e.n < 5) continue; // (two lands that only touch are not neighbours)
  const [a, b] = key.split(',').map(Number);
  if (said(APART, a, b)) continue;
  next[a].push(b); next[b].push(a);
  const forced = said(SHUT, a, b);
  if ((forced || e.peaks / e.n >= 0.5) && !said(OPEN, a, b)) {
    shut[a].push(b); shut[b].push(a);
    ridgeName.set(key, forced ? forced[2] : RANGES[[...e.by].sort((p, q) => q[1] - p[1])[0][0]].name);
  }
}
for (const [p, q] of SHUT) { const a = LANDS.findIndex((l) => l[0] === p), b = LANDS.findIndex((l) => l[0] === q); if (!next[a].includes(b)) throw new Error(`${p} and ${q} are said to be parted by a range: they are not neighbours`); }
// (nobody is walled in: a land with no way out by land and no coast has the shortest of its shut borders opened)
for (let a = 0; a < N; a++) {
  if (coast[a] || next[a].some((b) => !shut[a].includes(b))) continue;
  const open = shut[a].slice().sort((p, q) => border.get(p < a ? `${p},${a}` : `${a},${p}`).peaks - border.get(q < a ? `${q},${a}` : `${a},${q}`).peaks)[0];
  if (open === undefined) throw new Error(`${LANDS[a][0]} has no neighbour and no coast`);
  shut[a] = shut[a].filter((b) => b !== open); shut[open] = shut[open].filter((b) => b !== a);
  ridgeName.delete(open < a ? `${open},${a}` : `${a},${open}`);
}

// ---------------------------------------------------------------------------------------------- the borders, traced
// The corners of the grid are (W + 1) by (H + 1); a side of a cell parts two cells. A border is walked from a corner
// where three lands (or two and the sea) meet to the next one: an arc, with the land on its left and on its right.
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : land[y * W + x]);
const CW = W + 1;
const east = new Uint8Array(CW * (H + 1)), south = new Uint8Array(CW * (H + 1)); // is the side going east / south from this corner a border? (1), walked already (2)
for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
  if (x < W && at(x, y - 1) !== at(x, y)) east[y * CW + x] = 1;
  if (y < H && at(x - 1, y) !== at(x, y)) south[y * CW + x] = 1;
}
const sides = (x, y) => (x < W && east[y * CW + x] ? 1 : 0) + (y < H && south[y * CW + x] ? 1 : 0) + (x > 0 && east[y * CW + x - 1] ? 1 : 0) + (y > 0 && south[(y - 1) * CW + x] ? 1 : 0);
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // east, south, west, north
const has = (x, y, d) => (d === 0 ? x < W && east[y * CW + x] : d === 1 ? y < H && south[y * CW + x] : d === 2 ? x > 0 && east[y * CW + x - 1] : y > 0 && south[(y - 1) * CW + x]);
const walked = (x, y, d) => (d === 0 ? east[y * CW + x] : d === 1 ? south[y * CW + x] : d === 2 ? east[y * CW + x - 1] : south[(y - 1) * CW + x]) === 2;
const mark = (x, y, d) => { if (d === 0) east[y * CW + x] = 2; else if (d === 1) south[y * CW + x] = 2; else if (d === 2) east[y * CW + x - 1] = 2; else south[(y - 1) * CW + x] = 2; };
/** The lands on the left and on the right of somebody who walks the side `d` out of corner (x, y). */
const beside = (x, y, d) => (d === 0 ? [at(x, y - 1), at(x, y)] : d === 1 ? [at(x, y), at(x - 1, y)] : d === 2 ? [at(x - 1, y), at(x - 1, y - 1)] : [at(x - 1, y - 1), at(x, y - 1)]);
const ARCS = [];
const walk = (x0, y0, d0) => {
  const [l, r] = beside(x0, y0, d0), pts = [x0, y0];
  let x = x0, y = y0, d = d0;
  for (;;) {
    mark(x, y, d); x += DIRS[d][0]; y += DIRS[d][1]; pts.push(x, y);
    if (sides(x, y) !== 2 || (x === x0 && y === y0)) break;
    d = [0, 1, 2, 3].find((q) => q !== (d + 2) % 4 && has(x, y, q));
  }
  ARCS.push({ l, r, pts, from: y0 * CW + x0, to: y * CW + x });
};
for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { if (sides(x, y) <= 2) continue; for (let d = 0; d < 4; d++) if (has(x, y, d) && !walked(x, y, d)) walk(x, y, d); }
for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) for (let d = 0; d < 2; d++) if (has(x, y, d) && !walked(x, y, d)) walk(x, y, d); // (the rings that meet nobody: islands)
// each arc is drawn smooth, once: fewer points (none further than most of a cell from the walk), its corners cut twice,
// and what the cutting left in a straight line taken out again
const EPS = 0.8;
const fewer = (p, eps) => {
  const n = p.length / 2, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let far = -1, fd = eps;
    const ax = p[a * 2], ay = p[a * 2 + 1], bx = p[b * 2], by = p[b * 2 + 1], len = Math.hypot(bx - ax, by - ay);
    for (let i = a + 1; i < b; i++) { const d = len > 0 ? Math.abs((p[i * 2] - ax) * (by - ay) - (p[i * 2 + 1] - ay) * (bx - ax)) / len : Math.hypot(p[i * 2] - ax, p[i * 2 + 1] - ay); if (d > fd) { fd = d; far = i; } }
    if (far >= 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i * 2], p[i * 2 + 1]); return out;
};
const cut = (p, closed) => {
  const n = p.length / 2, out = [];
  if (!closed) out.push(p[0], p[1]);
  for (let i = 0; i + 1 < n; i++) { const ax = p[i * 2], ay = p[i * 2 + 1], bx = p[i * 2 + 2], by = p[i * 2 + 3]; if (closed || i > 0) out.push(ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25); if (closed || i + 2 < n) out.push(ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75); }
  if (!closed) out.push(p[n * 2 - 2], p[n * 2 - 1]); else out.push(out[0], out[1]);
  return out;
};
for (const a of ARCS) {
  const closed = a.from === a.to;
  let p = a.pts;
  if (closed) { // (a ring is cut where it is furthest from its start, and each half made of fewer points)
    const n = p.length / 2; let far = 1, fd = 0;
    for (let i = 1; i < n - 1; i++) { const d = Math.hypot(p[i * 2] - p[0], p[i * 2 + 1] - p[1]); if (d > fd) { fd = d; far = i; } }
    const h1 = fewer(p.slice(0, far * 2 + 2), EPS), h2 = fewer(p.slice(far * 2), EPS);
    p = [...h1, ...h2.slice(2)];
  } else p = fewer(p, EPS);
  p = cut(cut(p, closed), closed);
  if (closed) { const n = p.length / 2, far = Math.floor(n / 2); p = [...fewer(p.slice(0, far * 2 + 2), 0.13), ...fewer(p.slice(far * 2), 0.13).slice(2)]; } else p = fewer(p, 0.13);
  a.pts = p.map((v) => Math.round(v * 10)); // (tenths of a cell, whole numbers)
}
// the rings of each land: its arcs, end to end, the land on the left
const rings = LANDS.map(() => []);
{
  const out = LANDS.map(() => new Map()); // land → corner → [the arcs that leave it with the land on their left (an arc walked backwards: ~its number)]
  ARCS.forEach((a, k) => {
    if (a.l >= 0) { const m = out[a.l]; if (!m.has(a.from)) m.set(a.from, []); m.get(a.from).push(k); }
    if (a.r >= 0) { const m = out[a.r]; if (!m.has(a.to)) m.set(a.to, []); m.get(a.to).push(~k); }
  });
  for (let t = 0; t < N; t++) {
    const m = out[t];
    for (const [start, list] of m) {
      while (list.length) {
        const ring = []; let k = list.pop(), guard = 0;
        for (;;) {
          ring.push(k);
          const end = k >= 0 ? ARCS[k].to : ARCS[~k].from;
          if (end === start) break;
          const more = m.get(end);
          if (!more || !more.length || ++guard > 100000) throw new Error(`the border of ${LANDS[t][0]} does not close`);
          k = more.pop();
        }
        rings[t].push(ring);
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------- where its name goes, its city
const spot = LANDS.map(() => [0, 0, 0]);
{
  // (how far each cell of a land is from its border — the name goes where that is greatest, in its largest piece)
  const d = new Uint16Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (land[i] < 0) continue; const a = land[i]; d[i] = Math.min(x > 0 && land[i - 1] === a ? d[i - 1] + 2 : 2, y > 0 && land[i - W] === a ? d[i - W] + 2 : 2, x > 0 && y > 0 && land[i - W - 1] === a ? d[i - W - 1] + 3 : 3, x < W - 1 && y > 0 && land[i - W + 1] === a ? d[i - W + 1] + 3 : 3); }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (land[i] < 0) continue; const a = land[i]; d[i] = Math.min(d[i], x < W - 1 && land[i + 1] === a ? d[i + 1] + 2 : 2, y < H - 1 && land[i + W] === a ? d[i + W] + 2 : 2, x < W - 1 && y < H - 1 && land[i + W + 1] === a ? d[i + W + 1] + 3 : 3, x > 0 && y < H - 1 && land[i + W - 1] === a ? d[i + W - 1] + 3 : 3); }
  for (let i = 0; i < W * H; i++) { const a = land[i]; if (a >= 0 && d[i] > spot[a][2]) spot[a] = [i % W, Math.floor(i / W), d[i]]; }
}
const cityOf = LANDS.map((row, id) => {
  const c = row.find((p) => p && p.city);
  if (!c) return null;
  let [x, y] = cell(c.at[0], c.at[1]);
  if (land[y * W + x] !== id) { // (a city that fell in the sea, or over a border: onto the nearest ground of its land)
    let bd = 1e9, bx = spot[id][0], by = spot[id][1];
    for (let r = 1; r < 60 && bd >= 1e9; r++) for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) { if (xx < 0 || yy < 0 || xx >= W || yy >= H || land[yy * W + xx] !== id) continue; const dd = Math.hypot(xx - x, yy - y); if (dd < bd) { bd = dd; bx = xx; by = yy; } }
    x = bx; y = by;
  }
  return { name: c.city, home: c.home ?? -1, at: [x * 10 + 5, y * 10 + 5] };
});

// ---------------------------------------------------------------------------------------------- the file
const nums = (a) => `[${a.join(',')}]`;
const lines = [];
lines.push('// The map of Robot Empire: the world laid flat — 130 lands in seven regions, their borders (each drawn once, and shared by');
lines.push('// the two lands it parts), the borders mountains shut, the cities. WRITTEN BY tools/empire-make.mjs — never by hand: change its');
lines.push('// tables and run it again. Outlines of the countries: Natural Earth (public domain).');
lines.push('// Lengths are tenths of a cell of the grid the map was traced on; (0, 0) is its north-west corner.');
lines.push(`export const SIZE = { w: ${W * 10}, h: ${H * 10} };`);
lines.push('/** What of the world the map shows (degrees): cut at the meridian `west`, from the latitude `north` down to `south` — a Miller projection. */');
lines.push(`export const FRAME = { west: ${CUT}, north: ${LAT1}, south: ${LAT0} };`);
lines.push('/** The regions: their name, what holding all of one yields each spring ($), where the name is written (in the sea). */');
lines.push(`export const REGIONS = [\n${REGIONS.map((r) => { const [x, y] = px(r.at[1], r.at[0]); return `  { name: ${JSON.stringify(r.name)}, bonus: ${r.bonus}, at: [${Math.round(x * 10)}, ${Math.round(y * 10)}] },`; }).join('\n')}\n];`);
lines.push('/**');
lines.push(' * The lands. `ground`: 0 plains, 1 forest, 2 hills, 3 mountains, 4 desert, 6 ice; `gold`: what it yields each spring ($);');
lines.push(' * `city`: null, or { name, home (the empire whose home it is, -1: nobody\'s), at }; `coast`: is it by the sea; `next`: the');
lines.push(' * lands beside it; `shut`: those of them a range parts it from; `at`: where its name is written, `room`: how far that is');
lines.push(' * from its nearest border; `rings`: its outline — arcs end to end (an arc walked backwards: ~its number).');
lines.push(' */');
lines.push('export const LANDS = [');
LANDS.forEach((row, id) => {
  const c = cityOf[id];
  lines.push(`  { name: ${JSON.stringify(row[0])}, region: ${row[1]}, ground: ${row[2]}, gold: ${row[3] * 100}, city: ${c ? `{ name: ${JSON.stringify(c.name)}, home: ${c.home}, at: ${nums(c.at)} }` : 'null'}, coast: ${coast[id]}, next: ${nums(next[id].slice().sort((a, b) => a - b))}, shut: ${nums(shut[id].slice().sort((a, b) => a - b))}, at: [${spot[id][0] * 10 + 5}, ${spot[id][1] * 10 + 5}], room: ${Math.round(spot[id][2] * 5)}, rings: [${rings[id].map(nums).join(', ')}] },`);
});
lines.push('];');
lines.push('/** The arcs: the points of each (x, y, x, y…), and the lands on its left and on its right (-1: water). */');
lines.push(`export const ARCS = [\n${ARCS.map((a) => `  ${nums(a.pts)},`).join('\n')}\n];`);
lines.push(`export const BESIDE = [${ARCS.map((a) => `${a.l},${a.r}`).join(', ')}];`);
lines.push('/** The borders a range of mountains shuts: the two lands it parts (a < b) and the name of the range. The mountains are drawn on those borders, and nowhere else. */');
lines.push(`export const RIDGES = [\n${[...ridgeName].map(([key, name]) => { const [a, b] = key.split(',').map(Number); return [a, b, name]; }).sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(([a, b, name]) => `  { a: ${a}, b: ${b}, name: ${JSON.stringify(name)} }, // ${LANDS[a][0]} · ${LANDS[b][0]}`).join('\n')}\n];`);
const text = `${lines.join('\n')}\n`;

const points = ARCS.reduce((n, a) => n + a.pts.length / 2, 0);
const report = `${N} lands, ${REGIONS.length} regions, ${[...border.values()].filter((e) => e.n >= 5).length} borders (${shut.reduce((n, s) => n + s.length, 0) / 2} shut by a range), ${coast.filter(Boolean).length} on a coast, ${cityOf.filter(Boolean).length} cities; ${ARCS.length} arcs, ${points} points, ${Math.round(text.length / 1024)} KB`;
if (N !== 130) throw new Error(`${N} lands: 130 are wanted`);
if (opt.verbose || opt.dry) for (let id = 0; id < N; id++) console.log(`${String(id).padStart(3)} ${LANDS[id][0].padEnd(22)} ${REGIONS[LANDS[id][1]].name.padEnd(22)} ${String(area[id]).padStart(6)} cells ${coast[id] ? 'coast' : '     '} next: ${next[id].map((b) => LANDS[b][0] + (shut[id].includes(b) ? '^' : '')).join(', ')}`);
if (opt.picture) {
  const { createRequire } = await import('node:module');
  const sharp = createRequire(path.join(ROOT, 'package.json'))('sharp');
  const TONES = [[214, 180, 120], [150, 190, 120], [190, 160, 200], [225, 200, 130], [200, 150, 120], [140, 180, 190], [210, 140, 150]];
  const paths = LANDS.map((row, id) => { const q = (((id * 2654435761) >>> 0) % 40) - 20, c = TONES[row[1]].map((v) => Math.max(0, Math.min(255, v + q))); const d = rings[id].map((ring) => { const pts = []; for (const k of ring) { const p = k >= 0 ? ARCS[k].pts : ARCS[~k].pts, n = p.length / 2; for (let i = 0; i < n; i++) { const j = k >= 0 ? i : n - 1 - i; pts.push(`${p[j * 2] / 10},${p[j * 2 + 1] / 10}`); } } return `M${pts.join('L')}Z`; }).join(''); return `<path d="${d}" fill="rgb(${c.join()})" fill-rule="evenodd" stroke="#3a2c1c" stroke-width="0.7"/>`; });
  const ranges = RANGES.map((r) => `<polyline points="${r.pts.map(([la, lo]) => px(lo, la).join(',')).join(' ')}" fill="none" stroke="#5a3a1a" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 6"/>`);
  const shutLines = []; ARCS.forEach((a) => { if (a.l >= 0 && a.r >= 0 && shut[a.l].includes(a.r)) { const p = a.pts, pts = []; for (let i = 0; i < p.length; i += 2) pts.push(`${p[i] / 10},${p[i + 1] / 10}`); shutLines.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#b02a1a" stroke-width="2.6"/>`); } });
  const dots = cityOf.map((c, id) => (c ? `<circle cx="${c.at[0] / 10}" cy="${c.at[1] / 10}" r="${c.home >= 0 ? 7 : 4.5}" fill="${c.home >= 0 ? '#ffd21a' : '#ffffff'}" stroke="#222" stroke-width="1.5"/>` : `<circle cx="${spot[id][0]}" cy="${spot[id][1]}" r="2" fill="#222"/>`));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#7fb2c8"/>${paths.join('')}${ranges.join('')}${shutLines.join('')}${dots.join('')}</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(String(opt.picture));
}
if (opt.check) { const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (now !== text) { console.error('src/world/zones/games/empire/map.js is not what tools/empire-make.mjs writes: run it again'); process.exit(1); } console.log(`the map is what its tool writes: ${report}`); } else if (opt.dry) console.log(`(nothing written) ${report}`);
else { fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, text); console.log(`written: ${report}`); }
