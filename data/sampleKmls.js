/**
 * Built-in planet-aware sample KMLs ready to push from LG Web 2.0 -> LG Earth rig.
 * Includes self-contained inline COLLADA 1.4.1 (`data:model/vnd.collada+xml`) models
 * so Timeline Tracks, `<gx:Tour>` Playlists, and Animated 3D Models render immediately
 * from a single standard `POST /api/lg-connection/send-kml` push!
 */

function boxGeom(id, sx, sy, sz, cx = 0, cy = 0, cz = 0) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  const x0 = +(cx - hx).toFixed(2);
  const x1 = +(cx + hx).toFixed(2);
  const y0 = +(cy - hy).toFixed(2);
  const y1 = +(cy + hy).toFixed(2);
  const z0 = +(cz - hz).toFixed(2);
  const z1 = +(cz + hz).toFixed(2);
  const v = `${x0} ${y0} ${z0} ${x1} ${y0} ${z0} ${x1} ${y1} ${z0} ${x0} ${y1} ${z0} ${x0} ${y0} ${z1} ${x1} ${y0} ${z1} ${x1} ${y1} ${z1} ${x0} ${y1} ${z1}`;
  const t = '4 5 6 4 6 7 0 2 1 0 3 2 0 1 5 0 5 4 2 3 7 2 7 6 1 2 6 1 6 5 3 0 4 3 4 7';
  return `<geometry id="${id}"><mesh><source id="${id}p"><float_array id="${id}pa" count="24">${v}</float_array><technique_common><accessor source="#${id}pa" count="8" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source><vertices id="${id}v"><input semantic="POSITION" source="#${id}p"/></vertices><triangles material="m" count="12"><input semantic="VERTEX" source="#${id}v" offset="0"/><p>${t}</p></triangles></mesh></geometry>`;
}

function pyramidGeom(id, r, h, zb = 0) {
  const zt = +(zb + h).toFixed(2);
  const v = `${-r} ${-r} ${zb} ${r} ${-r} ${zb} ${r} ${r} ${zb} ${-r} ${r} ${zb} 0 0 ${zt}`;
  const t = '0 2 1 0 3 2 0 1 4 1 2 4 2 3 4 3 0 4';
  return `<geometry id="${id}"><mesh><source id="${id}p"><float_array id="${id}pa" count="15">${v}</float_array><technique_common><accessor source="#${id}pa" count="5" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source><vertices id="${id}v"><input semantic="POSITION" source="#${id}p"/></vertices><triangles material="m" count="6"><input semantic="VERTEX" source="#${id}v" offset="0"/><p>${t}</p></triangles></mesh></geometry>`;
}

function spinAnim(id, node, sid, period = 4, dir = 1) {
  const half = +(period / 2).toFixed(3);
  return `<animation id="${id}"><source id="${id}i"><float_array id="${id}ia" count="3">0 ${half} ${period}</float_array><technique_common><accessor source="#${id}ia" count="3" stride="1"><param name="TIME" type="float"/></accessor></technique_common></source><source id="${id}o"><float_array id="${id}oa" count="3">0 ${180 * dir} ${360 * dir}</float_array><technique_common><accessor source="#${id}oa" count="3" stride="1"><param name="ANGLE" type="float"/></accessor></technique_common></source><sampler id="${id}s"><input semantic="INPUT" source="#${id}i"/><input semantic="OUTPUT" source="#${id}o"/></sampler><channel source="#${id}s" target="${node}/${sid}.ANGLE"/></animation>`;
}

function daeDataUri({ geoms, mats, nodes, anims = '' }) {
  const effs = mats
    .map(
      ([id, c, e = '0 0 0 1']) =>
        `<effect id="${id}e"><profile_COMMON><technique sid="c"><phong><diffuse><color>${c}</color></diffuse><emission><color>${e}</color></emission></phong></technique></profile_COMMON></effect>`
    )
    .join('');
  const mXml = mats
    .map(([id]) => `<material id="${id}"><instance_effect url="#${id}e"/></material>`)
    .join('');
  const xml = `<?xml version="1.0" encoding="utf-8"?><COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><unit name="meter" meter="1"/><up_axis>Z_UP</up_axis></asset><library_effects>${effs}</library_effects><library_materials>${mXml}</library_materials><library_geometries>${geoms.join('')}</library_geometries><library_visual_scenes><visual_scene id="S">${nodes}</visual_scene></library_visual_scenes>${anims ? `<library_animations>${anims}</library_animations>` : ''}<scene><instance_visual_scene url="#S"/></scene></COLLADA>`;
  return `data:model/vnd.collada+xml;charset=utf-8,${encodeURIComponent(xml)}`;
}

