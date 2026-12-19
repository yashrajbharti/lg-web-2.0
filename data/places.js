/**
 * Offline curated Earth, Moon & Mars destinations + search index for zero-latency
 * phone tapping, search autocomplete, and voice command resolution.
 */

export const QUICK_DESTINATIONS = {
  earth: [
    {
      id: 'vit-pune',
      name: 'VIT Pune LG Lab',
      sub: 'Bibwewadi · Pune',
      icon: 'hub',
      planet: 'earth',
      lat: 18.4637,
      lng: 73.8683,
      elevation: 3500,
      zoom: 15.6,
      tilt: 60,
      bearing: 22,
      aliases: ['vit', 'vit pune', 'pune', 'lg lab pune', 'vishwakarma'],
    },
    {
      id: 'lleida',
      name: 'LG LAB Lleida',
      sub: 'Headquarters · Spain',
      icon: 'science',
      planet: 'earth',
      lat: 41.6176,
      lng: 0.62,
      elevation: 14000,
      zoom: 13.6,
      tilt: 58,
      bearing: 15,
      aliases: ['lleida', 'spain', 'liquid galaxy hq', 'lg lab'],
    },
    {
      id: 'tokyo',
      name: 'Tokyo 3D',
      sub: 'Imperial Palace · Japan',
      icon: 'location_city',
      planet: 'earth',
      lat: 35.6852,
      lng: 139.7528,
      elevation: 4500,
      zoom: 14.8,
      tilt: 64,
      bearing: 32,
      aliases: ['tokyo', 'japan', 'shibuya'],
    },
    {
      id: 'nyc',
      name: 'Manhattan 3D',
      sub: 'New York · USA',
      icon: 'apartment',
      planet: 'earth',
      lat: 40.7128,
      lng: -74.006,
      elevation: 5200,
      zoom: 14.5,
      tilt: 64,
      bearing: 28,
      aliases: ['new york', 'nyc', 'manhattan'],
    },
    {
      id: 'paris',
      name: 'Paris Eiffel',
      sub: 'Champ de Mars · France',
      icon: 'tour',
      planet: 'earth',
      lat: 48.8584,
      lng: 2.2945,
      elevation: 3200,
      zoom: 15.2,
      tilt: 62,
      bearing: 18,
      aliases: ['paris', 'eiffel', 'eiffel tower', 'france'],
    },
    {
      id: 'taj-mahal',
      name: 'Taj Mahal',
      sub: 'Agra · India',
      icon: 'castle',
      planet: 'earth',
      lat: 27.1751,
      lng: 78.0421,
      elevation: 2800,
      zoom: 15.6,
      tilt: 60,
      bearing: 12,
      aliases: ['taj mahal', 'taj', 'agra'],
    },
    {
      id: 'la-palma',
      name: 'La Palma Volcano',
      sub: 'Canary Islands · Spain',
      icon: 'volcano',
      planet: 'earth',
      lat: 28.613,
      lng: -17.868,
      elevation: 18000,
      zoom: 12.2,
      tilt: 58,
      bearing: 24,
      aliases: ['la palma', 'tajogaite', 'volcano'],
    },
    {
      id: 'everest',
      name: 'Mount Everest',
      sub: 'Himalayas · 8,849 m',
      icon: 'terrain',
      planet: 'earth',
      lat: 27.9881,
      lng: 86.925,
      elevation: 16000,
      zoom: 12.6,
      tilt: 66,
      bearing: 10,
      aliases: ['everest', 'mount everest', 'himalayas'],
    },
  ],
  moon: [
    {
      id: 'apollo11',
      name: 'Apollo 11',
      sub: 'Tranquility Base',
      icon: 'flag',
      planet: 'moon',
      lat: 0.674,
      lng: 23.473,
      elevation: 350000,
      zoom: 6.4,
      tilt: 42,
      bearing: 12,
      aliases: ['apollo 11', 'tranquility base', 'mare tranquillitatis'],
    },
    {
      id: 'chandrayaan3',
      name: 'Chandrayaan-3',
      sub: 'Shiv Shakti Point',
      icon: 'rocket_launch',
      planet: 'moon',
      lat: -69.373,
      lng: 32.319,
      elevation: 420000,
      zoom: 5.8,
      tilt: 40,
      bearing: 0,
      aliases: ['chandrayaan', 'chandrayaan 3', 'shiv shakti', 'south pole'],
    },
    {
      id: 'tycho',
      name: 'Tycho Crater',
      sub: '85 km Ray Crater',
      icon: 'adjust',
      planet: 'moon',
      lat: -43.31,
      lng: -11.36,
      elevation: 380000,
      zoom: 6.0,
      tilt: 46,
      bearing: -15,
      aliases: ['tycho', 'tycho crater'],
    },
    {
      id: 'copernicus',
      name: 'Copernicus Crater',
      sub: '93 km Terraced',
      icon: 'landscape',
      planet: 'moon',
      lat: 9.62,
      lng: -20.08,
      elevation: 380000,
      zoom: 6.0,
      tilt: 44,
      bearing: 18,
      aliases: ['copernicus', 'copernicus crater'],
    },
  ],
  mars: [
    {
      id: 'olympus-mons',
      name: 'Olympus Mons',
      sub: '21.9 km Shield Volcano',
      icon: 'volcano',
      planet: 'mars',
      lat: 18.65,
      lng: -133.8,
      elevation: 900000,
      zoom: 5.2,
      tilt: 52,
      bearing: 18,
      aliases: ['olympus mons', 'olympus', 'mars volcano'],
    },
    {
      id: 'jezero',
      name: 'Jezero Crater',
      sub: 'Perseverance Rover',
      icon: 'precision_manufacturing',
      planet: 'mars',
      lat: 18.38,
      lng: 77.58,
      elevation: 420000,
      zoom: 6.4,
      tilt: 46,
      bearing: 10,
      aliases: ['jezero', 'perseverance', 'ingenuity'],
    },
    {
      id: 'valles',
      name: 'Valles Marineris',
      sub: '4,000 km Canyon',
      icon: 'terrain',
      planet: 'mars',
      lat: -13.9,
      lng: -59.2,
      elevation: 1400000,
      zoom: 4.5,
      tilt: 48,
      bearing: -12,
      aliases: ['valles marineris', 'mars canyon', 'valles'],
    },
    {
      id: 'gale',
      name: 'Gale Crater',
      sub: 'Curiosity · Mount Sharp',
      icon: 'explore',
      planet: 'mars',
      lat: -5.4,
      lng: 137.8,
      elevation: 420000,
      zoom: 6.2,
      tilt: 48,
      bearing: 20,
      aliases: ['gale', 'gale crater', 'curiosity', 'mount sharp'],
    },
  ],
};

