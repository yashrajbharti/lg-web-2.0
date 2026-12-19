/**
 * Built-in planet-aware sample KML tours ready to push from phone -> 3-Chrome-tab rig.
 */
export const SAMPLE_KMLS = [
  {
    id: 'lg-hubs',
    planet: 'earth',
    icon: 'hub',
    shortTitle: 'LG Global Hubs',
    title: 'LG Global Hubs (VIT Pune)',
    sub: 'Lleida HQ · VIT Pune · Googleplex · NYC · Tokyo',
    fileName: 'liquid-galaxy-hubs.kml',
    kml: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>Liquid Galaxy Global Network</name>
  <LookAt><longitude>73.8683</longitude><latitude>18.4637</latitude><range>4500</range><tilt>60</tilt><heading>22</heading></LookAt>
  <Style id="hubLine"><LineStyle><color>fffac7a8</color><width>3</width></LineStyle></Style>
  <Style id="hubPin"><IconStyle><color>ff98f322</color></IconStyle></Style>
  <Placemark>
    <name>Liquid Galaxy LAB — VIT Pune, India</name>
    <description>Liquid Galaxy Lab hub at Vishwakarma Institute of Technology (VIT), Bibwewadi, Pune — opened by Yashraj Bharti.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>73.8683</longitude><latitude>18.4637</latitude><range>3500</range><tilt>60</tilt><heading>22</heading></LookAt>
    <Point><coordinates>73.8683,18.4637,600</coordinates></Point>
  </Placemark>
  <Placemark>
    <name>Liquid Galaxy LAB — Lleida, Spain</name>
    <description>Headquarters of the Liquid Galaxy Project at the Scientific Park of Lleida, Spain.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>0.6200</longitude><latitude>41.6176</latitude><range>18000</range><tilt>58</tilt><heading>15</heading></LookAt>
    <Point><coordinates>0.6200,41.6176,180</coordinates></Point>
  </Placemark>
  <Placemark>
    <name>Googleplex — Mountain View, CA</name>
    <description>Birthplace of the original Liquid Galaxy 20% project by Jason Holt in 2008.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>-122.0841</longitude><latitude>37.4220</latitude><range>12000</range><tilt>60</tilt><heading>30</heading></LookAt>
    <Point><coordinates>-122.0841,37.4220,25</coordinates></Point>
  </Placemark>
  <Placemark>
    <name>Tokyo Bay 3D Showcase</name>
    <description>High-density 3D building panoramic cockpit testbed.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>139.7528</longitude><latitude>35.6852</latitude><range>6500</range><tilt>64</tilt><heading>35</heading></LookAt>
    <Point><coordinates>139.7528,35.6852,20</coordinates></Point>
  </Placemark>
  <Placemark>
    <name>Global LG Corridor</name>
    <styleUrl>#hubLine</styleUrl>
    <LineString><coordinates>-122.0841,37.4220,0 -74.0060,40.7128,0 0.6200,41.6176,0 73.8683,18.4637,0 139.7528,35.6852,0</coordinates></LineString>
  </Placemark>
</Document>
</kml>`,
  },
  {
    id: 'la-palma',
    planet: 'earth',
    icon: 'volcano',
    shortTitle: 'La Palma Volcano',
    title: 'La Palma Volcano',
    sub: 'Tajogaite Vent · Lava Flow · Observatory',
    fileName: 'la-palma-volcano-tour.kml',
    kml: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>La Palma Tajogaite Eruption Zone</name>
  <LookAt><longitude>-17.868</longitude><latitude>28.613</latitude><range>22000</range><tilt>58</tilt><heading>24</heading></LookAt>
  <Style id="lavaPoly"><LineStyle><color>ff3b6cff</color><width>3</width></LineStyle><PolyStyle><color>66184cff</color></PolyStyle></Style>
  <Style id="pathStyle"><LineStyle><color>ff00d4ff</color><width>3.5</width></LineStyle></Style>
  <Style id="pinHot"><IconStyle><color>ff3b6cff</color></IconStyle></Style>
  <Placemark>
    <name>Tajogaite Main Vent</name>
    <description>Primary 2021 Cumbre Vieja volcanic cone on La Palma (Canary Islands). Elevation ~1,120m.</description>
    <styleUrl>#pinHot</styleUrl>
    <LookAt><longitude>-17.8665</longitude><latitude>28.6130</latitude><range>6500</range><tilt>62</tilt><heading>32</heading></LookAt>
    <Point><coordinates>-17.8665,28.6130,1120</coordinates></Point>
  </Placemark>
  <Placemark>
    <name>Lava Flow Footprint (Approx.)</name>
    <description>Western lava delta descending from Cumbre Vieja ridge to the Atlantic coast.</description>
    <styleUrl>#lavaPoly</styleUrl>
    <Polygon><outerBoundaryIs><LinearRing><coordinates>-17.866,28.615,0 -17.882,28.617,0 -17.905,28.615,0 -17.921,28.607,0 -17.919,28.596,0 -17.896,28.601,0 -17.875,28.606,0 -17.863,28.610,0 -17.866,28.615,0</coordinates></LinearRing></outerBoundaryIs></Polygon>
  </Placemark>
  <Placemark>
    <name>Cumbre Vieja Monitoring Track</name>
    <styleUrl>#pathStyle</styleUrl>
    <LineString><coordinates>-17.8851,28.7606,2400 -17.8780,28.7100,1900 -17.8710,28.6550,1600 -17.8665,28.6130,1200 -17.9180,28.6030,100</coordinates></LineString>
  </Placemark>
</Document>
</kml>`,
  },
  {
    id: 'apollo-moon',
    planet: 'moon',
    icon: 'flag',
    shortTitle: 'Lunar Missions',
    title: 'Lunar Apollo & Chandrayaan',
    sub: 'Apollo 11/15/17 · Shiv Shakti Point',
    fileName: 'lunar-apollo-missions.kml',
    kml: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>Lunar Exploration Landing Sites</name>
  <LookAt><longitude>23.473</longitude><latitude>0.674</latitude><range>650000</range><tilt>40</tilt><heading>10</heading></LookAt>
  <Style id="lunarPath"><LineStyle><color>fffac7a8</color><width>3</width></LineStyle></Style>
  <Style id="lunarPin"><IconStyle><color>fffa9e38</color></IconStyle></Style>
  <Placemark><name>Apollo 11 — Tranquility Base</name><description>First crewed lunar landing on July 20, 1969.</description><styleUrl>#lunarPin</styleUrl><Point><coordinates>23.473,0.674,0</coordinates></Point></Placemark>
  <Placemark><name>Apollo 15 — Hadley–Apennine</name><description>First Lunar Roving Vehicle expedition.</description><styleUrl>#lunarPin</styleUrl><Point><coordinates>3.634,26.132,0</coordinates></Point></Placemark>
  <Placemark><name>Chandrayaan-3 — Shiv Shakti Point</name><description>ISRO Vikram lander &amp; Pragyan rover near the lunar South Pole.</description><styleUrl>#lunarPin</styleUrl><Point><coordinates>32.319,-69.373,0</coordinates></Point></Placemark>
  <Placemark><name>Nearside Mission Corridor</name><styleUrl>#lunarPath</styleUrl><LineString><coordinates>3.634,26.132,0 23.473,0.674,0 32.319,-69.373,0</coordinates></LineString></Placemark>
</Document>
</kml>`,
  },
  {
    id: 'mars-rovers',
    planet: 'mars',
    icon: 'precision_manufacturing',
    shortTitle: 'Mars Rovers',
    title: 'Mars Rovers & Olympus Mons',
    sub: 'Jezero · Gale Crater · Olympus Mons',
    fileName: 'mars-rovers-tour.kml',
    kml: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>Mars Rovers &amp; Landmarks</name>
  <LookAt><longitude>77.58</longitude><latitude>18.38</latitude><range>900000</range><tilt>44</tilt><heading>12</heading></LookAt>
  <Style id="marsPin"><IconStyle><color>ff3b6cff</color></IconStyle></Style>
  <Placemark><name>Perseverance — Jezero Crater</name><description>Ancient Martian river delta explored by NASA Perseverance &amp; Ingenuity.</description><styleUrl>#marsPin</styleUrl><Point><coordinates>77.58,18.38,0</coordinates></Point></Placemark>
  <Placemark><name>Curiosity — Gale Crater</name><description>Exploring Mount Sharp sedimentary layers since 2012.</description><styleUrl>#marsPin</styleUrl><Point><coordinates>137.8,-5.4,0</coordinates></Point></Placemark>
  <Placemark><name>Olympus Mons Summit</name><description>Tallest volcano in the solar system at 21.9 km high.</description><styleUrl>#marsPin</styleUrl><Point><coordinates>-133.8,18.65,21900</coordinates></Point></Placemark>
</Document>
</kml>`,
  },
];