function inst(gid, mat) {
  return `<instance_geometry url="#${gid}"><bind_material><technique_common><instance_material symbol="m" target="#${mat}"/></technique_common></bind_material></instance_geometry>`;
}

const TOWER_DAE_URI = daeDataUri({
  geoms: [
    boxGeom('pl', 64, 64, 14, 0, 0, 7),
    boxGeom('co', 28, 28, 108, 0, 0, 68),
    boxGeom('dk', 48, 48, 12, 0, 0, 124),
    boxGeom('rb', 68, 7, 14, 0, 0, 0),
    boxGeom('rw1', 12, 22, 18, 30, 0, 0),
    boxGeom('rw2', 12, 22, 18, -30, 0, 0),
    pyramidGeom('sp', 9, 24, 152),
  ],
  mats: [
    ['mb', '0.20 0.25 0.34 1'],
    ['mg', '0.22 0.56 0.96 0.94', '0.05 0.14 0.28 1'],
    ['md', '0.88 0.92 0.98 1'],
    ['mr', '0.98 0.72 0.16 1', '0.26 0.16 0.02 1'],
    ['mc', '0.18 0.95 0.78 1', '0.16 0.62 0.52 1'],
  ],
  nodes: `<node id="TR">${inst('pl', 'mb')}${inst('co', 'mg')}${inst('dk', 'md')}${inst('sp', 'mc')}<node id="RA"><translate>0 0 146</translate><rotate sid="sz">0 0 1 0</rotate>${inst('rb', 'mr')}${inst('rw1', 'md')}${inst('rw2', 'md')}</node></node>`,
  anims: spinAnim('ar', 'RA', 'sz', 4.5, 1),
});

const DRONE_DAE_URI = daeDataUri({
  geoms: [
    boxGeom('bd', 16, 24, 7, 0, 0, 0),
    boxGeom('vs', 12, 6, 4.5, 0, 11, 0.5),
    boxGeom('aa', 46, 3.5, 2.5, 0, 0, 1),
    boxGeom('ab', 3.5, 46, 2.5, 0, 0, 1),
    boxGeom('b1', 20, 2.6, 0.8, 0, 0, 0),
    boxGeom('b2', 2.6, 20, 0.8, 0, 0, 0),
  ],
  mats: [
    ['mh', '0.16 0.20 0.28 1'],
    ['mv', '0.22 0.88 1.00 1', '0.18 0.52 0.72 1'],
    ['ma', '0.94 0.36 0.24 1', '0.18 0.05 0.03 1'],
    ['mr', '0.95 0.97 1.00 0.92', '0.16 0.22 0.30 1'],
  ],
  nodes: `<node id="DR">${inst('bd', 'mh')}${inst('vs', 'mv')}<node id="AR"><rotate>0 0 1 45</rotate>${inst('aa', 'ma')}${inst('ab', 'ma')}</node><node id="R1"><translate>16 16 4</translate><rotate sid="s">0 0 1 0</rotate>${inst('b1', 'mr')}${inst('b2', 'mr')}</node><node id="R2"><translate>-16 16 4</translate><rotate sid="s">0 0 1 0</rotate>${inst('b1', 'mr')}${inst('b2', 'mr')}</node><node id="R3"><translate>16 -16 4</translate><rotate sid="s">0 0 1 0</rotate>${inst('b1', 'mr')}${inst('b2', 'mr')}</node><node id="R4"><translate>-16 -16 4</translate><rotate sid="s">0 0 1 0</rotate>${inst('b1', 'mr')}${inst('b2', 'mr')}</node></node>`,
  anims:
    spinAnim('a1', 'R1', 's', 0.45, 1) +
    spinAnim('a2', 'R2', 's', 0.45, -1) +
    spinAnim('a3', 'R3', 's', 0.45, -1) +
    spinAnim('a4', 'R4', 's', 0.45, 1),
});