export const EXTRA_PLACES = [
  { name: 'Mumbai', sub: 'Maharashtra · India', planet: 'earth', lat: 19.076, lng: 72.8777, elevation: 18000, zoom: 12.6, tilt: 56, aliases: ['bombay'] },
  { name: 'New Delhi', sub: 'India', planet: 'earth', lat: 28.6139, lng: 77.209, elevation: 18000, zoom: 12.6, tilt: 54, aliases: ['delhi', 'india gate'] },
  { name: 'Bengaluru', sub: 'Karnataka · India', planet: 'earth', lat: 12.9716, lng: 77.5946, elevation: 20000, zoom: 12.4, tilt: 54, aliases: ['bangalore'] },
  { name: 'London', sub: 'United Kingdom', planet: 'earth', lat: 51.5074, lng: -0.1278, elevation: 10000, zoom: 13.5, tilt: 60, aliases: ['uk', 'thames'] },
  { name: 'San Francisco', sub: 'California · USA', planet: 'earth', lat: 37.7749, lng: -122.4194, elevation: 10000, zoom: 13.6, tilt: 62, aliases: ['sf', 'golden gate'] },
  { name: 'Googleplex', sub: 'Mountain View · CA', planet: 'earth', lat: 37.422, lng: -122.0841, elevation: 6000, zoom: 15.0, tilt: 60, aliases: ['google', 'mountain view'] },
  { name: 'Barcelona', sub: 'Catalonia · Spain', planet: 'earth', lat: 41.3874, lng: 2.1686, elevation: 12000, zoom: 13.4, tilt: 58, aliases: ['sagrada familia'] },
  { name: 'Dubai Burj Khalifa', sub: 'UAE', planet: 'earth', lat: 25.1972, lng: 55.2744, elevation: 3800, zoom: 15.2, tilt: 64, aliases: ['dubai', 'burj khalifa'] },
  { name: 'Sydney Opera House', sub: 'Australia', planet: 'earth', lat: -33.8568, lng: 151.2153, elevation: 4200, zoom: 15.0, tilt: 62, aliases: ['sydney', 'opera house'] },
  { name: 'Pyramids of Giza', sub: 'Cairo · Egypt', planet: 'earth', lat: 29.9792, lng: 31.1342, elevation: 3800, zoom: 15.2, tilt: 60, aliases: ['giza', 'pyramids', 'cairo'] },
  { name: 'Rio de Janeiro', sub: 'Brazil', planet: 'earth', lat: -22.9519, lng: -43.2105, elevation: 7500, zoom: 14.0, tilt: 62, aliases: ['rio', 'christ the redeemer'] },
  { name: 'Grand Canyon', sub: 'Arizona · USA', planet: 'earth', lat: 36.1069, lng: -112.1129, elevation: 25000, zoom: 11.8, tilt: 64, aliases: ['grand canyon'] },
  { name: 'Machu Picchu', sub: 'Cusco · Peru', planet: 'earth', lat: -13.1631, lng: -72.545, elevation: 4500, zoom: 14.6, tilt: 64, aliases: ['machu picchu', 'peru'] },
  { name: 'Singapore', sub: 'Marina Bay', planet: 'earth', lat: 1.2834, lng: 103.8607, elevation: 5500, zoom: 14.5, tilt: 62, aliases: ['singapore', 'marina bay'] },
  { name: 'Apollo 15', sub: 'Hadley–Apennine · Moon', planet: 'moon', lat: 26.132, lng: 3.634, elevation: 380000, zoom: 6.2, tilt: 44, aliases: ['apollo 15', 'hadley'] },
  { name: 'Apollo 17', sub: 'Taurus–Littrow · Moon', planet: 'moon', lat: 20.191, lng: 30.772, elevation: 380000, zoom: 6.2, tilt: 44, aliases: ['apollo 17'] },
];

