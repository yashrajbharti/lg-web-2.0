/**
 * Celestial bodies, map themes, and layer metadata matching `lg-web-3d` verbatim.
 */
export const PLANETS = {
  earth: {
    id: 'earth',
    label: 'Earth',
    defaultTheme: 'blue-marble',
    resetLabel: 'Whole Earth',
    defaultCamera: { center: [8, 28], zoom: 2.35, pitch: 20, bearing: 0, projection: 'globe' },
    radiusKm: 6371,
  },
  moon: {
    id: 'moon',
    label: 'Moon',
    defaultTheme: 'moon-lro',
    resetLabel: 'Full Moon',
    defaultCamera: { center: [12, 6], zoom: 2.35, pitch: 18, bearing: 0, projection: 'globe' },
    radiusKm: 1737.4,
  },
  mars: {
    id: 'mars',
    label: 'Mars',
    defaultTheme: 'mars-viking',
    resetLabel: 'Whole Mars',
    defaultCamera: { center: [-65, 8], zoom: 2.35, pitch: 18, bearing: 0, projection: 'globe' },
    radiusKm: 3389.5,
  },
};

export const THEMES = [
  // Earth (16)
  { id: 'blue-marble', planet: 'earth', label: 'Blue Marble', sub: 'NASA Relief', swatch: 'linear-gradient(135deg, #0284c7 0%, #15803d 52%, #082f49 100%)' },
  { id: 'google-earth', planet: 'earth', label: 'Google Earth', sub: 'Satellite + Places', swatch: 'linear-gradient(135deg, #1d4ed8 0%, #0f766e 55%, #020617 100%)' },
  { id: 'ocean-bathymetry', planet: 'earth', label: 'Deep Ocean', sub: 'Bathymetry', swatch: 'linear-gradient(135deg, #22d3ee 0%, #0369a1 50%, #0c4a6e 100%)' },
  { id: 'emerald-earth', planet: 'earth', label: 'Emerald Earth', sub: 'Lush Relief', swatch: 'linear-gradient(135deg, #22c55e 0%, #0f766e 52%, #075985 100%)' },
  { id: 'natgeo-earth', planet: 'earth', label: 'NatGeo Physical', sub: 'Atlas Relief', swatch: 'linear-gradient(135deg, #4ade80 0%, #38bdf8 55%, #0284c7 100%)' },
  { id: 'pacific-teal', planet: 'earth', label: 'Emerald Abyss', sub: 'Dark Rainforest', swatch: 'linear-gradient(135deg, #10b981 0%, #0f4c5c 52%, #031521 100%)' },
  { id: 'fjord-glacier', planet: 'earth', label: 'Nordic Fjord', sub: 'Alpine Pine', swatch: 'linear-gradient(135deg, #6ee7b7 0%, #2d6a4f 48%, #155e75 100%)' },
  { id: 'earth-clean', planet: 'earth', label: 'Pure Satellite', sub: 'No Labels', swatch: 'linear-gradient(135deg, #0d9488 0%, #0369a1 60%, #020617 100%)' },
  { id: 'night-lights', planet: 'earth', label: 'Earth at Night', sub: 'City Lights', swatch: 'radial-gradient(circle at 35% 45%, #fde047 0%, #f59e0b 18%, #0f172a 58%, #02040a 100%)' },
  { id: 'terrain-topo', planet: 'earth', label: 'Topo Relief', sub: 'Elevation Map', swatch: 'linear-gradient(135deg, #d9f99d 0%, #86efac 50%, #38bdf8 100%)' },
  { id: 'blueprint', planet: 'earth', label: 'CAD Blueprint', sub: 'Cobalt Vector', swatch: 'linear-gradient(135deg, #38bdf8 0%, #1d4ed8 50%, #0b2a6b 100%)' },
  { id: 'daylight', planet: 'earth', label: 'Daylight Map', sub: 'Light Vector', swatch: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 55%, #60a5fa 100%)' },
  { id: 'obsidian', planet: 'earth', label: 'Obsidian OSINT', sub: 'Dark Tactical', swatch: 'linear-gradient(135deg, #00e5ff 0%, #0f172a 60%, #03050b 100%)' },
  { id: 'cartoon', planet: 'earth', label: 'Cartoon World', sub: 'Stylized Map', swatch: 'linear-gradient(135deg, #38bdf8 0%, #86efac 48%, #fde047 100%)' },
  { id: 'watercolor', planet: 'earth', label: 'Vintage Atlas', sub: 'Parchment', swatch: 'linear-gradient(135deg, #f5ebe0 0%, #d5bdaf 48%, #84a98c 100%)' },
  { id: 'cyberpunk', planet: 'earth', label: 'Neon Cybergrid', sub: 'Synthwave', swatch: 'linear-gradient(135deg, #ff2a85 0%, #6d28d9 48%, #090418 100%)' },
  // Moon (2)
  { id: 'moon-lro', planet: 'moon', label: 'Lunar Surface', sub: 'NASA LRO WAC', swatch: 'linear-gradient(135deg, #cbd5e1 0%, #64748b 52%, #1e293b 100%)' },
  { id: 'moon-lola', planet: 'moon', label: 'Lunar Elevation', sub: 'LOLA Shaded', swatch: 'linear-gradient(135deg, #f97316 0%, #22c55e 45%, #3b82f6 80%, #6d28d9 100%)' },
  // Mars (2)
  { id: 'mars-viking', planet: 'mars', label: 'Mars True Color', sub: 'Viking Mosaic', swatch: 'linear-gradient(135deg, #fb923c 0%, #b45309 52%, #451a03 100%)' },
  { id: 'mars-mola', planet: 'mars', label: 'Mars Elevation', sub: 'MOLA Shaded', swatch: 'linear-gradient(135deg, #ef4444 0%, #eab308 38%, #22c55e 68%, #2563eb 100%)' },
];

export const EARTH_FEEDS = [
  { key: 'satellites', label: 'Satellites', sub: 'CelesTrak SGP4', icon: 'satellite_alt', color: '#48f5a5' },
  { key: 'flights', label: 'Global Flights', sub: 'ADS-B Live', icon: 'flight', color: '#ffc43d' },
  { key: 'cables', label: 'Submarine Cables', sub: 'Fiber Backbone', icon: 'cable', color: '#38bdf8' },
  { key: 'earthquakes', label: 'Earthquakes', sub: 'USGS 24h', icon: 'earthquake', color: '#ff5460' },
  { key: 'terminator', label: 'Day / Night', sub: 'UTC Solar Line', icon: 'brightness_6', color: '#a8c7fa' },
  { key: 'buildings', label: '3D Buildings', sub: 'Extruded Cities', icon: 'apartment', color: '#c4b5fd' },
];

export const PLANETARY_LAYERS = {
  moon: [
    { key: 'planetaryMissions', label: 'Mission Sites', sub: 'Apollo & Chandrayaan-3', icon: 'flag', color: '#60a5fa' },
    { key: 'planetaryGeology', label: 'Craters & Basins', sub: 'Tycho, Copernicus', icon: 'landscape', color: '#cbd5e1' },
    { key: 'planetaryGrid', label: '30° Selenographic', sub: 'Lat/Lon Graticule', icon: 'grid_on', color: '#a8c7fa' },
  ],
  mars: [
    { key: 'planetaryMissions', label: 'Rovers & Landers', sub: 'Perseverance, Curiosity', icon: 'precision_manufacturing', color: '#f97316' },
    { key: 'planetaryGeology', label: 'Volcanoes & Canyons', sub: 'Olympus Mons, Valles', icon: 'volcano', color: '#fb923c' },
    { key: 'planetaryGrid', label: '30° Areographic', sub: 'Lat/Lon Graticule', icon: 'grid_on', color: '#a8c7fa' },
  ],
};

export function getThemesForPlanet(planetId) {
  return THEMES.filter((t) => t.planet === (planetId || 'earth'));
}
