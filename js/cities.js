/* The cities: look, shop signs, jokes, rivals, music and landmarks. */
'use strict';
/* Landmarks: [type, position along the route 0..1, side (-1 left, 1 right, 0 across the road), name shown to the player] */
const ROUTES = [
  { id: 'bazaar', name: 'Jaipur', blurb: 'Pink City Dash', len: 5400, seed: 11, tip: 'Padharo mhare des. Helmet pehen ke.',
    bend: [[.55, 640, 0], [.24, 370, 1.3]], hill: [[4, 520, 0], [1.6, 240, 2]],
    sky: [0x2f8fd6, 0xbfe3f2], fog: 0xf0dcc8, fogNear: 110, fogFar: 460, sun: 0xfff0d2, sunI: 2.6, hemi: [0xe6ecff, 0xc79a78, 2.7], sunDir: [-.55, .8, .35], ground: 0xd1a56e, night: false, coast: false, traffic: 9,
    walls: [0xe08a74, 0xd97762, 0xe89c86, 0xcf6a56, 0xefb096], trim: 0xfff1e2, flow: ['auto', 'truck', 'auto', 'car', 'taxi', 'auto', 'bus', 'car', 'truck'],
    marks: [['pol', .075, 0, 'Ajmeri Gate'], ['hawa', .22, 1, 'Hawa Mahal'], ['balloons', .34, -1, 'Hot-air balloon point'], ['patrika', .48, 0, 'Patrika Gate'], ['amber', .64, -1, 'Amber Fort'], ['pol', .8, 0, 'Sanganeri Gate'], ['hawa', .92, -1, 'Hawa Mahal, selfie side']],
    names: ['Bhanwar', 'Kajri', 'Gopal', 'Chanda', 'Bhairu', 'Meenu', 'Lakhan'],
    signs: ['जयपुर स्वीट्स', 'PYAAZ KACHORI', 'LASSI WALA', 'MOJDI HOUSE', 'BANDHANI SAREES', 'RAJAI ₹999', 'GHEWAR KING', 'PAGDI TAILORS', 'ASLI HAVELI', 'DAL BAATI', 'HOTEL ROYAL-ISH', 'CAMEL SERVICE', 'GEMS (ASLI)', 'KULFI KING', 'BLOCK PRINT', 'THALI HOUSE', 'XEROX ₹1', 'KATHPUTLI SHOP', 'BLUE POTTERY', 'BAND BAJA'],
    truck: 'PADHARO|MHARE DES', bus: 'HAWA MAHAL 3', boards: ['CAMEL PARKING|ONLY', 'KACHORI BREAK|500 m', 'PINK KYUN HAI?|POOCHO MAT', 'SLOW DOWN|RAJA JI SO RAHE HAIN', 'PHOTO MAT LO|RACE JEETO', 'JAIPUR|KHAMMA GHANI'],
    music: { bpm: 126, key: 146.8, roots: [0, 0, 1, 0, 0, 5, 1, 0], wave: 'sawtooth', lines: [[12, , 13, 16, , 13, 12, , 11, 12, , 8, 7, , 8, 11], [16, , 17, 19, , 17, 16, , 13, , 16, 13, 12, , , ,]] },
    lines: { hit: ['Khamma ghani, ab thappad khao!', 'Pagdi mat chhoona!'], pass: ['Oont bhi tujhse tez hai!', 'Hukum, side dijiye!'] } },

  { id: 'marine', name: 'Mumbai', blurb: 'Marine Drive Rush', len: 6400, seed: 29, tip: 'Local chhoot gayi? Bike se chalo.',
    bend: [[.6, 980, .5], [.2, 480, 2]], hill: [[2.5, 700, 1], [1, 300, 0]],
    sky: [0x5a4fa0, 0xffa566], fog: 0xf5a877, fogNear: 130, fogFar: 560, sun: 0xffb46b, sunI: 2.7, hemi: [0xffc7a8, 0x94708a, 2.5], sunDir: [.75, .33, .75], ground: 0xc79a6a, night: false, coast: true, water: 0x2f7fa0, traffic: 8,
    walls: [0xf3e3c2, 0x8fd0c8, 0xf2b7a5, 0xf7d58a, 0xc9b8e4, 0xe9d3b0, 0x9cc3e6], flow: ['taxi', 'taxi', 'bus', 'taxi', 'car', 'auto', 'taxi', 'car'], bridge: [3000, 3400, 'sealink'],
    marks: [['gateway', .13, 1, 'Gateway of India'], ['cst', .3, -1, 'CSMT Station'], ['', .49, 0, 'Bandra-Worli Sea Link'], ['filmy', .64, -1, 'Film City'], ['cst', .78, -1, 'CSMT again. Wrong train?'], ['gateway', .9, 1, 'Gateway of India']],
    names: ['Pakya', 'Shanti', 'Raju', 'Munni', 'Chotu', 'Kanta', 'Salim'],
    signs: ['मुंबई वडा पाव', 'VADA PAV ₹15', 'CUTTING CHAI', 'PAV BHAJI', 'IRANI CAFE', '1 RK SEA VIEW', 'PAANI PURI', 'BHAI TAILORS', 'ACTING CLASSES', 'BHEL PURI', 'HOTEL SEA-ISH', 'DABBA SERVICE', 'BROKER BABU', 'KALA KHATTA', 'LOCAL PASS', 'MISAL HOUSE', 'XEROX ₹1', 'GYM & JIM', 'FISH FRY', 'BAND BAJA'],
    truck: 'DEKHO MAGAR|PYAR SE', bus: 'CHURCHGATE 123', boards: ['PARKING?|HA HA HA', '1 BHK SEA VIEW|SIRF ₹9 CRORE', 'NEXT LOCAL|KABHI BHI', 'VIRAR WALE|PEECHE HATO', 'TRAFFIC NAHI HAI?|SAPNA HOGA', 'AAMCHI MUMBAI|HALU CHALA'],
    music: { bpm: 140, key: 164.8, roots: [0, 0, 5, 5, 7, 5, 0, 0], wave: 'square', lines: [[12, 12, , 14, 16, , 14, 12, , 9, , 12, 14, , 12, ,], [16, , 19, 16, , 14, 12, , 14, 14, , 16, 14, , 9, ,]] },
    lines: { hit: ['Ae shaane! Lagaau kya?', 'Bheja fry karega kya?'], pass: ['Ae hero, side de!', 'Meri local chhoot rahi hai!'] } },

  { id: 'monsoon', name: 'Kolkata', blurb: 'Howrah Monsoon', len: 7000, seed: 47, tip: 'Aaram se dada. Mishti kha ke jao.',
    bend: [[.6, 760, 1], [.22, 400, .4]], hill: [[7, 560, 0], [2.4, 270, 1]],
    sky: [0x0b1030, 0x40336e], fog: 0x2a2752, fogNear: 70, fogFar: 390, sun: 0x9fb4ff, sunI: 1.1, hemi: [0x7f86d8, 0x4a3a62, 2], sunDir: [-.4, .8, -.3], ground: 0x2c4038, night: true, rain: true, coast: false, water: 0x18224e, traffic: 10,
    walls: [0xe9c56a, 0xb5493c, 0xd9d0b8, 0x6f9c84, 0xd98a4e, 0xa8b7c9], flow: ['ytaxi', 'ytaxi', 'tram', 'ytaxi', 'bus', 'car', 'ytaxi', 'auto', 'ytaxi', 'car'], bridge: [2600, 3000, 'howrah'],
    marks: [['victoria', .15, 1, 'Victoria Memorial'], ['', .39, 0, 'Howrah Bridge'], ['bigben', .56, -1, 'Big Ben, Lake Town branch'], ['victoria', .74, -1, 'Victoria Memorial'], ['bigben', .9, 1, 'Not London. Lake Town']],
    names: ['Bapi', 'Mishti', 'Poltu', 'Tuktuki', 'Ghoton', 'Buri', 'Khokon'],
    signs: ['রসগোল্লা HOUSE', 'KATHI ROLL', 'MISHTI DOI', 'FISH MARKET', 'TANT SAREES', 'BOI PARA BOOKS', 'PHUCHKA', 'DADA TAILORS', 'CARROM CLUB', 'JHAL MURI', 'HOTEL HOWRAH', 'UMBRELLA HOSPITAL', 'ADDA CORNER', 'SANDESH KING', 'FOOTBALL FANS', 'KOSHA MANGSHO', 'XEROX ₹1', 'MONKEY CAP HUB', 'ACIDITY POINT', 'BAND BAJA'],
    truck: 'ONE FISH|TWO FISH', bus: 'HOWRAH-SEALDAH', boards: ['MISHTI BREAK|500 m', 'JALDI KYUN?|CHA KHAO', 'ADDA ZONE|NO HURRY', 'BARISH HAI|CHHATA KAHAN?', 'FISH CROSSING|SLOW', 'KOLKATA|ASHUN ASHUN'],
    music: { bpm: 132, key: 130.8, roots: [0, 0, -3, -3, 5, 5, 7, 0], wave: 'triangle', lines: [[12, , 14, 16, , 19, , 16, 14, , 16, 14, 12, , 9, ,], [19, , 21, 19, , 16, , 14, 16, , 14, 12, , 14, , ,]] },
    lines: { hit: ['Dada, ki korcho?!', 'Eta ki holo?!'], pass: ['Dada, cha khaben?', 'Aaste dada, aaste!'] } },

  { id: 'delhi', name: 'Delhi', blurb: 'Dilli Ki Sardi', len: 6000, seed: 73, tip: 'Jaanta nahi mera baap kaun hai?',
    bend: [[.5, 820, .3], [.22, 430, 1]], hill: [[2, 640, 0], [1, 310, 1]],
    sky: [0x86a9c8, 0xf6dcae], fog: 0xdcc59c, fogNear: 120, fogFar: 430, sun: 0xffe2b0, sunI: 2.3, hemi: [0xf2ecdf, 0xa09070, 2.7], sunDir: [-.5, .6, -.45], ground: 0x7d9a50, trees: .25, night: false, coast: false, traffic: 10,
    walls: [0xf0e6d2, 0xb8604a, 0xe3cfa4, 0xd8d8d4, 0xc98b62, 0xf4f1ea], flow: ['auto', 'car', 'car', 'auto', 'bus', 'car', 'taxi', 'auto', 'car', 'truck'],
    marks: [['indiagate', .12, 1, 'India Gate'], ['metro', .25, 0, 'Delhi Metro'], ['redfort', .38, -1, 'Red Fort'], ['qutub', .53, 1, 'Qutub Minar'], ['metro', .64, 0, 'Metro. Mind the gap'], ['lotus', .76, -1, 'Lotus Temple'], ['indiagate', .91, 1, 'India Gate']],
    names: ['Bunty', 'Pinky', 'Guddu', 'Sweety', 'Chintu', 'Lovely', 'Raju'],
    signs: ['छोले भटूरे', 'MOMO POINT', 'CHAI SUTTA BAR', 'LEHENGA HOUSE', 'KAROL FASHION', 'PG FOR BOYS', 'PARANTHE GALI', 'PUNJABI TAILORS', 'UPSC COACHING', 'GOLGAPPE', 'HOTEL CP-ISH', 'PROPERTY DEALER', 'VIP NUMBER PLATE', 'KULFI FALUDA', 'JUGAAD REPAIRS', 'BUTTER CHICKEN', 'XEROX ₹1', 'IELTS CANADA', 'DHABA NO. 1', 'BAND BAJA'],
    truck: 'BURI NAZAR WALE|TERA MUH KALA', bus: 'KASHMERE GATE', boards: ['TU JAANTA NAHI|MERA BAAP KAUN HAI', 'FOG CHAL|RAHA HAI', 'MOMOS AHEAD|CONTROL', 'GURGAON 30 km|3 GHANTE', 'HORN BAJANE SE|JAM NAHI KHULTA', 'DILLI|DIL WALON KI'],
    music: { bpm: 134, key: 146.8, roots: [0, 0, 5, 5, -2, -2, 0, 0], wave: 'square', lines: [[12, , 12, 13, , 12, , 10, 12, , 8, 7, , 5, 7, ,], [12, , 15, , 13, 12, , 10, , 12, , 13, 12, , 10, ,]] },
    lines: { hit: ['Jaanta nahi mera baap kaun hai?', 'Oye teri toh!'], pass: ['Oye, side ho ja!', 'Momo khila, tab jaane dunga!'] } },

  { id: 'bengaluru', name: 'Bengaluru', blurb: 'Silk Board Escape', len: 6000, seed: 97, tip: 'Swalpa adjust maadi. ETA: 2 hours.',
    bend: [[.55, 700, .6], [.22, 390, 0]], hill: [[4, 600, 0], [1.6, 290, 1]],
    sky: [0x4f86c9, 0xdcecf5], fog: 0xd6e4e6, fogNear: 110, fogFar: 450, sun: 0xfff4dc, sunI: 2.4, hemi: [0xe4eeff, 0x8fa070, 2.7], sunDir: [.55, .8, .3], ground: 0x6f9e4c, trees: .35, bloom: true, night: false, coast: false, traffic: 10,
    walls: [0xf4efe4, 0xc9d8dc, 0xe7c9a6, 0xb7c7a0, 0xd9a48c, 0xbcd0e6], flow: ['car', 'auto', 'car', 'taxi', 'auto', 'bus', 'car', 'auto', 'car', 'truck'],
    marks: [['vidhana', .13, 1, 'Vidhana Soudha'], ['namma', .27, 0, 'Namma Metro'], ['techpark', .4, -1, 'Tech park. Standup at 10'], ['glasshouse', .55, 1, 'Lalbagh Glass House'], ['namma', .68, 0, 'Namma Metro, Purple Line'], ['techpark', .8, 1, 'Another tech park'], ['vidhana', .93, -1, 'Vidhana Soudha']],
    names: ['Manju', 'Techie Ravi', 'Swathi', 'Nagesh', 'Bhavana', 'CEO Kiran', 'Puneeth'],
    signs: ['ದೋಸೆ CORNER', 'FILTER KAAPI', 'STARTUP #4096', 'DARSHINI', 'SILK SAREES', 'PG WITH WIFI', 'MASALE DOSE', 'AGILE TAILORS', 'JAVA (COFFEE)', 'IDLI VADA', 'HOTEL MG-ISH', 'LAPTOP HOSPITAL', 'NO BROKER. LOL', 'KESARI BATH', 'CLOUD KITCHEN', 'BISI BELE BATH', 'XEROX ₹1', 'CRAFT BUTTERMILK', 'TECH PARK', 'BAND BAJA'],
    truck: 'SWALPA ADJUST|MAADI', bus: 'MAJESTIC 335E', boards: ['SILK BOARD|2 km = 2 HOURS', 'POTHOLE v2.0|NOW LIVE', 'KANNADA|GOTTILLA?', 'WFH KARO|ROAD BACHAO', 'STANDUP CALL?|MUTE YOUR HORN', 'BENGALURU|BANNI BANNI'],
    music: { bpm: 128, key: 155.6, roots: [0, 0, 5, 7, 0, 0, 5, 0], wave: 'triangle', lines: [[12, , 16, , 19, , 16, 14, 12, , 11, 12, , , 7, ,], [19, , 17, 16, , 14, 12, , 14, , 16, 17, , 16, , ,]] },
    lines: { hit: ['Yen guru, saaka?', 'Bug fix kar diya!'], pass: ['Swalpa adjust maadi!', 'Meri standup call hai!'] } },

  { id: 'hyderabad', name: 'Hyderabad', blurb: 'Biryani Express', len: 6400, seed: 131, tip: 'Biryani thandi ho rahi hai, miya!',
    bend: [[.55, 860, .2], [.22, 420, 1]], hill: [[5, 640, 0], [2, 310, 1]],
    sky: [0x1b1b4a, 0xd9698a], fog: 0x6a4570, fogNear: 90, fogFar: 450, sun: 0xffb08a, sunI: 1.5, hemi: [0xb79ad8, 0x7a5a50, 2.4], sunDir: [-.6, .45, .6], ground: 0x7a6250, night: true, coast: false, water: 0x33305f, traffic: 9,
    walls: [0xf0ddb8, 0xd9b48a, 0x9cc0a8, 0xe0a07c, 0xcfc3dc, 0xe8d6c0], flow: ['auto', 'car', 'auto', 'bus', 'taxi', 'auto', 'car', 'truck', 'car'], bridge: [3400, 3800, 'sealink'],
    marks: [['charminar', .14, 1, 'Charminar'], ['cyber', .3, -1, 'Cyber Towers, HITEC City'], ['', .55, 0, 'Durgam Cheruvu Cable Bridge'], ['golconda', .73, 1, 'Golconda Fort'], ['charminar', .91, -1, 'Charminar']],
    names: ['Saleem Bhai', 'Ayesha', 'Srinu', 'Lakshmi', 'Pasha', 'Jyothi', 'Ismail'],
    signs: ['హైదరాబాద్ బిర్యానీ', 'DUM BIRYANI', 'IRANI CHAI', 'OSMANIA BISCUIT', 'PEARL PALACE', 'BANGLES BAZAAR', 'HALEEM HOUSE', 'NAWAB TAILORS', 'BIRYANI AGAIN', 'MIRCHI BAJJI', 'HOTEL NIZAM-ISH', 'EXTRA RAITA', 'VISA GUARANTEE*', 'DOUBLE KA MEETHA', 'PEARLS (ASLI)', 'MORE BIRYANI', 'XEROX ₹1', 'SHERWANI KING', 'BIRYANI LOANS', 'MARFA BAND'],
    truck: 'NAKKO|BABA', bus: 'KOTI 218', boards: ['BIRYANI 500 m|RACE ROK DO?', 'NAKKO SPEED|KARO MIYA', 'HALLU HALLU|CHALAO', 'EXTRA MASALA|AHEAD', 'POTHOLE HAI|YA KUAAN?', 'HYDERABAD|AAO MIYA'],
    music: { bpm: 138, key: 138.6, roots: [0, 0, 1, 1, 0, 5, 1, 0], wave: 'sawtooth', lines: [[12, 13, 16, , 13, 12, , 12, , 10, 8, , 10, 12, , ,], [19, , 17, 16, , 17, 16, 13, , 12, , 13, 12, , , ,]] },
    lines: { hit: ['Kya miya, hallu chalao!', 'Nakko baba, nakko!'], pass: ['Biryani thandi ho ri miya!', 'Side dete ki nai?'] } },

  { id: 'chennai', name: 'Chennai', blurb: 'Marina Kuthu', len: 6200, seed: 163, tip: 'Hot, hotter, Chennai. Vaanga vaanga!',
    bend: [[.55, 900, 0], [.22, 450, 1.4]], hill: [[2, 700, 0], [.8, 310, 0]],
    sky: [0x1f86d8, 0xcdeaf6], fog: 0xd8ecf0, fogNear: 140, fogFar: 580, sun: 0xfff2c8, sunI: 3, hemi: [0xe2f2ff, 0xd8b98a, 2.6], sunDir: [.5, .85, .2], ground: 0xdcb77e, night: false, coast: true, water: 0x1f95b5, traffic: 8,
    walls: [0xf7e27a, 0x7fd0c0, 0xf4a27c, 0xf6f1e4, 0xe88fb0, 0x9ad07f, 0x8db7ea], flow: ['auto', 'bus', 'auto', 'car', 'auto', 'taxi', 'car', 'auto'], bridge: [3000, 3300, 'napier'],
    marks: [['central', .13, -1, 'Chennai Central'], ['lighthouse', .27, 1, 'Marina Lighthouse'], ['gopuram', .39, -1, 'Mylapore Gopuram'], ['', .51, 0, 'Napier Bridge'], ['filmy', .65, -1, 'Kollywood. Whistle podu!'], ['lighthouse', .78, 1, 'Marina Lighthouse'], ['central', .91, -1, 'Chennai Central']],
    names: ['Mani', 'Selvi', 'Murugan', 'Kavitha', 'Kumar', 'Anbu', 'Priya'],
    signs: ['இட்லி கடை', 'FILTER KAAPI', 'SUNDAL ₹10', 'PAROTTA STALL', 'KANCHI SILKS', 'FAN + FAN + AC', 'MURUKKU MART', 'VESHTI WORLD', 'DOSA ENGINEERING', 'BAJJI SHOP', 'HOTEL MARINA-ISH', 'COOLING GLASS', 'RAIN COAT (UNUSED)', 'JIGARTHANDA', 'FAN CLUB OFFICE', 'MEALS READY', 'XEROX ₹1', 'JASMINE FLOWERS', 'TEA KADAI', 'KUTHU BAND'],
    truck: 'SOUND|HORN DA', bus: 'MARINA 27D', boards: ['3 SEASONS: HOT|HOTTER, HOTTEST', 'SUNDAL BREAK|500 m', 'WHISTLE PODU|HORN VENDAM', 'METER?|ENNA METER?', 'SHADE AHEAD|JUST KIDDING', 'CHENNAI|VAANGA VAANGA'],
    music: { bpm: 152, key: 164.8, roots: [0, 0, 0, 5, 0, 0, 7, 0], wave: 'square', lines: [[12, , 12, 15, , 12, , 17, 15, , 12, , 10, 12, , ,], [19, , 17, , 15, 17, , 15, 12, , 15, 12, , 10, 12, ,]] },
    lines: { hit: ['Enna da idhu?!', 'Dei! Po da!'], pass: ['Konjam side kudunga!', 'Whistle podu!'] } }
];