export const ALL_PLACES = [
  ...QUICK_DESTINATIONS.earth,
  ...QUICK_DESTINATIONS.moon,
  ...QUICK_DESTINATIONS.mars,
  ...EXTRA_PLACES,
];

/**
 * Parse decimal (`18.46, 73.87`) or cardinal (`27.988N 86.925E`) coordinates.
 */
export function parseCoordsQuery(raw) {
  const s = String(raw || '').trim();
  const card = s.match(/^(\d+(?:\.\d+)?)\s*°?\s*([NS])[\s,]+(\d+(?:\.\d+)?)\s*°?\s*([EW])$/i);
  if (card) {
    const lat = Number(card[1]) * (card[2].toUpperCase() === 'S' ? -1 : 1);
    const lng = Number(card[3]) * (card[4].toUpperCase() === 'W' ? -1 : 1);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  const dec = s.match(/^(-?\d+(?:\.\d+)?)[\s,]+(-?\d+(?:\.\d+)?)$/);
  if (dec) {
    const lat = Number(dec[1]);
    const lng = Number(dec[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  return null;
}

export function searchPlaces(query, activePlanet = 'earth') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return QUICK_DESTINATIONS[activePlanet] || QUICK_DESTINATIONS.earth;

  const coord = parseCoordsQuery(q);
  if (coord) {
    return [
      {
        id: 'coord-jump',
        name: `${coord.lat.toFixed(4)}°, ${coord.lng.toFixed(4)}°`,
        sub: `Direct coordinates on ${activePlanet.toUpperCase()}`,
        icon: 'my_location',
        planet: activePlanet,
        lat: coord.lat,
        lng: coord.lng,
        elevation: activePlanet === 'earth' ? 12000 : 350000,
        zoom: activePlanet === 'earth' ? 13 : 6,
        tilt: 55,
        bearing: 0,
      },
    ];
  }

  return ALL_PLACES.map((p) => {
    const name = p.name.toLowerCase();
    const sub = (p.sub || '').toLowerCase();
    const aliases = (p.aliases || []).map((a) => a.toLowerCase());
    let score = 0;
    if (name === q || aliases.includes(q)) score = 100;
    else if (name.startsWith(q) || aliases.some((a) => a.startsWith(q))) score = 80;
    else if (name.includes(q) || aliases.some((a) => a.includes(q))) score = 55;
    else if (sub.includes(q)) score = 35;
    if (score > 0 && p.planet === activePlanet) score += 8;
    return { p, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.p);
}