export const SAMPLE_KMLS = [
  {
    id: 'timeline-track',
    planet: 'earth',
    icon: 'timeline',
    shortTitle: 'Timeline Track',
    title: 'La Palma Timeline & 3D Track',
    sub: 'TimeSpan Phases · Live gx:Track · Animated 3D Drone',
    fileName: 'la-palma-timeline-track.kml',
    kml: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
<Document>
  <name>La Palma Timeline &amp; 3D Track</name>
  <LookAt><longitude>-17.882</longitude><latitude>28.645</latitude><range>16500</range><tilt>60</tilt><heading>22</heading></LookAt>
  <Style id="trackStyle"><LineStyle><color>ff00e5ff</color><width>4</width></LineStyle></Style>
  <Style id="phase1Poly"><LineStyle><color>ff3b6cff</color><width>2.5</width></LineStyle><PolyStyle><color>77184cff</color></PolyStyle></Style>
  <Style id="phase2Poly"><LineStyle><color>ff16a3ff</color><width>2.5</width></LineStyle><PolyStyle><color>770078ff</color></PolyStyle></Style>
  <Style id="phasePin"><IconStyle><color>ff38bdf8</color></IconStyle></Style>
  <Placemark>
    <name>Phase 1: Ridge Vent Opening</name>
    <description>Initial Cumbre Vieja fissure phase (14:15–16:00 UTC) scheduled via KML TimeSpan.</description>
    <TimeSpan><begin>2021-09-19T14:15:00Z</begin><end>2021-09-19T16:00:00Z</end></TimeSpan>
    <styleUrl>#phase1Poly</styleUrl>
    <Polygon><outerBoundaryIs><LinearRing><coordinates>-17.865,28.618,0 -17.879,28.619,0 -17.884,28.610,0 -17.867,28.609,0 -17.865,28.618,0</coordinates></LinearRing></outerBoundaryIs></Polygon>
  </Placemark>
  <Placemark>
    <name>Phase 2: Coastal Lava Advance</name>
    <description>Expanded western lava delta appearing at 15:05 UTC via KML TimeSpan.</description>
    <TimeSpan><begin>2021-09-19T15:05:00Z</begin><end>2021-09-19T16:00:00Z</end></TimeSpan>
    <styleUrl>#phase2Poly</styleUrl>
    <Polygon><outerBoundaryIs><LinearRing><coordinates>-17.878,28.618,0 -17.904,28.616,0 -17.921,28.606,0 -17.916,28.596,0 -17.882,28.606,0 -17.878,28.618,0</coordinates></LinearRing></outerBoundaryIs></Polygon>
  </Placemark>
  <Placemark>
    <name>Thermal Sensor Reading (14:40 UTC)</name>
    <description>Point-in-time KML TimeStamp beacon triggered during the mid-ridge pass.</description>
    <TimeStamp><when>2021-09-19T14:40:00Z</when></TimeStamp>
    <styleUrl>#phasePin</styleUrl>
    <Point><coordinates>-17.8725,28.6620,1680</coordinates></Point>
  </Placemark>
  <Placemark>
    <name>Recon Drone Live gx:Track</name>
    <description>Animated 3D COLLADA quad-rotor drone flying along a timestamped gx:Track.</description>
    <styleUrl>#trackStyle</styleUrl>
    <gx:Track>
      <altitudeMode>relativeToGround</altitudeMode>
      <when>2021-09-19T14:00:00Z</when>
      <when>2021-09-19T14:20:00Z</when>
      <when>2021-09-19T14:40:00Z</when>
      <when>2021-09-19T15:00:00Z</when>
      <when>2021-09-19T15:20:00Z</when>
      <when>2021-09-19T15:40:00Z</when>
      <when>2021-09-19T16:00:00Z</when>
      <gx:coord>-17.8851 28.7400 750</gx:coord>
      <gx:coord>-17.8790 28.7020 680</gx:coord>
      <gx:coord>-17.8725 28.6620 620</gx:coord>
      <gx:coord>-17.8685 28.6250 560</gx:coord>
      <gx:coord>-17.8830 28.6140 500</gx:coord>
      <gx:coord>-17.9030 28.6095 450</gx:coord>
      <gx:coord>-17.9195 28.6030 400</gx:coord>
      <Model>
        <Scale><x>16</x><y>16</y><z>16</z></Scale>
        <Link><href>${DRONE_DAE_URI}</href></Link>
      </Model>
    </gx:Track>
  </Placemark>
</Document>
</kml>`,
  },
  {
    id: 'collada-3d',
    planet: 'earth',
    icon: 'view_in_ar',
    shortTitle: '3D COLLADA',
    title: 'Animated 3D COLLADA Models (Tokyo)',
    sub: 'Spinning Radar Tower · Hovering Drone · Extruded Pad',
    fileName: 'tokyo-animated-collada-3d.kml',
    autoPlayTour: false,
    kml: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
<Document>
  <name>Animated 3D COLLADA Models (Tokyo)</name>
  <LookAt><longitude>139.7528</longitude><latitude>35.6852</latitude><range>1150</range><tilt>65</tilt><heading>28</heading></LookAt>
  <Style id="padExtrude"><LineStyle><color>fffa9e38</color><width>2.5</width></LineStyle><PolyStyle><color>b8a04208</color></PolyStyle></Style>
  <Placemark id="pm-pad">
    <name>3D Extruded Landing Pad</name>
    <description>KML Polygon rendered with 3D extrusion (extrude=1) at 28m altitude.</description>
    <styleUrl>#padExtrude</styleUrl>
    <Polygon><extrude>1</extrude><altitudeMode>relativeToGround</altitudeMode><outerBoundaryIs><LinearRing><coordinates>139.7518,35.6845,28 139.7538,35.6845,28 139.7538,35.6859,28 139.7518,35.6859,28 139.7518,35.6845,28</coordinates></LinearRing></outerBoundaryIs></Polygon>
  </Placemark>
  <Placemark id="pm-tower">
    <name>Animated 3D Radar Tower (.dae)</name>
    <description>COLLADA 1.4.1 Model with live library_animations spinning 360° radar array pushed from LG Controller.</description>
    <LookAt><longitude>139.7528</longitude><latitude>35.6852</latitude><range>850</range><tilt>66</tilt><heading>32</heading></LookAt>
    <Model id="model-tower">
      <altitudeMode>relativeToGround</altitudeMode>
      <Location><longitude>139.7528</longitude><latitude>35.6852</latitude><altitude>0</altitude></Location>
      <Orientation><heading>20</heading><tilt>0</tilt><roll>0</roll></Orientation>
      <Scale><x>1.4</x><y>1.4</y><z>1.4</z></Scale>
      <Link><href>${TOWER_DAE_URI}</href></Link>
    </Model>
  </Placemark>
  <Placemark id="pm-drone">
    <name>Animated 3D Recon Drone (.dae)</name>
    <description>COLLADA 1.4.1 quad-rotor drone with 4 counter-rotating rotor animations.</description>
    <LookAt><longitude>139.7544</longitude><latitude>35.6859</latitude><range>720</range><tilt>64</tilt><heading>-35</heading></LookAt>
    <Model id="model-drone">
      <altitudeMode>relativeToGround</altitudeMode>
      <Location id="drone-loc"><longitude>139.7544</longitude><latitude>35.6859</latitude><altitude>180</altitude></Location>
      <Orientation id="drone-ori"><heading>220</heading><tilt>6</tilt><roll>0</roll></Orientation>
      <Scale><x>2.4</x><y>2.4</y><z>2.4</z></Scale>
      <Link><href>${DRONE_DAE_URI}</href></Link>
    </Model>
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
    id: 'lg-hubs',
    planet: 'earth',
    icon: 'hub',
    shortTitle: 'LG Hubs Tour',
    title: 'LG Global Hubs Tour (VIT Pune)',
    sub: 'Lleida HQ · VIT Pune · Tokyo · NYC · Googleplex',
    fileName: 'liquid-galaxy-hubs.kml',
    autoPlayTour: true,
    kml: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
<Document>
  <name>Liquid Galaxy Global Network</name>
  <LookAt><longitude>0.62</longitude><latitude>41.61</latitude><range>4800000</range><tilt>38</tilt><heading>0</heading></LookAt>
  <Style id="hubLine"><LineStyle><color>fffac7a8</color><width>3</width></LineStyle></Style>
  <Style id="hubPin"><IconStyle><color>ff98f322</color></IconStyle></Style>
  <Placemark id="hub-lleida">
    <name>Liquid Galaxy LAB — Lleida, Spain</name>
    <description>Headquarters of the Liquid Galaxy Project at the Scientific Park of Lleida, Spain.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>0.6200</longitude><latitude>41.6176</latitude><range>14000</range><tilt>58</tilt><heading>15</heading></LookAt>
    <Point><coordinates>0.6200,41.6176,180</coordinates></Point>
  </Placemark>
  <Placemark id="hub-vit-pune">
    <name>Liquid Galaxy LAB — VIT Pune, India</name>
    <description>Liquid Galaxy Lab hub at Vishwakarma Institute of Technology (VIT), Bibwewadi, Pune — opened by Yashraj Bharti.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>73.8683</longitude><latitude>18.4637</latitude><range>3500</range><tilt>60</tilt><heading>22</heading></LookAt>
    <Point><coordinates>73.8683,18.4637,600</coordinates></Point>
  </Placemark>
  <Placemark id="hub-tokyo">
    <name>Tokyo Bay 3D Showcase</name>
    <description>High-density 3D building panoramic cockpit testbed.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>139.7528</longitude><latitude>35.6852</latitude><range>6500</range><tilt>64</tilt><heading>35</heading></LookAt>
    <Point><coordinates>139.7528,35.6852,20</coordinates></Point>
  </Placemark>
  <Placemark id="hub-nyc">
    <name>New York Visualization Hub</name>
    <description>Manhattan 3D urban visualization showcase point.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>-74.0060</longitude><latitude>40.7128</latitude><range>6500</range><tilt>65</tilt><heading>28</heading></LookAt>
    <Point><coordinates>-74.0060,40.7128,10</coordinates></Point>
  </Placemark>
  <Placemark id="hub-googleplex">
    <name>Googleplex — Mountain View, CA</name>
    <description>Birthplace of the original Liquid Galaxy 20% project by Jason Holt in 2008.</description>
    <styleUrl>#hubPin</styleUrl>
    <LookAt><longitude>-122.0841</longitude><latitude>37.4220</latitude><range>8500</range><tilt>60</tilt><heading>30</heading></LookAt>
    <Point><coordinates>-122.0841,37.4220,25</coordinates></Point>
  </Placemark>
  <Placemark>
    <name>Global LG Corridor</name>
    <styleUrl>#hubLine</styleUrl>
    <LineString><coordinates>-122.0841,37.4220,0 -74.0060,40.7128,0 0.6200,41.6176,0 73.8683,18.4637,0 139.7528,35.6852,0</coordinates></LineString>
  </Placemark>
  <gx:Tour id="lg-hubs-playlist">
    <name>Liquid Galaxy Global Hubs Tour</name>
    <gx:Playlist>
      <gx:FlyTo><gx:duration>3.2</gx:duration><gx:flyToMode>bounce</gx:flyToMode><LookAt><longitude>0.6200</longitude><latitude>41.6176</latitude><range>14000</range><tilt>58</tilt><heading>15</heading></LookAt></gx:FlyTo>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-lleida"><gx:balloonVisibility>1</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:Wait><gx:duration>2.4</gx:duration></gx:Wait>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-lleida"><gx:balloonVisibility>0</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:FlyTo><gx:duration>3.6</gx:duration><gx:flyToMode>bounce</gx:flyToMode><LookAt><longitude>73.8683</longitude><latitude>18.4637</latitude><range>3500</range><tilt>60</tilt><heading>22</heading></LookAt></gx:FlyTo>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-vit-pune"><gx:balloonVisibility>1</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:FlyTo><gx:duration>2.8</gx:duration><gx:flyToMode>smooth</gx:flyToMode><LookAt><longitude>73.8683</longitude><latitude>18.4637</latitude><range>2800</range><tilt>64</tilt><heading>110</heading></LookAt></gx:FlyTo>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-vit-pune"><gx:balloonVisibility>0</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:FlyTo><gx:duration>3.8</gx:duration><gx:flyToMode>bounce</gx:flyToMode><LookAt><longitude>139.7528</longitude><latitude>35.6852</latitude><range>6000</range><tilt>64</tilt><heading>35</heading></LookAt></gx:FlyTo>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-tokyo"><gx:balloonVisibility>1</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:Wait><gx:duration>2.4</gx:duration></gx:Wait>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-tokyo"><gx:balloonVisibility>0</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:FlyTo><gx:duration>3.8</gx:duration><gx:flyToMode>bounce</gx:flyToMode><LookAt><longitude>-74.0060</longitude><latitude>40.7128</latitude><range>6500</range><tilt>65</tilt><heading>28</heading></LookAt></gx:FlyTo>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-nyc"><gx:balloonVisibility>1</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:Wait><gx:duration>2.4</gx:duration></gx:Wait>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-nyc"><gx:balloonVisibility>0</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:FlyTo><gx:duration>3.6</gx:duration><gx:flyToMode>bounce</gx:flyToMode><LookAt><longitude>-122.0841</longitude><latitude>37.4220</latitude><range>8500</range><tilt>60</tilt><heading>30</heading></LookAt></gx:FlyTo>
      <gx:AnimatedUpdate><gx:duration>0</gx:duration><Update><Change><Placemark targetId="hub-googleplex"><gx:balloonVisibility>1</gx:balloonVisibility></Placemark></Change></Update></gx:AnimatedUpdate>
      <gx:Wait><gx:duration>2.6</gx:duration></gx:Wait>
    </gx:Playlist>
  </gx:Tour>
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