/* The other half of the day for each city. Kolkata and Hyderabad are night cities by default; the rest are day cities. */
const OTHER_TIME = {
  bazaar: { night: true, sky: [0x10123a, 0x7a3f60], fog: 0x43304e, fogNear: 100, fogFar: 440, sun: 0xb9c4ff, sunI: 1.1, hemi: [0x9a90d8, 0x7a4a48, 2.1], ground: 0x6a5048 },
  marine: { night: true, sky: [0x0a1236, 0x34508a], fog: 0x263763, fogNear: 110, fogFar: 520, sun: 0xb4c8ff, sunI: 1.2, hemi: [0x8a9ce0, 0x4a4460, 2.1], ground: 0x5f5560, water: 0x14264e },
  monsoon: { night: false, sky: [0x6f8296, 0xc3cdd0], fog: 0xb4c0c4, fogNear: 90, fogFar: 410, sun: 0xe8eef2, sunI: 1.4, hemi: [0xdfe8f0, 0x8a9080, 2.8], ground: 0x5f8a52, water: 0x7d8a72 },
  delhi: { night: true, sky: [0x141a33, 0x625c62], fog: 0x4c4850, fogNear: 60, fogFar: 340, sun: 0xc8d0f0, sunI: 1, hemi: [0x9a9cc8, 0x5a5048, 2.1], ground: 0x3a4c32 },
  bengaluru: { night: true, sky: [0x101a3c, 0x455694], fog: 0x323e6a, fogNear: 100, fogFar: 430, sun: 0xb8c8ff, sunI: 1.2, hemi: [0x8fa0e0, 0x3f5248, 2.1], ground: 0x32503a },
  hyderabad: { night: false, sky: [0x3f8fd0, 0xe6eef0], fog: 0xe2dcc8, fogNear: 110, fogFar: 460, sun: 0xfff0d0, sunI: 2.6, hemi: [0xe8f0ff, 0xc0a07a, 2.7], sunDir: [-.5, .8, -.3], ground: 0xb59a6c, water: 0x4f9aa8 },
  chennai: { night: true, sky: [0x0c1a40, 0x2f7390], fog: 0x274e66, fogNear: 120, fogFar: 540, sun: 0xc0d8ff, sunI: 1.2, hemi: [0x8ab0e0, 0x5a4c50, 2.1], ground: 0x6f6054, water: 0x12405a }
};
const atTime = (city, night) => night === city.night ? city : { ...city, ...OTHER_TIME[city.id] };

/* Free ride: the same city as an endless loop. Every bend and hill repeats exactly once per lap, so jumping back a lap cannot be seen.
   LAP must be a multiple of 600: the 100 m building blocks and the 24 m road texture both have to line up. */
const LAP = 8400;
function freeRoute(R) {
  const loop = (list, k) => list.map(([a, w, p]) => [a * k, LAP / Math.round(LAP / w), p]), B = R.bridge, b0 = B && Math.round(B[0] / R.len * LAP / 100) * 100;
  return { ...R, free: true, len: LAP, traffic: 4, bend: loop(R.bend, .7), hill: loop(R.hill, 1.25), bridge: B && [b0, b0 + B[1] - B[0], B[2]],
    marks: R.marks.map(([type, f, side, name]) => [type, LANDMARKS[type] || !B ? f : (b0 + f * R.len - B[0]) / LAP, side, name]) };
}
/* Ramps: length, height, half width, lift per unit of speed, and the most lift it gives */
const RAMPS = { kick: { len: 6, h: 1.1, w: 1.7, k: .13, max: 7.5 }, big: { len: 10, h: 2.2, w: 2.4, k: .19, max: 11.5 }, mega: { len: 16, h: 3.7, w: 3.2, k: .245, max: 15.5 } };

/* What people shout, in speech bubbles */
const LINES = {
  hit: ['Le beta!', 'Kaisa laga?', 'Aur chahiye?'],
  ouch: ['Arre baap re!', 'Mummy!', 'Maar daala!', 'Haddi toot gayi!', 'Mera helmet!'],
  near: ['Andha hai kya?', 'Dekh ke chala!', 'Ghar pe maa nahi hai?', 'Licence kisne diya?'],
  pass: ['Tata! Bye bye!', 'Peechhe hi reh!'],
  parcel: ['Parcel mera hai!', 'Paanch star dena!'],
  crash: ['Gaya kaam se!', 'Uth ja bhai!', 'Road tere baap ki nahi hai!'],
  cop: ['Ruk! Licence dikha!', 'Challan katega!', 'Side mein laga!'],
  win: ['Shabaash mere sher!', 'Ek number!'], lose: ['Beta, tumse na ho payega!']
};

/* ---- building blocks. Landmarks face -z, so an approaching rider sees the front. ---- */
const rotY = (M, a) => M.clone().multiply(new THREE.Matrix4().makeRotationY(a));
const shift = (M, x, y, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
/* A wall w wide and `top` high, pierced by a round arch */
function archWall(b, cx, z, w, top, open, spring, rise, depth, c, n = 16) {
  const p = (w - open) / 2; for (const k of [-1, 1]) b.box(cx + k * (open + p) / 2, top / 2 - 1, z, p, top + 2, depth, c);
  for (let i = 0; i < n; i++) { const x = -open / 2 + (i + .5) * open / n, y = spring + rise * Math.sqrt(1 - (x / (open / 2)) ** 2); b.box(cx + x, (y + top) / 2, z, open / n + .03, top - y, depth, c); }
}
function chhatri(b, x, y, z, k, c, dome) { b.box(x, y + .15 * k, z, 3 * k, .3 * k, 3 * k, c); for (const i of [-1, 1]) for (const j of [-1, 1]) b.cyl(x + i * 1.1 * k, y + 1.3 * k, z + j * 1.1 * k, .3 * k, 2.2 * k, .3 * k, c); b.box(x, y + 2.5 * k, z, 3.4 * k, .25 * k, 3.4 * k, c); b.add(GEO.dome, x, y + 2.6 * k, z, 2.8 * k, 3 * k, 2.8 * k, dome); b.cyl(x, y + 4.4 * k, z, .15 * k, 1 * k, .15 * k, 0xe8b83a); }
const crenels = (b, x0, x1, y, z, c, k = 1) => { for (let x = x0; x <= x1; x += 1.8 * k) b.box(x, y + .6 * k, z, 1.05 * k, 1.2 * k, .7, c); };
function flag(b, x, y, z) { b.cyl(x, y + 7, z, .3, 14, .3, 0xdddddd); for (const [i, c] of [[2, 0xff8a1f], [1, 0xffffff], [0, 0x138808]]) b.box(x + 3.2, y + 10.6 + i * 1.2, z, 6, 1.2, .1, c); b.add(GEO.ring, x + 3.2, y + 11.8, z, 1, 1, 1.4, 0x1a2a8a); }

const LANDMARKS = {
  /* gap: metres of street kept clear before the landmark; off: distance from the road */
  hawa: { gap: 120, off: 32, k: 1.5, build(b) {
    const C = 0xe8846a, D = 0xd0664f, W = 0xfff0e0; b.box(0, 12, 9, 26, 24, 8, D);
    for (const [n, y, h] of [[15, 0, 6.4], [15, 6.4, 5.8], [13, 12.2, 5.2], [7, 17.4, 4.6], [3, 22, 4.2]]) {
      b.box(0, y + h / 2, 2.5, n * 2.2 + 1, h, 5, C); b.box(0, y + h - .15, 2.3, n * 2.2 + 1.6, .35, 5.6, W);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.2; b.cyl(x, y + h * .42, 0, 1.75, h * .62, 1.5, D); b.box(x, y + h * .45, -.72, .62, h * .36, .12, 0x4e221c); b.box(x, y + h * .45, -.76, .07, h * .36, .12, W); b.box(x, y + h * .2, -.72, .9, .12, .16, W); b.add(GEO.dome, x, y + h * .73, 0, 1.9, 1.7, 1.7, C); b.box(x, y + h * .73 + 1, 0, .08, .5, .08, W); }
    }
    for (const x of [-15, 15]) chhatri(b, x, 11.5, 3, .9, W, C);
  } },
  pol: { over: true, build(b, g, colors) {
    const [C, D, W, A] = colors || [0xd8705a, 0xbf5642, 0xfff0e0, 0xe89c86];
    archWall(b, 0, 0, 36, 15, 22.4, 6.5, 5, 5, C, 20);
    for (let i = 0; i <= 26; i++) { const t = i / 26 * Math.PI, x = Math.cos(t) * 11.4, y = 6.5 + Math.sin(t) * 5.2; b.box(x, y, -2.6, .9, .9, .25, i % 2 ? W : A, 0, 0, t); }
    for (const k of [-1, 1]) { b.cyl(k * 15.5, 8, 0, 7, 18, 7, D); for (const y of [3, 9, 15]) b.cyl(k * 15.5, y, 0, 7.3, .4, 7.3, W); chhatri(b, k * 15.5, 17, 0, 1.7, W, C); for (const y of [5.5, 11.5]) { b.box(k * 15.5, y, -3.5, 1.8, 3, .3, W); b.box(k * 15.5, y, -3.62, 1.2, 2.3, .3, 0x4e221c); } }
    b.box(0, 14.8, 0, 26, .5, 5.8, W); crenels(b, -12, 12, 15, -2.3, C); for (const x of [-7, 0, 7]) chhatri(b, x, 15, .4, x ? 1.05 : 1.5, W, A);
  } },
  patrika: { over: true, build(b, g) { LANDMARKS.pol.build(b, g, [0xe86a9a, 0xf0a23c, 0xfff3d6, 0x2fa7b8]); for (let i = 0; i < 12; i++) for (const k of [-1, 1]) b.box(k * 11.6, 1 + i * .55, -2.62, .5, .45, .2, [0x2fa7b8, 0xffc21a, 0x7a3fa8, 0x3da65a][i % 4]); } },
  golconda: { gap: 160, off: 62, build(b, g) { LANDMARKS.amber.build(b, g, [0xb79a78, 0x957a5c]); } },
  amber: { gap: 170, off: 62, build(b, g, colors) {
    const [C, D] = colors || [0xe9c07c, 0xd2a35c], H = 0x9a8350; b.add(GEO.blob, 0, -4, 26, 130, 46, 70, H); b.add(GEO.blob, 38, -4, 40, 80, 64, 60, 0x8a7446); b.add(GEO.blob, -44, -4, 34, 70, 40, 50, 0xa58d58);
    for (const [x, y, z, w, h] of [[0, 13, 4, 62, 14], [-20, 21, 12, 30, 12], [16, 24, 14, 34, 14], [0, 5, -4, 74, 9]]) { b.box(x, y, z, w, h, 10, C); b.box(x, y + h / 2, z, w + 1, .5, 11, D); crenels(b, x - w / 2 + 1, x + w / 2 - 1, y + h / 2, z - 5, C, 1.3); for (let i = -w / 2 + 3; i < w / 2; i += 4) b.box(x + i, y + 1, z - 5.05, 1.4, 2.8, .2, 0x6b4a2a); }
    for (const x of [-31, 31, -37, 37]) { b.cyl(x, 9, x % 2 ? 0 : 2, 9, 24, 9, D); chhatri(b, x, 21, 1, 1.9, C, D); } for (const x of [-8, 6, 20]) chhatri(b, x, x > 0 ? 31 : 20, 12, 2.2, C, 0xf3e3c2);
  } },
  balloons: { gap: 120, off: 40, build(b) { const P = [[0, 24, 0, 11], [-22, 38, 26, 10], [20, 46, 30, 12], [34, 27, 50, 9]]; P.forEach(([x, y, z, r], i) => { const c = [[0xe2231a, 0xffc21a], [0x7a3fa8, 0xff8fb1], [0x0c8a8a, 0xfff3d6], [0xf26b1d, 0x1f4fd1]][i]; b.ball(x, y, z, r, r * 1.1, r, c[0]); for (const h of [-.18, .12]) b.cyl(x, y + h * r, z, r * (h < 0 ? .97 : 1.01), r * .16, r * (h < 0 ? .97 : 1.01), c[1]); b.add(GEO.cone, x, y - r * .56, z, r * .72, r * .45, r * .72, c[1], Math.PI); for (const k of [-.5, .5]) b.rod([x + k, y - r * .7, z], [x + k, y - r * 1.02, z], .05, 0x333333); b.box(x, y - r * 1.08, z, 1.6, 1.2, 1.6, 0x8a5a2e); }); } },
  gateway: { gap: 90, off: 42, build(b) {
    const C = 0xdcb06c, D = 0xc2924f; b.box(0, -4.5, 5, 56, 10, 30, 0xb9ad9c); b.box(0, .8, 4, 44, .6, 22, 0xd8ccb8);
    archWall(b, 0, 0, 15, 23, 8.5, 11, 4.2, 9, C); for (const k of [-1, 1]) { archWall(b, k * 12, 1, 9, 16, 4.6, 7, 2.3, 7, C, 10); b.box(k * 12, 16.3, 1, 9.6, .6, 7.8, D); crenels(b, k * 12 - 4, k * 12 + 4, 16.5, -2.4, D, .8); }
    b.box(0, 17.5, -4.6, 14, .5, .4, D); b.box(0, 23, 0, 16, .8, 10, D); for (let i = -3; i <= 3; i++) b.box(i * 2, 20.4, -4.6, .9, 2.8, .3, 0x7a5a30);
    for (const x of [-8, 8]) for (const z of [-4.5, 4.5]) { b.cyl(x, 13, z, 2.8, 27, 2.8, D); for (const y of [8, 17, 25]) b.cyl(x, y, z, 3.3, .5, 3.3, C); b.add(GEO.dome, x, 26.5, z, 3.2, 3.8, 3.2, C); b.cyl(x, 29, z, .2, 2, .2, 0xe8b83a); } b.add(GEO.dome, 0, 23.4, 0, 9, 6, 9, C);
  } },
  cst: { gap: 120, off: 34, build(b, g) {
    const C = 0xd9b07a, D = 0xa8703f, R = 0x7d8a8f; b.box(0, 8, 6, 70, 18, 14, C); for (const y of [5.6, 11.2, 17]) b.box(0, y, 6, 71, .5, 15, D);
    for (let f = 0; f < 3; f++) for (let i = -10; i <= 10; i++) { if (Math.abs(i) < 2) continue; b.box(i * 3.2, 3 + f * 5.6, -1.05, 1.8, 3, .2, 0x3a2a24); b.add(GEO.cyl, i * 3.2, 4.5 + f * 5.6, -1.05, 1.8, .2, 1.8, 0x3a2a24, Math.PI / 2); b.box(i * 3.2 + 1.6, 3 + f * 5.6, -1.1, .3, 5, .3, 0xf0d9ae); }
    b.box(0, 13, 3, 13, 28, 13, C); archWall(b, 0, -4, 12, 12, 5, 6, 2.5, 1.5, D, 10); b.cyl(0, 18.5, -3.7, 4.4, .4, 4.4, 0xf7f0e0, Math.PI / 2); b.box(0, 19.2, -4, .3, 1.7, .2, 0x222222).box(.6, 18.5, -4, 1.3, .3, .2, 0x222222);
    b.cyl(0, 29, 3, 11, 4, 11, D); b.add(GEO.dome, 0, 31, 3, 11, 17, 11, R); b.add(GEO.cone, 0, 42, 3, 1.4, 6, 1.4, D);
    for (const x of [-34, -21, 21, 34, -7, 7]) { const t = Math.abs(x) < 10; b.cyl(x, t ? 15 : 11, t ? -3 : 0, 3.6, t ? 32 : 25, 3.6, D); b.add(GEO.cone, x, t ? 34 : 26.5, t ? -3 : 0, 4.4, 6.5, 4.4, R); }
  } },
  filmy: { gap: 90, off: 24, build(b, g, _, sign) { [[-15, 34, 0xe2231a], [0, 35, 0x1f4fd1], [15, 36, 0xffc21a]].forEach(([x, uv, c], i) => { for (const k of [-5, 5]) b.box(x + k, 5, 1, .5, 12, .5, 0x444444); b.box(x, 11, .4, 14, 8, .5, c); sign.add(GEO.quad, x, 11, .1, 13.2, 7.2, 1, 0xffffff, 0, Math.PI, 0, signUV(uv + 4)); for (const k of [-4, 0, 4]) g.ball(x + k, 15.4, -.4, .5, .5, .5, 0xffe27a); }); } },
  victoria: { gap: 150, off: 50, build(b, g) {
    const W = 0xffffff, S = 0xd9d4ea; b.box(0, .6, 4, 76, 1.4, 40, S); b.box(0, 6, 8, 60, 11, 22, W); b.box(0, 11.8, 8, 62, .8, 24, S); for (let i = -11; i <= 11; i++) if (Math.abs(i) > 2) { b.cyl(i * 2.6, 5.5, -4, .8, 9.5, .8, S); g.box(i * 2.6 + 1.3, 5, -3.05, 1, 4, .1, 0xffd68a); }
    b.box(0, 8, 2, 16, 16, 16, W); archWall(b, 0, -6.5, 15, 17, 7, 8, 3.5, 2, W, 12); g.box(0, 5.5, -5.4, 6.8, 11, .1, 0xffd68a);
    b.cyl(0, 20, 6, 15, 8, 15, S); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.cyl(Math.cos(a) * 7.8, 20, 6 + Math.sin(a) * 7.8, .8, 7, .8, W); } b.add(GEO.dome, 0, 24, 6, 16, 19, 16, W); b.cyl(0, 34.5, 6, 2, 3, 2, S); b.add(GEO.cone, 0, 37, 6, .7, 4, .7, 0x3a3a44);
    for (const x of [-27, 27]) for (const z of [0, 17]) chhatri(b, x, 12, z, 2.3, W, W); g.box(0, .16, -19, 34, .1, 9, 0x46508f); for (const x of [-20, -10, 10, 20]) g.ball(x, 1.6, -12, .7, .7, .7, 0xffe2a0);
  } },
  bigben: { gap: 70, off: 22, build(b, g) { const C = 0xd9b87a, D = 0xa07c44; b.box(0, 13, 0, 7, 28, 7, C); for (const x of [-3.3, 3.3]) for (const z of [-3.3, 3.3]) b.box(x, 14, z, .9, 30, .9, D); for (let y = 4; y < 25; y += 4) b.box(0, y, 0, 7.4, .3, 7.4, D); b.box(0, 30, 0, 8.6, 7.5, 8.6, C); for (const [x, z, r] of [[0, -4.4, 0], [4.4, 0, 1], [-4.4, 0, 1]]) { g.cyl(x, 30, z, 6, .2, 6, 0xfff2c0, r ? 0 : Math.PI / 2, 0, r ? Math.PI / 2 : 0); b.box(x * 1.04, 31, z * 1.04, r ? .1 : .35, 2.4, r ? .35 : .1, 0x111111); b.box(x * 1.04 + (r ? 0 : .8), 30, z * 1.04 + (r ? .8 : 0), r ? .1 : 1.8, .35, r ? 1.8 : .1, 0x111111); } b.add(GEO.cone, 0, 39, 0, 10, 10, 10, 0x4a5a66); b.box(0, 35, 0, 7, 2.5, 7, D); g.ball(0, 44.4, 0, .8, .8, .8, 0xffe27a); } },
  indiagate: { gap: 160, off: 46, build(b) {
    const C = 0xe6c48e, D = 0xcfa668; b.box(0, .5, 0, 44, 1.2, 26, 0xc98a6a); archWall(b, 0, 0, 24, 31, 9.5, 16, 4.7, 12, C, 18); for (const y of [7, 21.5, 26]) { b.box(-8.4, y, 0, 7.8, .7, 12.8, D); b.box(8.4, y, 0, 7.8, .7, 12.8, D); } b.box(0, 26, 0, 25, .8, 13, D); b.box(0, 31.4, 0, 26, .9, 13.6, D); b.box(0, 33, 0, 19, 2.6, 10, C); b.box(0, 34.8, 0, 13, 1.4, 7.5, C); b.add(GEO.dome, 0, 35.4, 0, 6, 2, 6, D);
    for (const x of [-8.4, 8.4]) { b.box(x, 13, -6.1, 3.2, 8, .2, D); b.cyl(x, 24, -6.2, 2, .3, 2, D, Math.PI / 2); } flag(b, 27, 0, 4);
  } },
  redfort: { gap: 150, off: 36, build(b) {
    const C = 0xb9503a, D = 0xa0402d, W = 0xf6efe2; b.box(0, 6, 4, 110, 14, 6, C); b.box(0, 12, 4, 111, .5, 6.6, D); crenels(b, -54, 54, 13, 1.2, C, 1.2); for (let x = -50; x <= 50; x += 5) if (Math.abs(x) > 14) b.box(x, 7, .9, 2.6, 5, .3, D);
    b.box(0, 9, 2, 24, 20, 10, C); archWall(b, 0, -3.6, 14, 17, 7, 7, 3.5, 2, D, 12); b.box(0, 5, -2.9, 6.8, 11, .3, 0x4a2018); for (const x of [-12, 12]) { b.cyl(x, 11, -2, 7, 24, 7, C); for (const y of [7, 15, 22]) b.cyl(x, y, -2, 7.4, .5, 7.4, W); chhatri(b, x, 23, -2, 2, W, C); } for (let i = -3; i <= 3; i++) chhatri(b, i * 2.6, 19, -1, .75, W, W); for (const x of [-54, -34, 34, 54]) { b.cyl(x, 8, 3, 8, 18, 8, C); chhatri(b, x, 17, 3, 1.8, W, C); } flag(b, 0, 23, 3);
  } },
  qutub: { gap: 130, off: 36, build(b) { let y = 0, r = 7.5; [[17, 0xb8573c], [13, 0xc4653f], [11, 0xb8573c], [9, 0xe6cfae], [8, 0xc98a62]].forEach(([h, c]) => { for (let k = 0; k < 4; k++) { const q = r * (1 - k * .045); b.cyl(0, y + h * (k + .5) / 4, 0, q * 2 * .5 + 1.2, h / 4 + .05, q * 2 * .5 + 1.2, c); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = q * .5 + .6; b.cyl(Math.cos(a) * d, y + h * (k + .5) / 4, Math.sin(a) * d, .9, h / 4 + .05, .9, c); } } y += h; r *= .8; b.cyl(0, y, 0, r + 4, .9, r + 4, 0xe6cfae); }); b.add(GEO.dome, 0, y, 0, 3.4, 3, 3.4, 0xe6cfae); b.box(0, .3, 0, 26, .8, 26, 0xc9a77c); for (const x of [-20, 20]) archWall(b, x, 6, 12, 10, 5, 4, 3, 2.5, 0xb8573c, 10); } },
  lotus: { gap: 150, off: 46, k: 1.15, build(b, g, _, sign, M) { const W = 0xffffff, S = 0xd6d3ea; b.cyl(0, .5, 0, 56, 1.4, 56, 0xc9574a); b.cyl(0, 1.2, 0, 46, .6, 46, 0x5fb3d4); for (const [n, d, y, h, w, t, o] of [[9, 5.5, 14, 27, 10, .16, 0], [9, 9.5, 10, 20, 9.5, -.12, .35], [9, 15, 5, 12, 9, -.55, 0]]) for (let i = 0; i < n; i++) { b.at(rotY(M, (i + o) / n * TAU)); b.ball(0, y, -d, w, h, 2.6, i % 2 ? W : S, t); } b.at(M); b.add(GEO.dome, 0, 12, 0, 12, 24, 12, S); } },
  namma: { over: true, build(b, g) { LANDMARKS.metro.build(b, g, [0x7a2f9a, 0x3da65a]); } },
  metro: { over: true, build(b, g, colors) { const [S1, S2] = colors || [0xffc21a, 0xe2231a]; b.box(0, 10.6, 0, 130, 1.5, 9, 0xc9c6bd); for (const z of [-4.4, 4.4]) b.box(0, 11.8, z, 130, 1.1, .3, 0xdedbd2); for (const x of [-52, -32, -13.5, 13.5, 32, 52]) { b.cyl(x, 4.5, 0, 2.4, 12, 2.4, 0xb5b2a8); b.box(x, 9.6, 0, 3, 1, 8, 0xb5b2a8); } for (let i = -2; i <= 2; i++) { const x = i * 21 + 4; b.box(x, 13.7, -1.6, 20, 3.4, 3, 0xd7dbe0); b.box(x, 14.2, -3.12, 18, 1.3, .1, 0x1d2a33); b.box(x, 12.7, -3.12, 20, .5, .12, S1); b.box(x, 15.3, -3.12, 20, .25, .12, S2); for (const k of [-6, 0, 6]) b.box(x + k, 13.8, -3.16, 1.6, 2.4, .1, 0xeef1f4); } } }
};

Object.assign(LANDMARKS, {
  vidhana: { gap: 150, off: 50, build(b) {
    const C = 0xe9dfca, D = 0xcdbf9f; b.box(0, .6, 6, 96, 1.4, 34, D); b.box(0, 8, 10, 88, 15, 20, C); for (const y of [5.6, 10.6, 15.6]) b.box(0, y, 10, 89, .6, 21, D); for (let i = -14; i <= 14; i++) if (Math.abs(i) > 4) for (let f = 0; f < 3; f++) { b.box(i * 3, 3.2 + f * 5, -.05, 1.5, 2.8, .2, 0x4a5560); b.cyl(i * 3 + 1.5, 3.2 + f * 5, -.3, .5, 4.6, .5, C); }
    b.box(0, 9, 4, 28, 19, 18, C); for (let i = 0; i < 9; i++) b.box(0, .4 + i * .32, -12 + i * .8, 26, .7, 1, i % 2 ? D : C); for (let i = 0; i < 10; i++) b.cyl(-11.7 + i * 2.6, 10, -5.4, 1.1, 13, 1.1, C); b.box(0, 17, -4.6, 29, 1.6, 4, D); b.box(0, 10, -3, 24, 12, .2, 0x3f4a52);
    b.box(0, 21, 4, 16, 6, 14, C); b.cyl(0, 25.5, 4, 14, 4, 14, D); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.cyl(Math.cos(a) * 7, 25.5, 4 + Math.sin(a) * 7, .8, 4, .8, C); } b.add(GEO.dome, 0, 27.4, 4, 15, 15, 15, D); b.cyl(0, 36, 4, .7, 4, .7, 0xe8b83a);
    for (const x of [-41, -14, 14, 41]) { b.box(x, 17, 8, 8, 3.5, 8, C); b.add(GEO.dome, x, 18.6, 8, 7.5, 8, 7.5, D); b.cyl(x, 23.4, 8, .35, 2, .35, 0xe8b83a); } flag(b, 0, 34, 4);
  } },
  techpark: { gap: 110, off: 32, build(b, g, _, sign) { for (const [x, z, w, h, c] of [[-20, 8, 18, 44, 0x3f86b8], [2, 12, 20, 60, 0x2f6f9c], [23, 6, 16, 36, 0x58a4b8]]) { b.box(x, h / 2, z, w, h, 16, c); for (let y = 3; y < h; y += 3.4) b.box(x, y, z, w + .3, .55, 16.3, 0xe6eef2); for (let i = -w / 2 + 2; i < w / 2; i += 3) b.box(x + i, h / 2, z - 8.1, .2, h, .2, 0x9fc2d4); b.box(x, h + 1, z, w * .5, 2, 7, 0xd0d6da); } b.box(0, 2.5, -4, 44, 5, 6, 0xf4f4f0); sign.add(GEO.quad, 2, 53, 3.7, 15, 7, 1, 0xffffff, 0, Math.PI, 0, signUV(18)).add(GEO.quad, -20, 38, -.3, 14, 6.5, 1, 0xffffff, 0, Math.PI, 0, signUV(2)); } },
  glasshouse: { gap: 120, off: 38, k: 1.15, build(b) { const G = 0x55b3a4, W = 0xffffff; const vault = (x, z, w, h, l, turn) => { b.add(GEO.cyl, x, h * .45, z, w, l, h * 1.1, G, Math.PI / 2, turn ? Math.PI / 2 : 0); for (let i = 0; i <= 6; i++) { const o = (i / 6 - .5) * l; b.add(GEO.cyl, x + (turn ? o : 0), h * .45, z + (turn ? 0 : o), w * 1.02, .3, h * 1.13, W, Math.PI / 2, turn ? Math.PI / 2 : 0); } }; vault(0, 8, 13, 13, 62, true); vault(0, 4, 18, 20, 30, false); b.box(0, 3, -11.2, 7, 6, .4, W); b.box(0, 2.6, -11.5, 4.6, 5, .3, 0x4f7f78); for (let i = -4; i <= 4; i++) b.box(i * 1.9, 7.5, -11.2, .2, 7 - Math.abs(i) * .7, .3, W); b.add(GEO.dome, 0, 19, 4, 7, 7, 7, G); b.cyl(0, 23.4, 4, .3, 3, .3, W); for (let i = -7; i <= 7; i++) for (let j = 0; j < 2; j++) b.add(GEO.blob, i * 4, .6, -16 - j * 3, 2.4, 1.6, 2.2, [0xe8318a, 0xffc21a, 0xe2231a, 0xffffff][(i + j + 8) % 4]); } },
  charminar: { gap: 160, off: 34, build(b, g, _, sign, M) {
    const C = 0xf0dcae, D = 0xd9bd84; for (let k = 0; k < 4; k++) { const m = rotY(M, k * Math.PI / 2); b.at(m); g.at(m); archWall(b, 0, -9.6, 20, 21, 10.5, 9, 5.2, 1.6, C, 16); for (let i = 0; i <= 18; i++) { const t = i / 18 * Math.PI; b.box(Math.cos(t) * 5.5, 9 + Math.sin(t) * 5.5, -10.5, .7, .7, .2, D, 0, 0, t); } b.box(0, 21, -9.8, 23, 1, 3, D); for (let i = -4; i <= 4; i++) { b.box(i * 2.1, 23.6, -9.4, 1.5, 3.6, .6, C); g.box(i * 2.1, 23.4, -9.75, .8, 2.6, .1, 0xffc768); } b.box(0, 25.8, -9.6, 21, .8, 2.4, D); crenels(b, -8.5, 8.5, 26, -9.8, C); b.cyl(0, 17.6, -10.5, 2.6, .3, 2.6, 0xfff7e0, Math.PI / 2); b.box(0, 18, -10.7, .18, 1, .1, 0x222222); b.box(.35, 17.6, -10.7, .8, .16, .1, 0x222222); }
    b.at(M); g.at(M); b.box(0, 23, 0, 18, 5, 18, C); for (const x of [-10.4, 10.4]) for (const z of [-10.4, 10.4]) { b.cyl(x, 23, z, 3.9, 48, 3.9, C); for (const y of [9, 21, 30, 38]) { b.cyl(x, y, z, 5.6, .9, 5.6, D); b.cyl(x, y + 1, z, 5, 1.1, 5, C); for (let i = 0; i < 6; i++) g.ball(x + Math.cos(i * 1.047) * 2.8, y + .1, z + Math.sin(i * 1.047) * 2.8, .35, .35, .35, 0xffd27a); } b.add(GEO.dome, x, 47, z, 4.4, 7, 4.4, D); b.cyl(x, 51.4, z, .3, 3, .3, 0xe8b83a); }
  } },
  cyber: { gap: 110, off: 34, build(b, g) { b.cyl(0, 21, 8, 30, 42, 30, 0x35608f); for (let y = 2; y < 42; y += 4) { b.cyl(0, y, 8, 30.6, .8, 30.6, 0xe6e2ee); g.add(GEO.cyl, 0, y + 2, 8, 30.2, .5, 30.2, y % 8 ? 0x8fd8ff : 0xffc768); } b.box(0, 21, 8, 9, 46, 33, 0xd8d3e4); b.cyl(0, 44, 8, 14, 3, 14, 0xd8d3e4); for (const x of [-24, 25]) { b.box(x, 15, 14, 14, 30, 14, 0x4f4a7a); for (let y = 3; y < 29; y += 3) g.box(x, y, 6.9, 12, .7, .1, 0x9fd8ff); } g.ball(0, 48, 8, 1.2, 1.2, 1.2, 0xff3a3a); } },
  central: { gap: 120, off: 32, build(b) {
    const C = 0xb23f2c, W = 0xfff4e4, R = 0x7a2c20; b.box(0, 6.5, 6, 78, 15, 13, C); for (const y of [.8, 6.6, 13.6]) b.box(0, y, 6, 79, .7, 13.8, W); for (let f = 0; f < 2; f++) for (let i = -11; i <= 11; i++) { if (Math.abs(i) < 2) continue; b.box(i * 3.2, 3.2 + f * 6.4, -.6, 1.9, 3.4, .2, W); b.box(i * 3.2, 3.1 + f * 6.4, -.7, 1.3, 2.8, .2, 0x3a2a24); b.add(GEO.cyl, i * 3.2, 4.8 + f * 6.4, -.62, 1.9, .2, 1.9, W, Math.PI / 2); }
    b.box(0, 17, 2, 10, 36, 10, C); for (const y of [15, 22, 34.6]) b.box(0, y, 2, 11, .9, 11, W); for (const x of [-4.8, 4.8]) b.box(x, 17, -2.8, .9, 36, .9, W); b.cyl(0, 28.5, -3.1, 6.6, .3, 6.6, W, Math.PI / 2); b.box(0, 29.6, -3.4, .4, 2.6, .2, 0x222222); b.box(.9, 28.5, -3.4, 2, .4, .2, 0x222222); archWall(b, 0, -3.6, 10, 12, 5, 6, 2.4, 1.4, W, 10); b.box(0, 4, -3, 5, 8, .3, 0x3a2a24); b.add(GEO.cone, 0, 39.5, 2, 9, 9, 9, R); b.cyl(0, 45, 2, .25, 4, .25, 0xe8b83a);
    for (const x of [-38, -20, 20, 38]) { b.box(x, 9, 2, 6.4, 20, 8, C); b.box(x, 19, 2, 7, .7, 8.6, W); b.add(GEO.cone, x, 22.4, 2, 7, 6.4, 7, R); }
  } },
  lighthouse: { gap: 60, off: 27, build(b, g) { b.box(0, -3, 0, 16, 9, 16, 0xe8e0d0); for (let i = 0; i < 9; i++) b.cyl(0, 3.5 + i * 5, 0, 6.6 - i * .28, 5.05, 6.6 - i * .28, i % 2 ? 0xffffff : 0xd8281e); b.cyl(0, 46.5, 0, 8.4, .8, 8.4, 0xffffff); for (let i = 0; i < 10; i++) b.cyl(Math.cos(i * .628) * 3.9, 47.6, Math.sin(i * .628) * 3.9, .15, 1.6, .15, 0x333333); g.cyl(0, 48.8, 0, 3.6, 3.6, 3.6, 0xfff2b0); b.add(GEO.cone, 0, 52, 0, 5, 3, 5, 0xd8281e); for (const y of [12, 24, 36]) b.box(0, y, -3, 1, 2, .6, 0x2a3a44); } },
  gopuram: { gap: 120, off: 31, build(b) { // a tiered South Indian temple tower
    const P = [0x39a7b8, 0xf0a23c, 0xe86a7a, 0x6fb35a, 0xf3d34a, 0x5a7fd0]; b.box(0, 3.5, 5, 26, 9, 15, 0xc9b08a); b.box(0, 3.2, -2.6, 6, 8, .4, 0x4a2f1f); b.box(0, 7.6, -2.7, 7.4, .8, .7, 0xe8b83a); for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) b.box(i * 2.3, 3.5, -2.7, .7, 8.4, .6, 0xe0cba6);
    for (let t = 0; t < 8; t++) { const w = 24 - t * 1.9, d = 13 - t * .95, y = 8 + t * 4; b.box(0, y + 1.6, 5, w, 3.3, d, P[t % 6]); b.box(0, y + 3.5, 5, w + 1, .6, d + 1, 0xf7ecd4); const n = 11 - t; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; b.box(x, y + 1.6, 5 - d / 2 - .2, w / n * .55, 2.5, .5, P[(i + t + 2) % 6]); b.add(GEO.dome, x, y + 2.9, 5 - d / 2 - .2, w / n * .7, 1.3, 1, P[(i + t + 4) % 6]); } b.box(0, y + 1.5, 5 - d / 2 - .5, 1.6, 2.6, .3, 0x4a2f1f); }
    b.add(GEO.cyl, 0, 41, 5, 5, 10.5, 6.5, 0xf0a23c, 0, 0, Math.PI / 2); for (let i = -3; i <= 3; i++) { b.cyl(i * 1.4, 44.6, 5, .35, 1.4, .35, 0xffd21f); b.add(GEO.cone, i * 1.4, 46, 5, .7, 1.6, .7, 0xffd21f); } for (const x of [-5.2, 5.2]) b.cyl(x, 41, 5, 6, .4, 7, P[0], 0, 0, Math.PI / 2); b.box(-24, 3, 7, 22, 8, 3, 0xe9e0cc); b.box(24, 3, 7, 22, 8, 3, 0xe9e0cc); for (let x = -34; x <= 34; x += 2) if (Math.abs(x) > 13) b.box(x, 3, 5.4, .9, 8, .1, 0xc8372b);
  } }
});

/* Bridges are drawn a chunk at a time, in track coordinates. */
const BRIDGES = {
  sealink(b, glow, tr, [from, to], s0) {
    const P = (s, x, y) => { const q = tr.at(s, x); return [q.x, q.y + y, q.z]; }; b.at(null);
    for (const p of [from + 100, to - 100]) {
      if (p >= s0 && p < s0 + CHUNK) { for (const k of [-1, 1]) { b.rod(P(p, k * 13.4, -7), P(p, k * 1.2, 36), 1.25, 0xe9e4da, GEO.cyl); } b.rod(P(p, 0, 34), P(p, 0, 58), 1.5, 0xe9e4da, GEO.cyl); b.rod(P(p, -9.5, 9.5), P(p, 9.5, 9.5), .7, 0xe9e4da, GEO.box); }
      for (let i = 1; i <= 12; i++) for (const e of [-1, 1]) { const s = p + e * i * 7.8; if (s >= s0 && s < s0 + CHUNK) for (const x of [-11.9, 11.9]) (tr.route.night ? glow.at(null) : b).rod(P(s, x, .6), P(p, Math.sign(x) * .8, 36 + i * 1.7), .09, tr.route.night ? [0xff7ac8, 0x9f8cff, 0x6fd6ff, 0xffd27a][i >> 2] || 0xffd27a : 0xfff6e6, GEO.box); }
    }
  },
  napier(b, glow, tr, [from], s0) { // a row of white bowstring arches
    const P = (s, x, y) => { const q = tr.at(s, x); return [q.x, q.y + y, q.z]; }, L = 100 / 3, h = s => 7.5 * Math.sin(((s - from) % L) / L * Math.PI); b.at(null);
    for (let a = 0; a < 3; a++) for (let i = 0; i < 12; i++) { const s = s0 + (a + i / 12) * L + .01, n = s0 + (a + (i + 1) / 12) * L - .01; for (const x of [-12.5, 12.5]) { b.rod(P(s, x, h(s)), P(n, x, h(n)), .5, 0xffffff, GEO.box); if (i) b.rod(P(s, x, 0), P(s, x, h(s)), .16, 0xf0ece0, GEO.box); else b.rod(P(s, x, -7), P(s, x, 1.4), 1.1, 0xe4ded0, GEO.box); } }
  },
  howrah(b, glow, tr, [from, to], s0) {
    const P = (s, x, y) => { const q = tr.at(s, x); return [q.x, q.y + y, q.z]; }, t1 = from + 100, t2 = to - 100, S = 0x9aa6c4;
    const top = s => s < t1 ? lerp(9, 32, ((s - from) / 100) ** 1.3) : s > t2 ? lerp(9, 32, ((to - s) / 100) ** 1.3) : 13 + 19 * Math.abs((s - (t1 + t2) / 2) / ((t2 - t1) / 2)) ** 1.6;
    b.at(null);
    for (let s = s0; s < s0 + CHUNK - .1; s += 12.5) { const n = s + 12.5; for (const x of [-12.6, 12.6]) { b.rod(P(s, x, top(s)), P(n, x, top(n)), .42, S, GEO.box); b.rod(P(s, x, 0), P(s, x, top(s)), .28, S, GEO.box); b.rod(P(s, x, (s / 12.5 | 0) % 2 ? 0 : top(s)), P(n, x, (s / 12.5 | 0) % 2 ? top(n) : 0), .24, S, GEO.box); b.rod(P(s, x, 5.5), P(n, x, 5.5), .2, S, GEO.box); for (const h of [0, 6.2]) glow.at(null).add(GEO.box, ...P(s + h, x, lerp(top(s), top(n), h / 12.5) + .6), .45, .45, .45, (s / 12.5 | 0) % 2 ? 0xc46bff : 0xffc95a); }
      if (top(s) > 11) { b.rod(P(s, -12.6, top(s)), P(s, 12.6, top(s)), .26, S, GEO.box); if (top(s) > 24) b.rod(P(s, -12.6, 12), P(s, 12.6, 12), .4, S, GEO.box); } }
    for (const p of [t1, t2]) if (p >= s0 && p < s0 + CHUNK) for (const x of [-12.8, 12.8]) b.rod(P(p, x, -9), P(p, x, 36), 1.1, 0xb4bfd8, GEO.box);
  }
};

function camel(b, r) {
  const c = 0xc99a5e, d = 0xa87c46; b.ball(0, 1.75, 0, .95, 1, 2, c); b.ball(0, 2.35, -.05, .7, .95, .9, c); for (const x of [-.28, .28]) for (const z of [-.65, .65]) { b.cyl(x, .8, z, .17, 1.7, .17, d); b.cyl(x, .06, z, .26, .12, .3, 0x6b4a2a); }
  b.rod([0, 1.7, .85], [0, 1.75, 1.35], .2, c, GEO.cyl); b.rod([0, 1.7, 1.3], [0, 2.75, 1.65], .16, c, GEO.cyl); b.ball(0, 2.85, 1.85, .36, .36, .75, c); b.ball(0, 2.75, 2.15, .28, .24, .3, 0xe0b98a); for (const x of [-.13, .13]) { b.box(x, 3.08, 1.62, .08, .2, .08, d); b.ball(x * 1.25, 2.93, 1.98, .08, .08, .08, 0x111111); }
  const k = r.pick([0xe2231a, 0xa3175e, 0x1f4fd1]); b.box(0, 2.1, 0, 1.08, .6, 1.05, k); b.box(0, 1.85, 0, 1.12, .12, 1.12, 0xffc21a); for (const z of [-.4, 0, .4]) for (const x of [-.56, .56]) b.ball(x, 1.7, z, .12, .2, .12, 0xffe27a); b.add(GEO.ring, 0, 2.1, 1.44, .5, .5, 1.5, 0xf26b1d, 1.2);
}
