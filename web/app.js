'use strict';
const $ = (s) => document.querySelector(s),
  app = $('#app'),
  shell = $('#chrome'),
  modal = $('#modal'),
  map = $('#city'),
  lens = $('#lens'),
  video = $('video'),
  pins = $('#pins');
const storage = 'flarepoint-v3';
let pref = {
  name: '',
  contact: 'Mira Shah',
  tel: '',
  medical: '',
  minutes: 30,
  voice: false,
  status: true,
  media: false,
  officials: false,
  alerts: true,
  camera: false,
  mode: 'walk',
  three: false,
  risk: true,
  saved: [],
  history: [],
  reviews: [],
  lang: 'en',
  visited: false,
};
try {
  let previous = JSON.parse(localStorage.getItem('aegis-drill-v2') || '{}');
  for (const key of [
    'contact',
    'name',
    'medical',
    'tel',
    'mode',
    'voice',
    'minutes',
    'media',
    'status',
    'officials',
    'alerts',
    'saved',
    'history',
  ])
    if (key in previous) pref[key] = previous[key];
  Object.assign(pref, JSON.parse(localStorage.getItem(storage) || '{}'));
} catch {}
function persist() {
  try {
    localStorage.setItem(storage, JSON.stringify(pref));
  } catch {
    toast('Unable to save on this browser');
  }
}
const hi = () => pref.lang === 'hi',
  T = (a, b) => (hi() && b ? b : a);
const places = {
  school: [
    'Municipal School',
    'School Road · North gate',
    480,
    'School',
    3,
    1989,
    2021,
    'Ramp at north gate',
    'Power cut · 14 days ago',
    'Elevated entrance',
    1,
    6,
  ],
  hospital: [
    'District Hospital',
    'Market Street · West gate',
    650,
    'Hospital',
    1,
    2002,
    2023,
    'Level entrance',
    'Road work · yesterday',
    'Basement at risk',
    2,
    9,
  ],
  hall: [
    'Community Hall',
    'Hill Road · West market',
    720,
    'House',
    18,
    1974,
    2022,
    'Entry not verified',
    'Smoke · 3 days ago',
    'No survey on file',
    3,
    4,
  ],
  park: [
    'River Gardens',
    'Canal Walk · South gate',
    320,
    'Trees',
    21,
    null,
    null,
    'Level promenade',
    'Flooding · 2 days ago',
    'Low riverbank',
    2,
    1,
  ],
  cafe: [
    'Oak Café',
    'Mill Lane · East entrance',
    210,
    'Coffee',
    5,
    2014,
    2024,
    'One step at entry',
    'Outage · last week',
    'Street level',
    1,
    12,
  ],
};
const modes = {
  walk: ['Walk', 'Footprints', 'पैदल', 65],
  wheelchair: ['Wheelchair', 'Accessibility', 'व्हीलचेयर', 45],
  cycle: ['Bicycle', 'Bike', 'साइकिल', 140],
  motorbike: ['Motorbike', 'Bike', 'मोटरबाइक', 200],
  car: ['Car', 'Car', 'कार', 180],
  bus: ['Bus', 'Bus', 'बस', 130],
};
const threats = {
  flood: [
    'Floodwater',
    'Waves',
    'बाढ़',
    '42 cm',
    'Rising water',
    'Church Road',
    'Avoid floodwater. Depth can change quickly.',
    'पानी से दूर रहें। गहराई बदल सकती है।',
    14,
    'Water depth',
    '8,14 36,13 61,8 87,10 114,4 140,2',
  ],
  fire: [
    'Fire',
    'Flame',
    'आग',
    '80 m',
    'Street closed',
    'Church Road',
    'Fire reported. The east entrance is closed.',
    'आग की सूचना। पूर्वी प्रवेश बंद है।',
    16,
    'Reported perimeter',
    '8,15 36,13 61,12 87,7 114,5 140,3',
  ],
  smoke: [
    'Smoke',
    'CloudFog',
    'धुआँ',
    '120 m',
    'Low visibility',
    'Church Road',
    'Smoke reported near the junction.',
    'चौराहे पर धुएँ की सूचना।',
    10,
    'Affected area',
    '8,15 36,12 61,6 87,11 114,3 140,4',
  ],
  quake: [
    'Earthquake',
    'Activity',
    'भूकंप',
    '2 blocks',
    'Debris reported',
    'Church Road',
    'Damage reports are unverified. Check local instructions.',
    'क्षति की पुष्टि नहीं हुई। स्थानीय निर्देश देखें।',
    16,
    'Affected blocks',
    '8,15 36,15 61,10 87,10 114,4 140,4',
  ],
  wind: [
    'High winds',
    'Wind',
    'तेज़ हवा',
    '54 km/h',
    'Fallen tree',
    'Church Road',
    'A fallen tree blocks the east approach.',
    'पूर्वी रास्ते पर पेड़ गिरा है।',
    21,
    'Wind speed',
    '8,14 36,8 61,12 87,5 114,7 140,3',
  ],
  storm: [
    'Thunderstorm',
    'CloudLightning',
    'तूफ़ान',
    '2 km',
    'Storm nearby',
    'Church Road',
    'Local storm warning. Check official updates.',
    'तूफ़ान की चेतावनी। आधिकारिक सूचना देखें।',
    10,
    'Storm distance',
    '8,2 36,5 61,6 87,10 114,11 140,15',
  ],
  rockfall: [
    'Debris',
    'Construction',
    'मलबा',
    '35 m',
    'Blocked road',
    'Church Road',
    'The crossing is blocked by debris.',
    'मलबे से रास्ता बंद है।',
    14,
    'Closure length',
    '8,15 36,15 61,10 87,10 114,4 140,4',
  ],
  fog: [
    'Fog',
    'Cloudy',
    'कोहरा',
    '65 m',
    'Low visibility',
    'Church Road',
    'Low visibility reported on this block.',
    'इस इलाके में दृश्यता कम है।',
    10,
    'Visibility',
    '8,2 36,5 61,6 87,10 114,11 140,15',
  ],
};

Object.assign(threats, {
  water: [
    'Waterlogging',
    'Droplets',
    'जलभराव',
    '18 cm',
    'Water on the road',
    'Market Street',
    'The dip under the crossing holds water.',
    'चौराहे के पास जलभराव है।',
    10,
    'Water depth',
  ],
  pothole: [
    'Pothole',
    'BrokenRoad',
    'गड्ढा',
    '11 cm',
    'Uneven surface',
    'Mill Lane',
    'Two potholes by the kerb. The deeper one measures 11 cm.',
    'किनारे पर दो गड्ढे हैं।',
    14,
    'Pothole depth',
  ],
  dust: [
    'Dust',
    'Wind',
    'धूल',
    '90 m',
    'Reduced visibility',
    'Garden Avenue',
    'Road work is raising dust near the junction.',
    'सड़क के काम से धूल है।',
    16,
    'Visibility',
  ],
  animal: [
    'Animal',
    'PawPrint',
    'जानवर',
    '1 report',
    'Animal near road',
    'Canal Walk',
    'An animal was reported beside the path.',
    'रास्ते के पास जानवर की सूचना।',
    21,
    'Recent sightings',
  ],
  safety: [
    'Area safety',
    'ShieldAlert',
    'सुरक्षा',
    '3 reports',
    'Incidents nearby',
    'Hill Road',
    'Recent reports within 100 metres.',
    '100 मीटर के अंदर की घटनाएँ।',
    18,
    'Local incidents',
  ],
  closure: [
    'Road blocked',
    'Construction',
    'सड़क बंद',
    '70 m',
    'Construction barrier',
    'Hill Road',
    'The central section is closed.',
    'रास्ता बंद है।',
    10,
    'Closure length',
  ],
  manhole: [
    'Open manhole',
    'OpenCover',
    'खुला मैनहोल',
    '1.4 m',
    'Cover missing',
    'Station Road',
    'The cover is missing near the crossing. Reported depth is 1.4 m.',
    'चौराहे पर ढक्कन गायब है।',
    14,
    'Opening depth',
  ],
  traffic: [
    'Traffic',
    'CarFront',
    'यातायात',
    '6 min',
    'Slow traffic',
    'Market Street',
    'A queue has formed at the crossing.',
    'चौराहे पर भीड़ है।',
    14,
    'Delay',
  ],
});
const pointOf = (x, y) => blockAt(x, y),
  points = {
    manhole: pointOf(-1, 1),
    flood: [210, 345],
    water: pointOf(1, 0),
    pothole: pointOf(0, 2),
    safety: [94, 414],
    dust: [354, 261],
    animal: pointOf(-2, 2),
    closure: [145, 382],
    traffic: [321, 446],
    fire: pointOf(2, -3),
    smoke: [367, 557],
    quake: [128, 241],
    wind: [255, 637],
    storm: [116, 553],
    fog: [217, 651],
    rockfall: [312, 314],
  };
const allFilters = [
  'water',
  'pothole',
  'flood',
  'manhole',
  'safety',
  'dust',
  'closure',
  'smoke',
  'animal',
  'fire',
  'traffic',
  'quake',
  'wind',
  'storm',
  'fog',
  'rockfall',
];
const defaultLayers = ['flood', 'fire'];
if (!pref.clipConsent) pref.media = false;
Object.assign(pref, {
  style: pref.style || 'plan',
  layers: pref.layers || defaultLayers,
  policy: pref.policy || 'balanced',
});
pref.avoid = pref.avoid || [];

// Preserve deliberate visibility choices and retire the previous bundled defaults.
if (pref.mapEdition !== 5) {
  const legacy = ['water', 'flood', 'pothole', 'manhole', 'closure', 'traffic'];
  if (legacy.every((k) => pref.layers.includes(k))) {
    pref.layers = [
      ...new Set([...defaultLayers, ...pref.layers.filter((k) => !legacy.includes(k))]),
    ];
  }
  pref.mapEdition = 5;
  persist();
}
let tripAvoid = [],
  mapSpot = null,
  graphFocus = null;
const offered = new Set();
let nextSuggestion = 4;
function resetAlerts() {
  offered.clear();
  nextSuggestion = 4;
}
const exclusions = () => [...new Set([...pref.avoid, ...tripAvoid])];

let previewPath = null,
  miniKey = '',
  compactTools = false,
  slideSample,
  previewDest = 'cafe';
const sampleGoal = (k) =>
  previewPath
    ? previewDest
    : { water: 'cafe', pothole: 'cafe', manhole: 'park', traffic: 'hospital' }[k] || 'school';
const mapLayers = () => [
  ...new Set([...pref.layers, ...exclusions(), ...(mapSpot ? [mapSpot] : [])]),
];
const visibleAlerts = mapLayers;
const reportSize = {
  water: [29, 18],
  flood: [73, 34],
  pothole: [14, 10],
  manhole: [10, 10],
  closure: [17, 28],
  traffic: [29, 12],
  safety: [28, 21],
  smoke: [37, 30],
  dust: [34, 23],
  fire: [28, 22],
  animal: [14, 12],
  fog: [38, 19],
  rockfall: [17, 16],
  storm: [30, 31],
  wind: [32, 14],
  quake: [36, 28],
};
const dangerKeys = ['closure', 'fire', 'flood', 'rockfall', 'manhole'];
const level = (k) =>
  dangerKeys.includes(k)
    ? 'high'
    : [
          'smoke',
          'water',
          'pothole',
          'dust',
          'traffic',
          'safety',
          'quake',
          'storm',
          'wind',
          'fog',
          'animal',
        ].includes(k)
      ? 'caution'
      : 'low';
const rating = (rank) =>
  rank === 'high'
    ? T('High risk', 'अधिक खतरा')
    : rank === 'caution'
      ? T('Caution', 'सावधानी')
      : T('Lower risk', 'कम खतरा');
function siteRisk(pt) {
  const near = allFilters.filter((k) => edgeDistance(pt, pt, k) < 1.72);
  return near.some((k) => level(k) === 'high' && edgeDistance(pt, pt, k) <= 1)
    ? 'high'
    : near.length
      ? 'caution'
      : 'low';
}

let view = 'home',
  place = 'school',
  kind = 'water',
  stack = [],
  panX = 0,
  panY = 0,
  zoom = 1.11,
  coords,
  point = null,
  query = '',
  route = false,
  detour = false,
  progress = 0,
  prior = 'home',
  stream,
  request = 0,
  rec,
  sharing = 0,
  casual = 0,
  notice = '',
  timer = 0,
  count = 10,
  toastTimer,
  draft = { ...pref },
  gps = '',
  tab = 'all',
  feedback = null,
  activeSteps = [],
  paused = false,
  routeSec = 0;
let path = null,
  target = null,
  avoidAt = null,
  emergency = false,
  bearing = false,
  layout = 'split',
  reportKind = 'pothole',
  reportPoint = null,
  score = 4,
  helperState = 0,
  shareStarted = 0,
  helperJoined = false,
  usingDash = false,
  sourceType = '',
  camSource = 'phone',
  deviceId = '',
  camStatus = '',
  sessionClip = null,
  reportMedia = null,
  reportText = '',
  onboarding = false,
  streetExpanded = false,
  readAlerts = false,
  traceTime = 0,
  recording,
  recType = '',
  clipCount = 0,
  clipList = [],
  tempURL = '',
  normalSession = 0;
let activePin = null,
  focusReport = null,
  voiceTo = '',
  noteClock,
  autoPopup,
  gesture,
  previousTime = 0,
  storedLoc = null,
  firstAlert = true,
  allowRecenter = true;
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (l) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[l],
  );
const ico = (n) => {
  if (!n) return '';
  if (n === 'OpenCover' || n === 'BrokenRoad')
    return (
      '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (n === 'OpenCover'
        ? '<ellipse cx="12" cy="15.5" rx="9.6" ry="4.7"/><path d="M3 16.5q9-6 18 0M7 8l12-5m-9 7 11-5"/>'
        : '<path d="M2 15h5l3.2 4h4l2.8-4h5M4 12l4-8m12 8-4-8M12 5v3m0 3v2"/>') +
      '</svg>'
    );
  if (n === 'Motorbike')
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="16.8" r="3.5"/><circle cx="19" cy="16.8" r="3.5"/><path d="M4 11h5l2-2h5m-2-4h2l3 12M5 17l5-6m-1 6h3l4-6M2 9h3"/></svg>';
  const v = lucide.createElement(lucide.icons[n] || lucide.icons.Circle);
  v.setAttribute('class', 'ico');
  v.setAttribute('aria-hidden', 'true');
  return v.outerHTML;
};
const B = (id, label, ic = '', cls = '', alt = '') =>
  '<button data-act="' +
  id +
  '" class="' +
  cls +
  '" aria-label="' +
  esc(alt || label) +
  '">' +
  ico(ic) +
  esc(label) +
  '</button>';
const R = (id, icon, alt, cls = '') => B(id, '', icon, 'round ' + cls, alt);
const row = (id, icon, label, desc = '', on = false) =>
  `<button class="row ${on ? 'on' : ''}" data-act="${id}"><span class="icon">${ico(icon)}</span><span>${esc(label)}${desc ? '<small>' + esc(desc) + '</small>' : ''}</span>${ico(on ? 'Check' : 'ChevronRight')}</button>`;
const note = (s) => '<p class="note">' + esc(s) + '</p>',
  pair = (a, b) => '<div class="pair">' + a + b + '</div>',
  info = (a, b) => '<div class="info"><b>' + esc(a) + '</b><small>' + esc(b) + '</small></div>';
const field = (label, id, v = '', ph = '', type = 'text') =>
  `<label>${label}<input id="${id}" value="${esc(v)}" placeholder="${esc(ph)}" maxlength="110" type="${type}"></label>`;
const toggle = (id, label, on) =>
  `<label class="toggle">${label}<input id="${id}" type="checkbox" ${on ? 'checked' : ''}></label>`;
const P = () => places[place],
  H = () => threats[kind],
  haz = () => T(H()[0], H()[2]),
  modeName = () => T(modes[pref.mode][0], modes[pref.mode][2]),
  active = () => sharing > Date.now();

const trKey = (k) => T(threats[k][0], threats[k][2]);
const navDistance = () =>
  path
    ? Math.max(
        10,
        Math.round(
          (path
            .slice(1)
            .reduce((v, p, i) => v + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0) *
            1.6) /
            10,
        ) * 10,
      )
    : P()[2];
const distance = () => Math.max(0, Math.round(navDistance() * (1 - progress))),
  mins = () => Math.ceil(distance() / modes[pref.mode][3]);
const modalTop = () => stack.at(-1);

const startShare = () =>
  active()
    ? R('session', 'Radio', T('Sharing status and controls', 'साझा करने की स्थिति'), 'broadcast')
    : compactTools && emergency
      ? R('share', 'Siren', T('Start emergency sharing', 'आपातकालीन जानकारी साझा करें'), 'red')
      : B('share', T('Start emergency sharing', 'आपातकालीन जानकारी साझा करें'), 'Siren', 'red');

function toast(t) {
  clearTimeout(toastTimer);
  let e = $('#toast');
  e.hidden = false;
  e.textContent = t;
  toastTimer = setTimeout(() => (e.hidden = true), 2450);
}
function log(t) {
  activeSteps.unshift(t);
  activeSteps = activeSteps.slice(0, 10);
}
function speak(t, force = false) {
  if (!force && !pref.voice) return;
  if (!window.speechSynthesis) return toast('Voice output unavailable');
  speechSynthesis.cancel();
  let u = new SpeechSynthesisUtterance(t);
  u.lang = hi() ? 'hi-IN' : 'en-IN';
  speechSynthesis.speak(u);
}

function resetMap() {
  panX = panY = 0;
  zoom = 1.11;
  bearing = false;
  allowRecenter = true;
}
const keyOf = (p) => p.join(',');
function closest(pt) {
  let min = Infinity,
    b = [0, 0];
  for (let i = -11; i <= 11; i++)
    for (let j = -17; j <= 15; j++) {
      let p = pointOf(i, j),
        d = Math.hypot(p[0] - pt[0], p[1] - pt[1]);
      if (d < min) {
        min = d;
        b = [i, j];
      }
    }
  return b;
}
function nearestPlace(pt) {
  return Object.keys(places).sort(
    (a, b) => delta(pointOf(...landmarks[a]), pt) - delta(pointOf(...landmarks[b]), pt),
  )[0];
}
function delta(p, q) {
  return Math.hypot(p[0] - q[0], p[1] - q[1]);
}
function area(pt) {
  const [x, y] = closest(pt);
  return (
    {
      '-5': 'North Street',
      '-4': 'School Road',
      '-3': 'Chapel Row',
      '-2': 'Church Road',
      '-1': 'Museum Lane',
      0: 'Market Street',
      1: 'Station Road',
      2: 'Mill Lane',
      3: 'Canal Walk',
      4: 'Lake Street',
    }[y] || (x < 0 ? 'West Market' : 'Civic Square')
  );
}
let origin = [0, 0];

// Scaled point-to-segment distance covers crossings between street nodes.
function edgeDistance(a, b, k) {
  const [x, y] = points[k],
    [rx, ry] = reportSize[k],
    u = (a[0] - x) / rx,
    v = (a[1] - y) / ry,
    dx = (b[0] - a[0]) / rx,
    dy = (b[1] - a[1]) / ry;
  const t = Math.max(0, Math.min(1, -(u * dx + v * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(u + t * dx, v + t * dy);
}
function pathAlerts(p, factor = 1.05) {
  if (!p) return [];
  return allFilters
    .map((k) => [k, p.findIndex((b, i) => i && edgeDistance(p[i - 1], b, k) < factor)])
    .filter((x) => x[1] > 0)
    .sort((a, b) => a[1] - b[1])
    .map((x) => x[0]);
}
function routeTo(end, avoid, last = target, source = origin, settings = pref) {
  const origin = source;
  const strict = [
    ...new Set([...dangerKeys, ...(settings === pref ? exclusions() : settings.avoid)]),
  ];
  const barred = (a, b) => strict.some((k) => edgeDistance(a, b, k) <= 1.035);
  if (barred(pointOf(...end), last || pointOf(...end))) return null;

  const costs = new Map([[keyOf(origin), 0]]),
    todo = [[origin, 0]],
    prev = new Map(),
    kEnd = keyOf(end),
    blocked = avoid;
  while (todo.length) {
    todo.sort((a, b) => a[1] - b[1]);
    const [u, d] = todo.shift(),
      ku = keyOf(u);
    if (d > costs.get(ku)) continue;
    if (ku === kEnd) break;
    for (const [dx, dy] of [
      [0, -1],
      [-1, 0],
      [0, 1],
      [1, 0],
    ]) {
      let n = [u[0] + dx, u[1] + dy];
      if (Math.abs(n[0]) > 13 || Math.abs(n[1]) > 18) continue;
      let a = pointOf(...u),
        b = pointOf(...n),
        mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        kn = keyOf(n),
        w = delta(a, b);

      if (barred(a, b)) continue;
      if (blocked && (delta(mid, blocked) < 23 || delta(b, blocked) < 19)) continue;
      for (const k of allFilters) {
        if (strict.includes(k)) continue;
        if (k === 'traffic' && ['walk', 'wheelchair'].includes(settings.mode)) continue;
        const gap = edgeDistance(a, b, k);
        if (gap < 1.1)
          w += settings.policy === 'short' ? 0 : settings.policy === 'avoid' ? 290 : 15;
        else if (gap < 1.68 && settings.policy === 'avoid') w += 38;
      }

      if (d + w < (costs.get(kn) ?? Infinity)) {
        costs.set(kn, d + w);
        prev.set(kn, u);
        todo.push([n, d + w]);
      }
    }
  }
  if (!costs.has(kEnd)) return null;
  let p = [end];
  while (prev.has(keyOf(p[0]))) p.unshift(prev.get(keyOf(p[0])));
  let world = p.map((z) => pointOf(...z));
  if (last && delta(world.at(-1), last) > 1) world.push(last);
  if (world.length < 2) world.push([world[0][0] + 1, world[0][1] + 1]);
  return world;
}
function cue() {
  let v = coords?.leg?.next || path;
  if (!v || v.length < 2) return T('Choose a destination', 'गंतव्य चुनें');
  const [a, b] = v;
  let dx = b[0] - a[0],
    dy = b[1] - a[1];
  if (v.length === 2 && progress > 0.76) return T('Approaching destination', 'गंतव्य पास है');
  return Math.abs(dy) > Math.abs(dx)
    ? dy < 0
      ? T('Head north', 'उत्तर की ओर जाएँ')
      : T('Head south', 'दक्षिण की ओर जाएँ')
    : dx < 0
      ? T('Head west', 'पश्चिम की ओर जाएँ')
      : T('Head east', 'पूर्व की ओर जाएँ');
}
function arrowName() {
  let v = coords?.leg?.next || path;
  if (!v || v.length < 2) return 'ArrowUp';
  const [a, b] = v;
  return Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])
    ? b[0] < a[0]
      ? 'ArrowLeft'
      : 'ArrowRight'
    : b[1] < a[1]
      ? 'ArrowUp'
      : 'ArrowDown';
}
function destName() {
  return target ? area(target) : route ? places[routePlace][0] : P()[0];
}
const live = () => view === 'live';
const expanded = () => layout === 'fullmap' || layout === 'fullcam';
function dismiss() {
  clearInterval(timer);
  stack = [];
  modal.innerHTML = '';
  modal.hidden = true;
  shell.inert = false;
  $('#surface').inert = false;
  $('#toast').hidden = true;
  if (rec) {
    rec.abort();
    rec = null;
  }
  if (recType === 'report' && recording?.state === 'recording') finishClip(true);
  if (!live() && stream) stop();
  if (!stream) request++;
}
function sheet(id, title, html, light = false) {
  $('#toast').hidden = true;
  hideMini();
  hideAlert();
  if (stack.at(-1) !== id) stack.push(id);
  shell.inert = true;
  $('#surface').inert = !light;
  modal.hidden = false;
  modal.className = light ? 'light' : '';

  modal.innerHTML = `<section class="panel ${id} ${light && streetExpanded ? 'extended' : ''}" role="dialog" aria-label="${esc(title)}">
 <div class="sheetHead"><div class="grip"></div><header>${stack.length > 1 ? R('back', 'ChevronLeft', T('Back', 'वापस')) : ''}<h2>${esc(title)}</h2>${R('close', 'X', T('Close', 'बंद करें'))}</header></div>
 <div class="inside">${html}</div></section>`;
  let pane = $('.panel'),
    y0,
    top0;
  pane.addEventListener(
    'touchstart',
    (e) => {
      y0 = e.touches[0].clientY;
      top0 = pane.scrollTop;
    },
    { passive: true },
  );
  pane.addEventListener(
    'touchend',
    (e) => {
      let d = e.changedTouches[0].clientY - y0;
      if (d > 94 && top0 < 2) closePanel();
      else if (light && d < -20) {
        pane.classList.add('extended');
        streetExpanded = true;
      }
    },
    { passive: true },
  );
  if (light)
    pane.onscroll = () => {
      if (pane.scrollTop > 12) {
        pane.classList.add('extended');
        streetExpanded = true;
      }
    };
  if ($('#stripMap')) drawTransect();
}
function go(id) {
  clearTimeout(tapTimer);
  hideMini();
  dismiss();
  if (id !== 'live') stop();
  view = id;
  layout = 'split';
  point = null;
  if (id === 'home') {
    tripAvoid = [];
    mapSpot = null;
    graphFocus = null;
    resetAlerts();
    compactTools = false;
    previewPath = null;
    origin = [0, 0];
    route = false;
    emergency = false;
    target = null;
    place = 'school';
    path = null;
    detour = false;
    progress = 0;
    avoidAt = null;
    resetMap();
  }
  render();
}

function noWay() {
  panel('noRoute');
  return false;
}
function currentOrigin() {
  return route && coords?.leg && progress > 0.001 ? closest(coords.leg.me) : origin;
}
function start(opts = {}) {
  const { reroute, avoid, from } = opts,
    src = opts.origin || currentOrigin(),
    goal = from || target;
  const candidate = routeTo(goal ? closest(goal) : landmarks[place], avoid || null, goal, src);
  if (!candidate) {
    if (route) {
      place = routePlace;
      target = routeTarget;
    } else target = null;
    return noWay();
  }
  hideAlert();
  hideMini();
  previewPath = null;
  origin = src;
  routePlace = place;
  point = null;
  route = true;
  routeSec = progress = 0;
  if (!reroute) resetAlerts();
  else nextSuggestion = 9;
  mapSpot = null;
  graphFocus = null;
  detour = !!reroute;
  avoidAt = avoid || null;
  routeTarget = target = goal;
  path = candidate;
  resetMap();
  if (live()) {
    dismiss();
    render();
  } else go('guide');
  const message = destName() + ' · ' + cue();
  speak(message);
  log(message);
  return true;
}
let routeTarget = null;
function avoidReport(k) {
  const previous = tripAvoid,
    oldPath = path;
  if (!route) {
    target = null;
    place = sampleGoal(k);
  } else place = routePlace;
  if (!exclusions().includes(k)) tripAvoid = [...tripAvoid, k];
  if (!start({ reroute: true })) {
    tripAvoid = previous;
    return;
  }
  offered.add(k);
  const message =
    (JSON.stringify(oldPath) === JSON.stringify(path)
      ? T('Already avoiding ', 'पहले से बचाव · ')
      : T('Avoiding ', 'बचाव · ')) +
    trKey(k) +
    ' · ' +
    distance() +
    ' m';
  toast(message);
}
function bypass(at = points[kind], specific = false) {
  const original = path;
  if (!route) {
    target = null;
    place = sampleGoal(kind);
  } else place = routePlace;
  const match = allFilters.find((k) => delta(points[k], at) < 1);
  if (specific && match) return avoidReport(match);
  const oldAvoid = pref.avoid;
  if (match && !oldAvoid.includes(match)) pref.avoid = [...oldAvoid, match];
  if (!start({ reroute: true, avoid: at })) {
    pref.avoid = oldAvoid;
    return;
  }
  if (
    !specific &&
    original &&
    JSON.stringify(original) === JSON.stringify(path) &&
    path.length > 2
  ) {
    const alt = routeTo(target ? closest(target) : landmarks[place], path[1]);
    if (alt) {
      path = alt;
      draw();
      updateCue();
    }
  }
  pref.avoid = oldAvoid;
  const label =
    original && JSON.stringify(original) === JSON.stringify(path)
      ? T('Route already avoids this area', 'यह रास्ता इस क्षेत्र से बाहर है')
      : T('Route updated', 'मार्ग बदला गया');
  toast(label + ' · ' + distance() + ' m');
}

function closePanel() {
  point = null;
  activePin = null;
  streetExpanded = false;
  if (route) place = routePlace || place;
  dismiss();
  if (live() && stream) detectObjects(video);
  render();
}
let routePlace = 'school';

const loc = (p) => 'left:' + p.x + 'px;top:' + p.y + 'px;';
const interest = {
  school: ['School', '#178569'],
  hospital: ['Hospital', '#cb4753'],
  park: ['Trees', '#208d64'],
  hall: ['House', '#5280b6'],
  cafe: ['Coffee', '#a67140'],
};
const tones = {
  water: '#1377b0',
  flood: '#1764b5',
  manhole: '#bc443d',
  traffic: '#b0632c',
  closure: '#d45744',
  animal: '#7c60b7',
  safety: '#9964c5',
  smoke: '#6e7283',
  pothole: '#bf7024',
  dust: '#b9842b',
  fire: '#dc5140',
};
const reportInk = (k) => tones[k] || '#bd7543';

const riskColor = (r) => (r === 'high' ? '#d44841' : r === 'caution' ? '#bd6813' : '#128165');
const mini = $('#insight');
function hideMini() {
  mini.hidden = true;
  miniKey = '';
  mini.innerHTML = '';
  slideSample = null;
}
function seekAlert() {
  const { x, y } = slideSample,
    w = map.clientWidth,
    h = map.clientHeight;
  slideSample = null;
  const near = visibleAlerts()
    .map((k) => {
      const q = coords.project(points[k]),
        d = Math.min(Math.hypot(q.x - x, q.y - y), Math.hypot(q.x - w * 0.5, q.y - h * 0.5) * 1.08);
      return [k, d - Math.min(42, reportSize[k][0] * zoom * 0.53)];
    })
    .sort((a, b) => a[1] - b[1]);
  if (near[0] && near[0][1] < 34) showMini(near[0][0]);
}
function alignMini() {
  if (!miniKey) return;
  const rect = map.getBoundingClientRect(),
    q = coords.project(points[miniKey]);
  if (q.x < 0 || q.x > rect.width || q.y < 0 || q.y > rect.height) {
    hideMini();
    return;
  }
  const x = q.x + rect.left,
    y = q.y + rect.top,
    w = mini.offsetWidth,
    h = mini.offsetHeight,
    l = Math.min(innerWidth - w - 10, Math.max(10, x - w * 0.5)),
    limit = live() && layout !== 'fullmap' ? Math.min(rect.top + 14, innerHeight - 182) : 94;
  let below = y - 28 - h < limit && y + 28 + h < innerHeight - 88,
    top = below ? y + 27 : y - h - 28;
  mini.classList.toggle('below', below);
  mini.style.cssText =
    'left:' +
    l +
    'px;top:' +
    Math.max(92, Math.min(innerHeight - h - 84, top)) +
    'px;--stem:' +
    Math.min(w - 18, Math.max(18, x - l)) +
    'px;--tone:' +
    riskColor(level(miniKey));
}
function reading(k) {
  return (
    threats[k][3] +
    (['manhole', 'pothole', 'water', 'flood'].includes(k)
      ? T(' deep', ' गहराई')
      : k === 'traffic'
        ? T(' delay', ' की देरी')
        : '')
  );
}
function showMini(k) {
  if (miniKey === k || !modal.hidden) return;
  hideAlert();
  miniKey = k;
  mini.hidden = false;
  const h = threats[k];
  mini.innerHTML = `<div class="summary"><i>${ico(h[1])}</i><span><b>${trKey(k)} · ${reading(k)}</b><small>${h[5]} · ${rating(level(k))}</small></span>${R('hideMini', 'X', T('Dismiss', 'बंद करें'))}</div>${route ? '' : `<small class="exampleTarget">${T('Sample route to ', 'नमूना रास्ता · ')}${places[sampleGoal(k)][0]}</small>`}<div class="miniActions">${B('alert:' + k, T('Details', 'विवरण'), 'List', '') + B('detour:' + k, T('Reroute', 'मार्ग बदलें'), 'Waypoints', 'primary')}</div>`;
  alignMini();
}
function pathInfo(k) {
  let line = route ? path : previewPath;
  const local = allFilters.filter((j) => j !== k && delta(points[k], points[j]) < 105);
  const related = [...new Set([...(line ? pathAlerts(line, 1.8) : []), ...local])].filter(
    (j) => j !== k,
  );
  return (
    `<h3>${line ? T('Along this route', 'इस मार्ग पर') : T('Nearby reports', 'आस-पास की रिपोर्ट')}</h3>` +
    (line
      ? info(
          route ? destName() : places[previewDest][0],
          T('Route alerts and nearby reports', 'आस-पास की जानकारी'),
        )
      : '') +
    (related.length
      ? related.map((j) => alertCard(j)).join('')
      : note(T('No other sample reports nearby.', 'अन्य रिपोर्ट नहीं हैं।')))
  );
}

// Fit to the part of the map that isn't covered by controls or the other view.
function fitPath() {
  if (!(route || previewPath) || !allowRecenter || !modal.hidden || bearing) return;
  const line = route ? path : previewPath,
    w = map.clientWidth,
    h = map.clientHeight;
  if (!line || w < 5 || h < 5) return;
  const windowMap = live() && layout === 'fullcam',
    inSplit = live() && layout === 'split',
    inset = live() && layout === 'fullmap';
  const yTop = windowMap ? 31 : inSplit ? 57 : Math.min(232, h * 0.32),
    yBottom =
      h -
      (windowMap
        ? 24
        : inSplit
          ? 94
          : inset
            ? Math.min(h * 0.25 + 106, 360)
            : previewPath
              ? 198
              : 169);
  const margin = windowMap ? 19 : inSplit ? 30 : 56,
    three = pref.style === 'tilt';
  let z = windowMap ? 1.02 : inSplit ? 1.08 : previewPath ? 1.32 : 1.16;
  // Use the same perspective as the canvas. Center on the route when the screen is narrow.
  for (let i = 0; i < 28; i++) {
    const coords = [...line, ...tripAvoid.map((k) => points[k])].map(([x, y]) => {
      let dy = (y - 462) * z,
        d = 1 / Math.max(0.18, 1 - dy * (three ? 0.00076 : 0));
      return [
        (x - 200) * Math.min(w / 400, 1.52) * z * d,
        dy * (three ? 0.89 : 1) * Math.max(0.62, h / 840) * d,
      ];
    });
    const xx = coords.map((p) => p[0]),
      yy = coords.map((p) => p[1]),
      left = Math.min(...xx),
      right = Math.max(...xx),
      top = Math.min(...yy),
      bottom = Math.max(...yy);
    if (
      (right - left <= w - 2 * margin && bottom - top <= yBottom - yTop) ||
      z <= 0.44 ||
      i === 27
    ) {
      zoom = z;
      panX = -(left + right) / 2;
      panY = (yTop + yBottom - top - bottom) / 2 - h * 0.55;
      return;
    }
    z *= 0.94;
  }
}
function routeLabel() {
  if (live() || (!route && !previewPath) || !modal.hidden || miniKey) return '';
  const line = route ? path : previewPath,
    offset = route ? Math.round(line.length * progress) : 0;
  const w = map.clientWidth,
    h = map.clientHeight;
  const placesToAvoid = [
    ...visibleAlerts().map((k) => coords.project(points[k])),
    ...Object.keys(landmarks).map((k) => coords[k]),
    coords.me,
  ];
  const pts = line.map(coords.project);
  const candidates = [];
  for (let i = 1 + offset; i < line.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      cx = (a.x + b.x) / 2,
      cy = (a.y + b.y) / 2;
    for (const sign of [-1, 1]) {
      let x = cx + sign * 53,
        y = cy;
      if (
        x < 45 ||
        x > w - 45 ||
        y < 150 ||
        y > h - (previewPath ? 208 : 161) ||
        (y < 290 && (x < 105 || x > w - 105))
      )
        continue;
      if (placesToAvoid.some((p) => Math.abs(x - p.x) < 59 && Math.abs(y - p.y) < 32)) continue;
      if (
        pts.some(
          (p, j) =>
            j > 0 &&
            Math.abs(x - (p.x + pts[j - 1].x) / 2) < 43 &&
            Math.abs(y - (p.y + pts[j - 1].y) / 2) < 24,
        )
      )
        continue;
      candidates.push({ x, y, sign, score: Math.abs(x - w / 2) + Math.abs(y - h / 2) });
    }
  }
  const hit = candidates.sort((a, b) => a.score - b.score)[0];
  if (!hit) return '';
  const t = route ? mins() : Math.ceil(proposedLength(previewPath) / modes[pref.mode][3]);
  return `<button class="routeTime ${hit.sign < 0 ? 'rtL' : 'rtR'}" data-act="${route ? 'steps' : 'takePreview'}" style="${loc(hit)}">${ico(modes[pref.mode][1])}${t}${T(' min', ' मि')}</button>`;
}
function opts() {
  const layers = visibleAlerts(),
    current = route ? path : previewPath;
  return {
    zoom,
    panX,
    panY,
    three: pref.style === 'tilt',
    sat: pref.style === 'sat',
    traffic: layers.includes('traffic'),
    rotate: bearing,
    path: current,
    progress: route ? progress : 0,
    areas: layers
      .filter((k) => k !== 'traffic')
      .map((k) => ({
        id: k,
        pt: points[k],
        size: reportSize[k],
        color: reportInk(k),
        values: graphs[k],
        inverse: reverseMeasure(k),
      })),
    hits:
      current?.slice(1).map((p, i) => layers.find((k) => edgeDistance(current[i], p, k) < 1.035)) ||
      [],
    tiny: live() && layout === 'fullcam',
  };
}

function draw() {
  if (!map.clientHeight) return;
  fitPath();
  coords = drawCity(map, opts());
  let s = '',
    occupied = [];
  function pin(p, action, icon, label, col, cls = '', size = 34, always = false) {
    if (!p || p.x < 0 || p.y < 0 || p.x > map.clientWidth || p.y > map.clientHeight) return;
    if (!always && occupied.some(([x, y]) => Math.abs(x - p.x) < size && Math.abs(y - p.y) < size))
      return;
    occupied.push([p.x, p.y]);
    s += `<button style="${loc(p)}--color:${col}" class="marker ${cls}" data-act="${action}" aria-label="${esc(label)}" title="${esc(label)}">${ico(icon)}</button>`;
  }
  if (active() && helperState > 0) {
    let t = Math.min(1, (Date.now() - shareStarted) / 65000),
      goal = pointOf(...landmarks.hall);
    pin(
      coords.project([340 + (goal[0] - 340) * t, 374 + (goal[1] - 374) * t]),
      'help',
      'HandHeart',
      'Helper · ' + pref.contact,
      '#078a66',
      'helper',
      36,
      true,
    );
  }
  for (let [i, r] of pref.reviews.entries())
    if (r.pt)
      pin(
        coords.project(r.pt),
        'myreport:' + i,
        threats[r.kind]?.[1] || 'MapPin',
        r.text,
        '#7152bc',
        'userMark',
        32,
        true,
      );
  let current = route ? routePlace : previewPath ? previewDest : '';
  if (target)
    pin(
      coords.project(target),
      'destination',
      'MapPin',
      'Destination',
      '#db3a41',
      'target',
      36,
      true,
    );
  if (current && !target)
    pin(
      coords[current],
      'place:' + current,
      places[current][3],
      places[current][0],
      riskColor(siteRisk(pointOf(...landmarks[current]))),
      'target',
      34,
      true,
    );
  for (let k of visibleAlerts()) {
    const m = level(k),
      pinPt = coords.project(points[k]);
    if (
      live() &&
      layout === 'fullcam' &&
      !tripAvoid.includes(k) &&
      !pathAlerts(path, 1.5).includes(k) &&
      k !== 'flood'
    )
      continue;
    pin(
      pinPt,
      'peek:' + k,
      threats[k][1],
      trKey(k) + ' · ' + threats[k][3] + ' · ' + rating(m),
      riskColor(m),
      'warning ' + k + ' ' + m,
      30,
      tripAvoid.includes(k) || mapSpot === k,
    );
  }
  for (let [k, [ic, c]] of Object.entries(interest))
    if (k !== current && (!live() || emergency) && (!live() || layout !== 'fullcam')) {
      const level = siteRisk(pointOf(...landmarks[k]));
      pin(
        coords[k],
        'place:' + k,
        ic,
        places[k][0] + ' · ' + rating(level),
        riskColor(level),
        'poi ' + k + ' ' + level,
        35,
      );
    }
  if (!live() && zoom >= 1.02 && !route)
    for (let [x, y, ic, title, color] of [
      [240, 198, 'BookOpen', 'Library', '#6b83b7'],
      [122, 616, 'ShoppingBag', 'Market', '#9176bf'],
      [72, 275, 'BusFront', 'Bus stop', '#7199c2'],
      [294, 680, 'Pill', 'Pharmacy', '#619a8c'],
      [282, 406, 'Utensils', 'Restaurant', '#b6815e'],
      [172, 722, 'Bike', 'Bicycle parking', '#7682a2'],
      [158, 177, 'TrainFront', 'Station', '#6489bd'],
      [256, 510, 'Store', 'Shops', '#9976bb'],
    ]) {
      let a = coords.project([x, y]);
      pin(a, 'inspect:' + x + ',' + y, ic, title, color, 'minor', 36);
    }
  if (point) s += `<div class="drop" style="${loc(coords.project(point))}">${ico('MapPin')}</div>`;
  if (graphFocus && mapSpot === graphFocus.k) {
    const { k, i } = graphFocus,
      pt = coords.project(readingPoint(k, i));
    s += `<button class="measurementPin" data-act="readingDetail:${k},${i}" style="${loc(pt)}--scale:${reportInk(k)}">${readingLabel(i)} · ${measurement(k, graphs[k][i])}</button>`;
  }
  s += `<button class="position" data-act="myplace" aria-label="${T('My location', 'मेरा स्थान')}" style="${loc(coords.me)}"></button>`;
  pins.innerHTML = s + routeLabel();
  updateCue();
  if (slideSample && modal.hidden) seekAlert();
  if (miniKey) alignMini();
}
function updateCue() {
  let x = $('#cue');
  if (x) x.textContent = cue();
  let j = $('#turn');
  if (j) j.innerHTML = ico(arrowName());
  let length = $('#distance');
  if (length) length.textContent = distance() + ' m';
  let ar = $('.arpath');
  if (ar) ar.className.baseVal = 'arpath ' + arrowName();
}
let raf;
function redraw() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(draw);
}
function scale(f) {
  allowRecenter = false;
  zoom = Math.min(2.65, Math.max(0.69, zoom * f));
  redraw();
}
const fingers = new Map();
let span = 0,
  down,
  tapTimer,
  tapStamp = 0;

let traceDrag = false;
function nearPath(x, y) {
  const p = route ? path : previewPath;
  return !!p?.some((pt, i) => {
    if (!i) return false;
    const a = coords.project(p[i - 1]),
      b = coords.project(pt),
      dx = b.x - a.x,
      dy = b.y - a.y;
    const t = Math.min(
      1,
      Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)),
    );
    return Math.hypot(a.x + t * dx - x, a.y + t * dy - y) < 18;
  });
}
map.onpointerdown = (e) => {
  map.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  down = fingers.size === 1 ? [e.clientX, e.clientY] : null;
  span = 0;
  const r = map.getBoundingClientRect();
  traceDrag = !!down && nearPath(e.clientX - r.x, e.clientY - r.y);
};

map.onpointermove = (e) => {
  let p = fingers.get(e.pointerId);
  const r = map.getBoundingClientRect(),
    x = e.clientX - r.x,
    y = e.clientY - r.y;
  if (!p) {
    if (e.pointerType === 'mouse' && modal.hidden && nearPath(x, y)) {
      slideSample = { x, y };
      seekAlert();
    }
    return;
  }
  if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) return;
  down = null;
  allowRecenter = false;
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 1) {
    slideSample = { x, y };
    if (!traceDrag) {
      panX = Math.max(-350, Math.min(350, panX + e.clientX - p[0]));
      panY = Math.max(-500, Math.min(500, panY + e.clientY - p[1]));
    }
  } else {
    let [a, b] = fingers.values(),
      v = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (span) scale(v / span);
    span = v;
  }
  redraw();
};
function tapped(side, fn) {
  let now = performance.now();
  clearTimeout(tapTimer);
  if (live() && now - tapStamp < 305 && previousTime === side) {
    tapStamp = 0;
    allowRecenter = true;
    layout = layout === 'full' + side ? 'split' : 'full' + side;
    render();
    return;
  }
  tapStamp = now;
  previousTime = side;
  if (live()) tapTimer = setTimeout(fn, 308);
  else fn();
}
map.onpointerup = (e) => {
  if (down && fingers.size === 1 && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) {
    let r = map.getBoundingClientRect(),
      p = coords.world(e.clientX - r.x, e.clientY - r.y);
    tapped('map', () => {
      if (!mini.hidden) {
        hideMini();
        return;
      }
      const hit = visibleAlerts().find((k) => edgeDistance(p, p, k) <= 1.08);
      if (hit) showMini(hit);
      else if (live() && layout === 'split') {
        layout = 'fullmap';
        allowRecenter = true;
        render();
      } else inspect(p);
    });
  }
  down = null;
  fingers.delete(e.pointerId);
};
// A drag can begin on a pin too. Resolve taps only on release.
let fingerPin = null;
pins.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const rect = map.getBoundingClientRect();
  fingerPin = { x: e.clientX, y: e.clientY, id: e.pointerId, action: b.dataset.act, drag: false };
  pins.setPointerCapture(e.pointerId);
  traceDrag = nearPath(e.clientX - rect.x, e.clientY - rect.y);
});
pins.addEventListener('pointermove', (e) => {
  const f = fingerPin;
  if (!f || f.id !== e.pointerId) return;
  const dx = e.clientX - f.x,
    dy = e.clientY - f.y;
  if (!f.drag && Math.hypot(dx, dy) < 6) return;
  f.drag = true;
  f.x = e.clientX;
  f.y = e.clientY;
  if (!traceDrag) {
    allowRecenter = false;
    panX = Math.min(350, Math.max(-350, panX + dx));
    panY = Math.min(500, Math.max(-500, panY + dy));
  }
  const r = map.getBoundingClientRect();
  slideSample = { x: f.x - r.x, y: f.y - r.y };
  redraw();
});
pins.addEventListener('pointerup', (e) => {
  if (fingerPin && !fingerPin.drag && fingerPin.id === e.pointerId) {
    const action = fingerPin.action;
    if (live()) tapped('map', () => act(action));
    else act(action);
  }
  fingerPin = null;
});
pins.addEventListener('pointercancel', () => (fingerPin = null));
pins.addEventListener(
  'click',
  (e) => {
    if (e.detail) e.stopPropagation();
  },
  true,
);

map.onlostpointercapture = map.onpointercancel = (e) => {
  fingers.delete(e.pointerId);
  down = null;
};
map.onwheel = (e) => {
  e.preventDefault();
  scale(e.deltaY < 0 ? 1.16 : 0.86);
};
lens.addEventListener('pointerup', (e) => {
  if (e.target.closest('button')) return;
  tapped('cam', () => {
    if (layout === 'maps' || layout === 'fullmap') {
      layout = 'fullcam';
      render();
    }
  });
});
window.onresize = () => {
  redraw();
  drawTransect();
};
function inspect(pt) {
  if (!modal.hidden) dismiss();
  point = pt;
  place = nearestPlace(pt);
  streetExpanded = false;
  if (live()) {
    layout = 'fullmap';
    render();
  }
  panel('place');
  let q = coords.project(pt);
  let top = $('.panel').getBoundingClientRect().top - map.getBoundingClientRect().top;
  panY += Math.min(0, top - q.y - 50);
  panX += Math.max(-80, Math.min(80, map.clientWidth / 2 - q.x));
  draw();
}
const iconBtn = (id, icon, name, c = '') => R(id, icon, name, 'float ' + c);
function bar() {
  return `<div class="mapHeader"><div class="searchPill"><button data-act="search" aria-label="${T('Search here', 'यहाँ खोजें')}"><img src="mark.svg?v=6" width="25" height="28" alt=""><span class="searchLabel">${T('Search here', 'यहाँ खोजें')}</span><span class="searchLine"></span></button>${R('findVoice', 'Mic', T('Voice search', 'बोलकर खोजें'))}</div>${iconBtn('profile', 'UserRound', T('Profile', 'प्रोफ़ाइल'), 'profile')}</div>`;
}
function controls(compact = false) {
  return `<div class="controlset left">${iconBtn('alerts', 'Bell', T('Notifications', 'सूचनाएँ'), readAlerts ? '' : 'unread')}<button class="round float compass" data-act="compass" aria-label="Compass" style="--angle:${bearing ? '-22deg' : '0deg'}"><svg viewBox="0 0 26 26" width="28" height="28"><circle cx="13" cy="13" r="11" stroke="#d1d8df" stroke-width="1.4" fill="none"/><path d="M13 3L17 13H9Z" fill="#ea4144"/><path d="M13 23L9 13H17Z" fill="#677788"/></svg></button>${iconBtn('center', 'LocateFixed', T('Recenter', 'केंद्र में लाएँ'), 'locate')}</div>
 <div class="controlset right">${iconBtn('filters', 'SlidersHorizontal', T('Safety filters', 'सुरक्षा फ़िल्टर'), exclusions().length ? 'filtered' : '') + iconBtn('live', 'ScanLine', T('Live assistance', 'लाइव मदद'), 'scan') + (compact ? iconBtn('voice', pref.voice ? 'Volume2' : 'VolumeX', 'Voice guidance') : '')}</div>`;
}
function dock() {
  return (
    (previewPath
      ? `<div class="preRoute"><button data-act="place:${previewDest}"><b>${places[previewDest][0]}</b><small>${T('Route preview', 'पूर्वावलोकन')} · ${Math.ceil(proposedLength(previewPath) / modes[pref.mode][3])} min</small></button>${B('takePreview', T('Directions', 'रास्ता'), 'Navigation', 'primary') + R('clearPreview', 'X', T('Dismiss preview', 'बंद करें'))}</div>`
      : '') +
    `<div class="footdock"><nav>${B('evac', T('Evacuate', 'निकासी'), 'Siren', 'red') + B('contribute', T('Contribute', 'योगदान'), 'CirclePlus') + B(active() ? 'session' : 'casual', active() ? T('Sharing', 'चालू') : T('Share', 'साझा करें'), active() ? 'Radio' : 'Share2')}</nav></div>`
  );
}
const guidance = () =>
  `<div class="direction"><button id="turn" aria-label="Route steps" data-act="steps">${ico(arrowName())}</button><button class="turncopy" data-act="steps"><b id="cue">${cue()}</b><small>${destName()} · <span id="distance">${distance()} m</span></small></button>${R(live() ? 'mapback' : 'end', 'X', live() ? 'Show map only' : 'End route')}</div>`;
function helperBadge() {
  if (!active()) return '';
  return `<button class="connected" data-act="help">${ico(helperState ? 'HandHeart' : 'Radio')}<span><b>${esc(pref.contact)} · ${helperState ? T('Connected', 'कनेक्टेड') : T('Connecting…', 'जुड़ रहा है…')}</b><small>${helperState === 2 ? (helperJoined ? T('Meeting at Community Hall', 'कम्युनिटी हॉल में मिलें') : T('Meeting point received', 'मिलने की जगह मिली')) : T('Sharing preview', 'साझा करने का पूर्वावलोकन')}</small></span>${ico('MessageCircle')}</button>`;
}
function routeDock() {
  let top =
    active() || compactTools
      ? ''
      : emergency
        ? `<button class="nearby" data-act="place:${routePlace}">${ico('House')}<span>${destName()}<small>${T('Sample route', 'नमूना रास्ता')} · ${distance()} m</small></span>${ico('ChevronRight')}</button>`
        : '';
  if (emergency && (active() || compactTools))
    return `<div class="liveDock tight"><div class="quick">${R('situation', H()[1], haz()) + R('condition', 'HeartPulse', T('My condition', 'मेरी स्थिति')) + startShare() + R('contribute', 'CirclePlus', T('Contribute', 'योगदान')) + (active() ? R('help', 'MessageCircle', T('Helper messages', 'संदेश'), 'contactDot state' + helperState) : '')}</div></div>`;
  return `<div class="journey">${top}<div class="routebar">${emergency ? B('situation', haz(), H()[1]) : B('steps', mins() + T(' min', ' मिनट'), 'Route')}${emergency ? B('condition', T('Condition', 'स्थिति'), 'HeartPulse') : B('reroute', T('Reroute', 'मार्ग बदलें'), 'Waypoints')}${R('contribute', 'CirclePlus', 'Contribute')}</div>${emergency ? startShare() : B('evac', T('Evacuate', 'निकासी'), 'Siren', 'red')}</div>`;
}
function render() {
  app.dataset.rescue = String(emergency);
  app.dataset.small = String(active() || compactTools);
  if (live() && expanded()) hideMini();

  document.documentElement.lang = pref.lang;
  let inLive = live();
  lens.hidden = !inLive;
  app.dataset.mode = inLive ? layout : 'map';
  shell.className = view;
  if (inLive) {
    shell.innerHTML = cameraUI();
    liveOverlays();
  } else {
    shell.innerHTML =
      (route ? guidance() : bar()) + controls(route) + (route ? routeDock() : dock());
    $('#sight').replaceChildren();
    $('#vision').replaceChildren();
  }
  draw();
}
function swap() {
  allowRecenter = true;
  layout =
    layout === 'fullcam'
      ? 'fullmap'
      : layout === 'fullmap'
        ? 'fullcam'
        : layout === 'maps'
          ? 'split'
          : 'fullmap';
  render();
}
const ARpath = `<svg class="arpath" viewBox="0 0 240 210" aria-hidden="true"><g fill="#418cff" stroke="#fff" stroke-width="4" stroke-linejoin="round"><path opacity=".92" d="M120 191L36 206L7 181L120 137L233 181L204 206Z"/><path d="M120 125L60 139L42 119L120 86L198 119L180 139Z"/><path d="M120 72L79 81L65 66L120 37L175 66L161 81Z"/></g></svg>`;
function cameraUI() {
  return (
    guidance() +
    `<div class="camleft">${iconBtn('alerts', 'Bell', 'Notifications', readAlerts ? '' : 'unread') + iconBtn('setupCam', stream ? 'Video' : 'Camera', stream ? 'Stop camera' : 'Camera source') + iconBtn('commands', 'Mic', 'Voice commands')}</div>
 <div class="camright">${iconBtn('situation', 'Layers', 'Hazard overlays') + iconBtn('voice', pref.voice ? 'Volume2' : 'VolumeX', 'Voice guidance') + iconBtn('condition', 'HeartPulse', 'My condition')}</div>
 <div class="seam">${R('swap', 'ArrowUpDown', T('Swap camera and map', 'दृश्य बदलें')) + R('grow', expanded() ? 'PanelsTopLeft' : 'Maximize2', expanded() ? T('Restore split view', 'दोनों देखें') : T('Enlarge camera', 'कैमरा बड़ा करें'))}</div>
 ${expanded() ? `<button class="swapPip" data-act="swap" aria-label="${layout === 'fullcam' ? T('Enlarge map', 'नक्शा बड़ा करें') : T('Enlarge camera', 'कैमरा बड़ा करें')}">${ico('Maximize2')}</button>` : ''}
 <div class="liveDock ${active() || compactTools ? 'tight' : ''}"><div class="quick">${R('contribute', 'CirclePlus', T('Contribute', 'योगदान')) + startShare() + (active() ? R('help', helperState === 2 ? 'MessageCircleMore' : 'HandHeart', T('Helper messages', 'सहायता के संदेश'), 'contactDot state' + helperState) : '') + R('reroute', 'Waypoints', T('Reroute', 'मार्ग बदलें'))}</div></div>`
  );
}
function liveOverlays() {
  const keys = [
    kind,
    ...mapLayers().filter((k) => k !== kind && k !== 'traffic'),
    'animal',
    'pothole',
    'smoke',
  ];
  const shown = [...new Set(keys)].slice(
    0,
    layout === 'fullcam' ? 3 : layout === 'maps' || layout === 'fullmap' ? 1 : 3,
  );
  $('#sight').innerHTML =
    ARpath +
    (recType === 'session' && recording ? '<span class="recording">● REC</span>' : '') +
    `<div class="sceneTag">${stream ? T('Camera · Sample route', 'कैमरा · नमूना मार्ग') : T('Sample AR', 'नमूना दृश्य')}</div>` +
    (stream
      ? `<button class="routeAlert" data-act="report">${ico(H()[1])}${haz()} · ${H()[3]}</button>`
      : shown
          .map(
            (k, j) =>
              `<button class="arbox ar${j} hazard-${k}" style="--edge:${riskColor(level(k))}" data-act="alert:${k}"><span>${ico(threats[k][1])}${trKey(k)}</span></button>`,
          )
          .join(''));
}
function openLive() {
  prior = view;
  if (!route) {
    origin = [0, 0];
    place = routePlace = 'school';
    target = routeTarget = null;
    path = routeTo(landmarks.school);
    if (!path) return noWay();
    route = true;
    progress = 0;
    routeSec = 0;
    resetMap();
  }
  go('live');
  speak(cue());
  if (pref.camera) camera();
}

const graphs = {
  water: [6, 12, 18, 11, 4],
  flood: [12, 25, 42, 31, 16],
  safety: [1, 0, 3, 1, 2],
  manhole: [0, 0, 1.4, 0, 0],
  pothole: [0, 4, 11, 6, 0],
  traffic: [2, 4, 6, 5, 3],
  animal: [0, 1, 1, 0, 0],
  dust: [150, 110, 90, 110, 140],
  fire: [22, 45, 80, 58, 32],
  smoke: [60, 80, 120, 100, 50],
  wind: [32, 41, 54, 49, 28],
  storm: [4, 3, 2, 3, 4],
  quake: [0, 1, 2, 1, 1],
  rockfall: [5, 20, 35, 8, 1],
  fog: [84, 71, 65, 97, 105],
  closure: [5, 20, 70, 26, 8],
};
let gIndex = 2,
  graphKind = 'water',
  gallery = null;

const reverseMeasure = (k) => ['fog', 'dust', 'storm'].includes(k);
function magnitude(k, v) {
  const set = graphs[k],
    cap = Math.max(...set);
  return reverseMeasure(k) ? Math.min(...set) / Math.max(0.01, v) : v / cap;
}
function measurement(k, v) {
  const unit = {
    manhole: ' m',
    pothole: ' cm',
    water: ' cm',
    flood: ' cm',
    traffic: ' min',
    dust: ' m',
    fire: ' m',
    smoke: ' m',
    closure: ' m',
    storm: ' km',
    rockfall: ' m',
    fog: ' m',
    wind: ' km/h',
  }[k];
  return unit ? v + unit : String(v);
}
const readingPoint = (k, i) => [points[k][0] + (i - 2) * 25, points[k][1]];
function readingLabel(i) {
  if (i === 2) return T('At pin', 'पिन पर');
  return (
    Math.abs(i - 2) * 40 + T(' m ', ' मी ') + (i < 2 ? T('west', 'पश्चिम') : T('east', 'पूर्व'))
  );
}
function snapGraph(k = 'water') {
  const vals = graphs[k],
    cap = Math.max(...vals),
    ink = reportInk(k),
    title = threats[k][9];
  const guide =
    {
      water: T('Darker blue means deeper water.', 'गहरा नीला रंग अधिक गहराई दिखाता है।'),
      flood: T('Darker blue means deeper water.', 'गहरा नीला रंग अधिक गहराई दिखाता है।'),
      manhole: T('Darker red means a deeper opening.', 'गहरा लाल रंग अधिक गहराई दिखाता है।'),
      pothole: T('Darker orange means a deeper pothole.', 'गहरा नारंगी रंग अधिक गहराई दिखाता है।'),
      fog: T('Darker areas have lower visibility.', 'गहरे रंग में दृश्यता कम है।'),
      dust: T('Darker areas have lower visibility.', 'गहरे रंग में दृश्यता कम है।'),
      storm: T('Darker areas are closer to the storm.', 'गहरे रंग वाले स्थान तूफ़ान के करीब हैं।'),
    }[k] || T('Darker areas show higher readings.', 'गहरा रंग अधिक मान दिखाता है।');
  return `<section class="profilePlot" style="--scale:${ink}" aria-label="${title}">
 <div class="chartTitle"><span>${ico(threats[k][1])}</span><div><b>${title}</b><small>${threats[k][5]} · ${T('Sample data', 'नमूना डेटा')}</small></div></div>
 <div class="sliceMap"><canvas id="stripMap" aria-hidden="true"></canvas><div class="sampleTransect"></div>${vals.map((v, i) => `<button class="sampleDot" style="left:${12 + 19 * i}%;--swatch:${reportShade(ink, magnitude(k, v))}" data-act="sample:${k},${i}" aria-label="${readingLabel(i)} · ${measurement(k, v)}" aria-pressed="${i === gIndex}"><i></i>${i === gIndex ? `<b>${measurement(k, v)}</b>` : ''}</button>`).join('')}<span class="west">W</span><span class="east">E</span></div>
 <div class="measurements">${vals.map((v, i) => `<button class="reading" data-act="bar:${k},${i}" aria-pressed="${gIndex === i}" aria-label="${readingLabel(i)} · ${measurement(k, v)}"><span>${i === 2 ? ico('MapPin') : ''}${readingLabel(i)}</span><span class="meter"><i style="width:${(100 * v) / cap}%;background:${reportShade(ink, magnitude(k, v))}"></i></span><b>${measurement(k, v)}</b></button>`).join('')}</div>
 <div class="scaleKey"><i></i><small>${guide}</small></div>
 <button class="viewSample" data-act="readingMap:${k},${gIndex}">${ico('MapPinned')}${T('View selected point on map', 'चुना बिंदु नक्शे पर देखें')}${ico('ChevronRight')}</button></section>`;
}
function drawTransect() {
  const c = $('#stripMap');
  if (!c) return;
  const k = c.parentNode.querySelector('.sampleDot').dataset.act.split(':')[1].split(',')[0];
  const [x, y] = points[k],
    w = c.clientWidth,
    h = c.clientHeight,
    scale = 3.04;
  // Five stations are 25 diagram units (40 m) apart, from west to east.
  drawCity(c, {
    zoom: scale,
    tiny: true,
    panX: (200 - x) * (w / 400) * scale,
    panY: (462 - y) * 0.62 * scale + h * 0.06,
    areas: [
      {
        id: k,
        pt: points[k],
        size: reportSize[k],
        color: reportInk(k),
        values: graphs[k],
        inverse: reverseMeasure(k),
      },
    ],
  });
}
function locateReading(k, i) {
  kind = k;
  gIndex = i;
  mapSpot = k;
  graphFocus = { k, i };
  if (live()) layout = 'fullmap';
  closePanel();
  resetMap();
  allowRecenter = false;
  zoom = 1.8;
  draw();
  const q = coords.project(readingPoint(k, i));
  panX += map.clientWidth / 2 - q.x;
  panY += map.clientHeight * 0.48 - q.y;
  draw();
}

function galleryCard(i, name, address, imgs = [10, 14]) {
  let list = [...new Set([i, ...imgs])];
  return `<div class="carousel">${list.map((num, j) => `<button class="picture" data-act="photo:${num}" style="background-image:url('place${num}.jpg')"><span>${j + 1} / ${list.length}</span></button>`).join('')}</div><div class="headline"><span><h3>${esc(name)}</h3><small>${ico('MapPin')}${esc(address)}</small></span>${R('save', 'Heart', 'Save place', pref.saved.includes(place) ? 'hearted' : '')}</div>`;
}
function proposedLength(v) {
  return Math.max(
    10,
    Math.round(v.slice(1).reduce((a, b, i) => a + delta(b, v[i]), 0) * 0.16) * 10,
  );
}

function vehicles(selected = draft.mode) {
  return `<div class="modeSelect"><div class="between"><h3>${T('Travel mode', 'यात्रा का साधन')}</h3><small>${T(modes[selected][0], modes[selected][2])}</small></div><div class="modes" role="group" aria-label="${T('Travel mode', 'यात्रा का साधन')}">${Object.entries(
    modes,
  )
    .map(
      ([k, [name, ic, local]]) =>
        `<button class="round ${selected === k ? 'picked' : ''}" aria-label="${T(name, local)}" title="${T(name, local)}" aria-pressed="${selected === k}" data-act="mode:${k}">${ico(k === 'motorbike' ? 'Motorbike' : ic)}</button>`,
    )
    .join('')}</div></div>`;
}

function incidents() {
  let list = [
    ['Road closure', 'Work near the main entrance', '2 days ago'],
    ['Theft reported', 'A bicycle was reported missing by the gate.', '8 days ago'],
    ['Street lighting', 'Street lights were reported out on the west footpath.', '19 days ago'],
  ];
  return (
    list
      .slice(0, P()[10])
      .map(
        ([title, desc, time], i) =>
          `<details><summary>${ico(['Construction', 'ShieldAlert', 'Lightbulb'][i])}<span>${title}<small>${time} · ${35 + i * 23} m</small></span>${ico('ChevronDown')}</summary><p>${desc}</p></details>`,
      )
      .join('') +
    note(T('Sample reports within 100 m. No official crime data.', '100 मीटर में नमूना रिपोर्ट।'))
  );
}
function activity(p, summaryOnly = false) {
  const hours = [0, 3, 6, 9, 12, 15, 18, 21],
    flow = [0.03, 0.02, 0.17, 0.46, 0.76, 0.55, 0.9, 0.35],
    i = Math.floor(new Date().getHours() / 3),
    current = Math.max(0, Math.min(7, i));
  const curve = flow.map((v, j) => Math.round((v * 0.8 + 0.07) * Math.min(100, 36 + p[11] * 5)));
  const summary =
    curve[current] > 62
      ? T('Busy', 'व्यस्त')
      : curve[current] > 24
        ? T('Moderate', 'सामान्य')
        : T('Quiet', 'शांत');
  if (summaryOnly) return summary;
  const shops = [
    'Corner store',
    'Pharmacy',
    'Bookshop',
    'Food market',
    'Grocer',
    'Bakery',
    'Flower shop',
    'Market kiosk',
    'Tea stall',
    'Fruit stall',
    'Hardware',
    'News stand',
  ].slice(0, p[11]);
  const listings = shops.map((n, i) => [
    n,
    [7, 0, 10, 8, 7, 6, 8, 9, 6, 8, 10, 7][i],
    [22, 24, 19, 21, 23, 19, 18, 21, 20, 20, 19, 18][i],
  ]);
  return {
    summary,
    html:
      photo(p[4], p[0], T('Typical daily activity', 'आम गतिविधि')) +
      `<div class="plot"><div class="plotHead"><b>${T('Footfall now', 'अभी की भीड़')}</b><strong>${summary}</strong></div><div class="bars crowd">${curve.map((v, j) => `<div class="${j === current ? 'now' : ''}"><i style="height:${v * 0.65}px"></i><small>${hours[j]}</small></div>`).join('')}</div><small>${T('Typical footfall · Local time', 'प्रति घंटा अनुमान')}</small></div>` +
      `<h3>${T('Opening hours', 'खुलने का समय')}</h3>` +
      listings
        .map(([name, open, end], i) => {
          const hr = new Date().getHours(),
            yes = hr >= open && hr < end;
          return info(
            name + ' · ' + (40 + 25 * i) + ' m',
            end === 24
              ? T('Open 24 hours', '24 घंटे खुला')
              : yes
                ? T('Open until ', 'खुला है ') + end + ':00'
                : T('Closed · Opens ', 'बंद है · खुलेगा ') + String(open).padStart(2, '0') + ':00',
          );
        })
        .join('') +
      note(
        T('Sample hours and typical footfall. Confirm with the venue.', 'समय और भीड़ के नमूने।'),
      ),
  };
}
function safetyRecords() {
  const p = P();
  return (
    `<div class="metricGrid">${[
      [
        'structure',
        'Building2',
        T('Building age', 'भवन की उम्र'),
        p[5] ? 2026 - p[5] + T(' years', ' साल') : '—',
      ],
      ['structure', 'Hammer', T('Renovated', 'मरम्मत'), p[6] || '—'],
      ['incidents', 'ShieldAlert', T('Incidents', 'घटनाएँ'), p[10] + T(' in 30 days', ' / 30 दिन')],
      ['exposure', 'Waves', T('Flood exposure', 'बाढ़ का खतरा'), p[9]],
      ['access', 'Accessibility', T('Entrance', 'प्रवेश'), p[7]],
      ['shops', 'UsersRound', T('Footfall now', 'अभी की भीड़'), activity(p, true)],
    ]
      .map(
        ([id, ic, k, v]) =>
          `<button data-act="${id}">${ico(ic)}<small>${k}</small><b>${esc(v)}</b>${ico('ChevronRight')}</button>`,
      )
      .join('')}</div>` +
    row('incidents', 'History', T('Last reported incident', 'पिछली घटना'), p[8]) +
    note(
      T(
        'Illustrative area records. Building condition is unverified.',
        'नमूना रिकॉर्ड। भवन की स्थिति अपुष्ट है।',
      ),
    )
  );
}
function riskRow(pt) {
  const r = siteRisk(pt);
  return `<div class="riskRow" style="--tone:${riskColor(r)}">${ico(r === 'low' ? 'ShieldCheck' : 'ShieldAlert')}<b>${rating(r)}</b><small>${T('Based on sample reports', 'नमूना रिपोर्ट')}</small></div>`;
}
function cardActions() {
  return `<div class="actionStrip">${R('review', 'MessageSquarePlus', T('Add review', 'समीक्षा')) + B('directions', T('Directions', 'रास्ता'), 'Navigation', 'primary') + R('rerouteHere', 'Waypoints', T('Reroute around here', 'मार्ग बदलें'), 'avoid')}</div>`;
}
function placeCard() {
  let p = P(),
    near = !!point,
    txt = near ? area(point) : p[0],
    sub = near ? T('Nearest record · ', 'निकटतम · ') + p[0] : p[1];
  const list = allFilters.filter(
    (k) => delta(points[k], point || pointOf(...landmarks[place])) < 105,
  );
  graphKind = list.find((k) => ['flood', 'water'].includes(k)) || list[0] || 'water';
  return (
    galleryCard(near ? 10 : p[4], txt, sub, [p[4], 14, 16]) +
    riskRow(point || pointOf(...landmarks[place])) +
    cardActions() +
    (route
      ? B(
          'fromHere',
          T('Start here for ', 'यहाँ से ') + (target ? area(target) : places[routePlace][0]),
          'Route',
          'fromHere',
        )
      : '') +
    (near
      ? note(
          T(
            'The pin is unverified. These records describe the closest listed place.',
            'जानकारी निकटतम स्थान की है।',
          ),
        )
      : '') +
    `<h3>${T('Area safety', 'क्षेत्र की सुरक्षा')}</h3>` +
    safetyRecords() +
    snapGraph(graphKind) +
    B(
      'rerouteHere',
      T('Reroute around this point', 'इस जगह से रास्ता बदलें'),
      'Waypoints',
      'primary',
    ) +
    (list.length
      ? `<h3>${T('Around this point', 'आस-पास')}</h3>` + list.map((k) => alertCard(k)).join('')
      : '') +
    myReports(place) +
    B('review', T('Add photos or a review', 'फ़ोटो या समीक्षा जोड़ें'), 'Camera')
  );
}
function hazardCard() {
  const h = H();
  return (
    galleryCard(h[8], haz() + ' · ' + reading(kind), h[5] + ' · ' + T('3 min ago', '3 मिनट पहले')) +
    `<div class="callout">${ico(h[1])}<span><b>${T(h[4], h[2])}</b><small>${T(h[6], h[7])}</small></span></div>` +
    pair(
      B('showmap', T('On map', 'नक्शा'), 'MapPin'),
      B('reroute', T('Reroute', 'मार्ग बदलें'), 'Waypoints', 'primary'),
    ) +
    snapGraph(kind) +
    pathInfo(kind) +
    row(
      'incidents',
      'ShieldAlert',
      P()[10] + T(' incidents in 30 days', ' / 30 दिन'),
      P()[0] + ' · 100 m',
    ) +
    row('areaInfo', 'MapPinned', T('Area details', 'क्षेत्र की जानकारी'), P()[0]) +
    row('prepare', 'BookOpen', T('Prepare', 'तैयारी')) +
    note(
      T(
        'Illustrative reports and area photos. Conditions are unverified.',
        'नमूना रिपोर्ट और चित्र।',
      ),
    )
  );
}
function alertCard(k, compact = false) {
  let h = threats[k];
  return `<button class="alert ${compact ? 'compact' : ''}" data-act="alert:${k}"><img src="place${h[8]}.jpg" alt=""><span><small>${ico(h[1])}${trKey(k)} · ${h[3]}</small><b>${h[5]}</b><em>${T(h[4], h[2])} · ${T('3 min ago', '3 मिनट पहले')}</em></span>${ico('ChevronRight')}</button>`;
}
const pop = $('#alertsPop');
function hideAlert() {
  clearTimeout(noteClock);
  pop.hidden = true;
  pop.style.transform = '';
  pop.style.opacity = '';
  pop.innerHTML = '';
}
function announce(k, s = '') {
  if (!pref.alerts || !modal.hidden || miniKey) return;
  hideAlert();
  pop.hidden = false;
  pop.innerHTML =
    (k === 'help'
      ? `<button class="alert" data-act="help">${ico('HandHeart')}<span><small>${esc(pref.contact)} · ${T('Preview', 'पूर्वावलोकन')}</small><b>${esc(s)}</b><em>${T('Open meeting point', 'मिलने की जगह देखें')}</em></span></button>`
      : alertCard(k, true)) + R('dismissAlert', 'X', 'Dismiss notification');
  if (k !== 'help' && (!route || pathAlerts(coords?.leg?.next || path).includes(k))) {
    if (!route)
      pop.querySelector('em').textContent =
        T('Sample route to ', 'नमूना रास्ता · ') + places[sampleGoal(k)][0];
    else {
      const left = distanceToAlert(k, coords?.leg?.next || path);
      pop.querySelector('small').innerHTML =
        ico(threats[k][1]) +
        trKey(k) +
        ' · ' +
        (['dust', 'fog'].includes(k) ? T('Visibility ', 'दृश्यता ') + threats[k][3] : reading(k));
      pop.querySelector('em').textContent =
        left > 0
          ? left + T(' m ahead · ', ' मीटर आगे · ') + T('On your route', 'आपके रास्ते पर')
          : T('On your route', 'आपके रास्ते पर');
    }
    pop.innerHTML += `<div class="suggest">${B('ignoreRoute', T('Ignore', 'छोड़ें')) + B('detour:' + k, T('Reroute', 'मार्ग बदलें'), 'Waypoints', 'primary')}</div>`;
  }

  readAlerts = false;
  $('.unread') || document.querySelector('[data-act="alerts"]')?.classList.add('unread');
  noteClock = setTimeout(hideAlert, 8200);
}
let swipe = null,
  prevent = false;
pop.onpointerdown = (e) => {
  swipe = [e.clientX, e.clientY];
  prevent = false;
};
pop.onpointermove = (e) => {
  if (!swipe) return;
  let dx = e.clientX - swipe[0],
    dy = e.clientY - swipe[1];
  if (Math.abs(dx) + Math.abs(dy) > 10) {
    prevent = true;
    pop.setPointerCapture(e.pointerId);
    pop.style.transform = 'translate(' + dx + 'px,' + Math.min(0, dy) + 'px)';
    pop.style.opacity = Math.max(0.2, 1 - Math.abs(dx) / 220);
  }
};
pop.onpointerup = (e) => {
  if (swipe && (Math.abs(e.clientX - swipe[0]) > 50 || e.clientY - swipe[1] < -35)) hideAlert();
  swipe = null;
  pop.style.transform = '';
  pop.style.opacity = '';
};
pop.addEventListener(
  'click',
  (e) => {
    if (prevent) {
      e.stopPropagation();
      prevent = false;
    }
  },
  true,
);
function filters() {
  return `${
    tripAvoid.some((k) => draft.avoid.includes(k))
      ? `<div class="tripNotice">${ico('Waypoints')}<span><b>${T('Avoided on this route', 'इस यात्रा में बचाव')}</b><small>${tripAvoid
          .filter((k) => draft.avoid.includes(k))
          .map(trKey)
          .join(' · ')}</small></span></div>`
      : ''
  }<h3>${T('Map type', 'नक्शा')}</h3><div class="types">${[
    ['plan', 'Standard', 'सामान्य'],
    ['sat', 'Satellite', 'उपग्रह'],
    ['tilt', '3D', '3D'],
  ]
    .map(
      ([v, t, u]) =>
        `<button data-act="dim:${v}" class="${draft.style === v ? 'picked' : ''}"><canvas id="${v}"></canvas>${T(t, u)}</button>`,
    )
    .join('')}</div>
 ${vehicles()}<h3>${T('Route preference', 'रास्ते की पसंद')}</h3><div class="choices">${[
   ['balanced', 'Balanced', 'संतुलित'],
   ['short', 'Shortest', 'छोटा'],
   ['avoid', 'Fewer risks', 'खतरा टालें'],
 ]
   .map(([k, n, t]) => B('policy:' + k, T(n, t), '', draft.policy === k ? 'picked' : ''))
   .join('')}</div>
 <div class="between"><h3>${T('Avoid on my route', 'रास्ते में इनसे बचें')}</h3>${B('resetFilters', T('Reset', 'रीसेट'), '', 'text')}</div>
 <small>${T('Skip streets with these hazards, even on the shortest route.', 'चुने हुए खतरे हर रास्ते से हटेंगे।')}</small>
 <div class="layers">${allFilters.map((k) => B('layer:' + k, trKey(k), threats[k][1], draft.avoid.includes(k) ? 'picked' : '')).join('')}</div>
 <details class="visibility"><summary>${T('Visible map layers', 'मानचित्र पर दिखाएँ')}</summary><div class="layers">${allFilters.map((k) => B('visible:' + k, trKey(k), threats[k][1], draft.layers.includes(k) || draft.avoid.includes(k) ? 'picked' : '')).join('')}</div></details>
 ${note(T('Floods, blockages, fires, debris and open manholes are always excluded. The map and reports are illustrative.', 'बाढ़, अवरोध, आग, मलबा और खुले मैनहोल हमेशा हटेंगे।'))}
 <div class="actionStrip">${B('apply', T('Apply filters', 'लागू करें'), 'Check', 'primary')}</div>`;
}
function entryHistory() {
  return (
    (active() ? helperBadge() : '') +
    activeSteps.slice(0, 3).map(note).join('') +
    [...new Set([kind, ...visibleAlerts(), ...allFilters])].map((k) => alertCard(k)).join('')
  );
}

const signal = () =>
  active() ? T('Sharing preview', 'साझा पूर्वावलोकन') : T('Not sharing', 'साझा नहीं');
const videos = new Map();
function mediaStore(id, value) {
  return new Promise((resolve, reject) => {
    let open = indexedDB.open('FlarePoint-media', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('media');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      let db = open.result,
        tx = db.transaction('media', value ? 'readwrite' : 'readonly'),
        q = value ? tx.objectStore('media').put(value, id) : tx.objectStore('media').get(id);
      tx.oncomplete = () => {
        db.close();
        resolve(q.result);
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}
function localURL(file) {
  if (!file) return '';
  if (!videos.has(file)) videos.set(file, URL.createObjectURL(file));
  return videos.get(file);
}
function mediaBlock(file) {
  return !file
    ? ''
    : file.type.startsWith('video')
      ? `<video class="attachment" controls playsinline src="${localURL(file)}"></video>`
      : `<img class="attachment" alt="Contribution" src="${localURL(file)}">`;
}
function myReports(filter) {
  return pref.reviews
    .map((r, i) =>
      filter && r.id !== filter
        ? ''
        : `<button class="alert" data-act="myreport:${i}"><img src="${r.image?.startsWith('data:image/') ? r.image : 'place' + (places[r.id]?.[4] || 10) + '.jpg'}" alt=""><span><b>${esc(r.kind ? trKey(r.kind) : r.rating)}</b><small>${esc(r.text.slice(0, 48))}</small><em>${esc(r.pt ? area(r.pt) : places[r.id]?.[0])} · ${r.score || '–'}/5</em></span>${ico('ChevronRight')}</button>`,
    )
    .join('');
}
function beginReview(k = 'pothole', pt = null) {
  reportKind = k;
  reportPoint = pt || point || coords?.leg?.me || pointOf(0, 0);
  reportMedia = null;
  reportText = '';
  score = 4;
  storedLoc = null;
  panel('review');
}
function reviewForm() {
  return `<div class="row sourceLine">${ico('MapPin')}<span><b>${area(reportPoint)}</b><small id="fix">${storedLoc ? esc(storedLoc) : T('Map position · Sample location', 'नमूना स्थान')}</small></span>${R('locReport', 'LocateFixed', 'Attach GPS location')}</div>
 <div class="layers">${['pothole', 'water', 'animal', 'smoke', 'safety', 'dust'].map((k) => B('pickReport:' + k, trKey(k), threats[k][1], reportKind === k ? 'picked' : '')).join('')}</div>
 <label>${T('Your observation', 'टिप्पणी')}<textarea id="message" rows="2" maxlength="400" placeholder="${T('What did you see?', 'क्या देखा?')}">${esc(reportText)}</textarea></label>
 <div class="between"><b>${T('Area rating', 'रेटिंग')}</b><div class="stars">${[1, 2, 3, 4, 5].map((n) => R('score:' + n, 'Star', n + ' stars', score >= n ? 'gold' : '')).join('')}</div></div>
 <div id="attachment">${mediaBlock(reportMedia)}</div>
 <label class="upload">${ico('ImagePlus')}${T('Attach photo or video', 'फोटो या वीडियो')}<input id="upload" type="file" accept="image/*,video/*"></label>
 ${pair(B('capture', T('Record', 'रिकॉर्ड'), 'Video'), B('dash', T('Dashcam', 'डैशकैम'), 'CarFront'))}
 ${note(T('This preview saves reports and media locally. No public upload.', 'रिपोर्ट और मीडिया इसी डिवाइस पर सहेजे जाते हैं।'))}
 <div class="actionStrip">${B('preview', T('Review report', 'रिपोर्ट देखें'), 'Check', 'primary')}</div>`;
}
function sourcesUI() {
  return (
    note(
      T(
        'Select a camera that your browser can access, import a clip or explore the connection preview.',
        'उपलब्ध कैमरा चुनें या वीडियो जोड़ें।',
      ),
    ) +
    row(
      'deviceList',
      'Camera',
      T('Device cameras', 'डिवाइस के कैमरे'),
      T('Phone or connected camera', 'फ़ोन या कनेक्टेड कैमरा'),
    ) +
    row(
      'pair:wifi',
      'Wifi',
      T('Wi-Fi dashcam', 'वाई-फ़ाई डैशकैम'),
      T('Pairing preview', 'पूर्वावलोकन'),
    ) +
    row(
      'pair:bt',
      'Bluetooth',
      T('Bluetooth dashcam', 'ब्लूटूथ डैशकैम'),
      T('Pairing preview', 'पूर्वावलोकन'),
    ) +
    `<label class="upload">${ico('Film')}${T('Import dashcam clip', 'वीडियो जोड़ें')}<input type="file" id="dashFile" accept="video/*"></label>` +
    (sourceType ? B('unpair', T('Disconnect', 'डिस्कनेक्ट'), 'Unplug') : '')
  );
}
let visionPromise,
  job = 0,
  frameCheck = 0,
  latestBoxes = [];
function script(path) {
  return new Promise((resolve, reject) => {
    let s = document.createElement('script');
    s.src = path;
    s.onload = resolve;
    s.onerror = reject;
    document.head.append(s);
  });
}
function detector() {
  if (!visionPromise)
    visionPromise = (async () => {
      if (!window.tf) await script('vision/tf.min.js');
      if (!window.cocoSsd) await script('vision/coco-ssd.min.js');
      await tf.ready();
      return cocoSsd.load({ modelUrl: new URL('vision/model.json', document.baseURI).href });
    })().catch((e) => {
      visionPromise = null;
      throw e;
    });
  return visionPromise;
}
const animals = [
  'cat',
  'dog',
  'bird',
  'horse',
  'sheep',
  'cow',
  'elephant',
  'bear',
  'zebra',
  'giraffe',
];
async function detectObjects(v) {
  let token = ++job;
  latestBoxes = [];
  try {
    let model = await detector();
    const tick = async () => {
      if (!stream || token !== job || !v.isConnected || document.hidden) return;
      if (v.readyState < 2 || !v.videoWidth) {
        frameCheck = setTimeout(tick, 380);
        return;
      }
      try {
        let detections = await model.detect(v, 8, 0.58);
        if (token !== job) return;
        let z = v === video ? $('#vision') : $('#captureMarks');
        if (!z) return;
        let k = Math.max(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight),
          ox = (v.videoWidth * k - v.clientWidth) / 2,
          oy = (v.videoHeight * k - v.clientHeight) / 2;
        latestBoxes = detections.filter(
          (o) =>
            animals.includes(o.class) ||
            ['car', 'truck', 'bus', 'motorcycle', 'bicycle', 'traffic light', 'stop sign'].includes(
              o.class,
            ),
        );
        z.innerHTML = latestBoxes
          .map((o) => {
            let [a, b, w, h] = o.bbox,
              x = Math.max(0, a * k - ox),
              y = Math.max(22, b * k - oy),
              ww = Math.min(v.clientWidth, (a + w) * k - ox) - x,
              hh = Math.min(v.clientHeight, (b + h) * k - oy) - y;
            if (ww < 24 || hh < 18) return '';
            return `<button class="detect" data-act="object:${animals.includes(o.class) ? 'animal' : 'traffic'}" style="left:${x}px;top:${y}px;width:${ww}px;height:${hh}px"><span>${esc(o.class)} · ${Math.floor(o.score * 100)}%</span></button>`;
          })
          .join('');
        if ($('#modelStatus'))
          $('#modelStatus').textContent = latestBoxes.length
            ? T('In frame · ', 'दृश्य · ') + latestBoxes.map((o) => o.class).join(', ')
            : T('Watching for vehicles and animals', 'वाहन और पशु पहचान');
      } catch {
        if (token === job && $('#modelStatus'))
          $('#modelStatus').textContent = T('Camera only', 'केवल कैमरा');
      }
      if (token === job) frameCheck = setTimeout(tick, 520);
    };
    tick();
  } catch {
    if (stream && token === job)
      toast(
        T('Object detection unavailable. Camera is still on.', 'पहचान उपलब्ध नहीं। कैमरा चालू है।'),
      );
  }
}
function stop() {
  if (recording?.state === 'recording') finishClip(true);
  request++;
  job++;
  clearTimeout(frameCheck);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  video.hidden = true;
  $('#vision').innerHTML = '';
  window.speechSynthesis?.cancel();
  rec?.abort();
}
async function camera(cap = false) {
  const el = cap ? $('#capVideo') : video;
  if (!el) return;
  if (sourceType === 'preview' && cap) {
    $('#modelStatus').textContent = T(
      'Dashcam preview · Import a clip for actual footage',
      'डैशकैम नमूना · वीडियो जोड़ें',
    );
    $('#recordBtn').textContent = T('Import clip', 'वीडियो जोड़ें');
    $('#recordBtn').dataset.act = 'dash';
    $('#captureMarks').innerHTML =
      '<button class="sampleSpot" data-act="markPothole">' +
      ico('CircleDotDashed') +
      T('Pothole · Sample', 'गड्ढा · नमूना') +
      '</button>';
    return;
  }
  const token = ++request;
  try {
    let v =
      stream ||
      (await navigator.mediaDevices.getUserMedia({
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : { facingMode: { ideal: 'environment' }, width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      }));
    if (token !== request || (!cap && !live()) || !el.isConnected) {
      v.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = v;
    el.srcObject = v;
    el.hidden = false;
    await el.play();
    if (cap) {
      $('#modelStatus').textContent = T('Loading on-device detection…', 'पहचान शुरू हो रही है…');
    } else render();
    detectObjects(el);
    if (active() && pref.media && !recording && !sessionClip && !cap) startClip('session');
  } catch (e) {
    if (token !== request) return;
    stop();
    if (cap && $('#modelStatus'))
      $('#modelStatus').textContent = T('Photo or video import available', 'फ़ाइल आयात उपलब्ध');
    else if (live()) render();
    toast(T('No camera access. Showing a sample street.', 'कैमरा उपलब्ध नहीं।'));
  }
}
function startClip(type) {
  if (!stream || !window.MediaRecorder)
    return toast(T('Use a camera or import a video.', 'कैमरा या वीडियो चुनें।'));
  if (recording && recording.state === 'recording') return finishClip();
  try {
    let chunks = [],
      m = new MediaRecorder(stream);
    recording = m;
    recType = type;
    const isSession = type === 'session';
    m.ondataavailable = (e) => {
      if (e.data?.size) chunks.push(e.data);
    };
    m.onstop = () => {
      if (recording === m) {
        recording = null;
        recType = '';
      }
      if (!chunks.length) return;
      let file = new Blob(chunks, { type: m.mimeType || 'video/webm' });
      if (isSession) {
        if (active()) {
          sessionClip = file;
          if (modalTop() === 'help' || modalTop() === 'session') panel(modalTop());
          if (live()) render();
        }
      } else if (!m.discard) {
        reportMedia = file;
        endCapture();
      }
    };
    m.start(400);
    let btn = $('#recordBtn');
    if (btn) btn.textContent = T('Stop recording', 'रिकॉर्डिंग रोकें');
    if (isSession && live()) render();
    setTimeout(
      () => {
        if (m.state === 'recording') m.stop();
      },
      isSession ? 8000 : 15000,
    );
  } catch {
    toast(T('Recording unavailable. Import a clip.', 'वीडियो आयात करें।'));
  }
}
function finishClip(discard = false) {
  if (recording?.state === 'recording') {
    recording.discard = discard;
    recording.stop();
  }
}
function endCapture() {
  if (!live()) stop();
  else if (stream) detectObjects(video);
  if (modalTop() === 'capture') stack.pop();
  panel('review');
}
function recordPoint() {
  let v = $('#capVideo');
  if (!v.videoWidth && sourceType !== 'preview') {
    reportMedia = null;
    endCapture();
    toast(T('Location marked without a photo', 'बिना चित्र के स्थान चिह्नित'));
    return;
  }
  let c = document.createElement('canvas'),
    src = v.videoWidth ? v : $('#street');
  c.width = 720;
  c.height = 420;
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  c.toBlob(
    (blob) => {
      if (blob) {
        reportMedia = blob;
        endCapture();
      }
    },
    'image/jpeg',
    0.82,
  );
}
function sharePanel() {
  const state = helperState === 0 ? T('Connecting…', 'कनेक्ट हो रहा है…') : T('Connected', 'जुड़ा');
  return (
    `<div class="statusCard"><div class="online">${ico('Radio')}${T('Sharing preview', 'साझाकरण पूर्वावलोकन')}</div><h3>${esc(pref.contact)} · ${state}</h3><p>${T('Location updates', 'स्थान अपडेट')} · ${Math.ceil((sharing - Date.now()) / 60000)} min</p></div>` +
    (helperState === 2
      ? `<div class="chat"><b>${esc(pref.contact)}</b><p>${T('I’m on my way to Community Hall. Can you meet me at the west entrance?', 'मैं कम्युनिटी हॉल आ रहा हूँ। पश्चिमी द्वार पर मिलें?')}</p>${B('meet', T('Route to meeting point', 'मिलने का रास्ता'), 'Waypoints', 'primary')}</div>`
      : note(T('Waiting for a meeting point…', 'मिलने की जगह की प्रतीक्षा…'))) +
    info(
      T('Included', 'साझा सामग्री'),
      [
        area(coords.leg?.me || pointOf(0, 0)),
        pref.status ? notice || T('Emergency status', 'आपात स्थिति') : '',
        pref.officials ? T('Responder preview', 'सहायता पूर्वावलोकन') : '',
        pref.media
          ? sessionClip
            ? T('Camera clip', 'कैमरा वीडियो')
            : recording
              ? T('Recording 8-second clip', 'रिकॉर्डिंग')
              : T('Media when available', 'उपलब्ध मीडिया')
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    ) +
    mediaBlock(sessionClip) +
    B('condition', T('Update condition', 'स्थिति अपडेट'), 'HeartPulse') +
    note(
      T(
        'Simulation only. No messages, location or recordings leave this device. No emergency service has been contacted.',
        'यह नमूना है। किसी को सूचना नहीं भेजी गई है।',
      ),
    ) +
    B('stopShare', T('Stop sharing', 'रोकें'), 'CircleStop', 'tint')
  );
}
function beginSharing() {
  if (!active()) {
    sharing = Date.now() + pref.minutes * 60000;
    shareStarted = Date.now();
    helperState = 0;
    sessionClip = null;
    if (pref.media && stream) startClip('session');
    if (pref.media && sourceType === 'file' && reportMedia && reportMedia.type.startsWith('video/'))
      sessionClip = reportMedia;
    log(T('Sharing preview started', 'पूर्वावलोकन शुरू'));
  }
  emergency = true;
  if (!route) {
    place = 'school';
    start();
  } else closePanel();
  toast(T('Sharing preview only · No message sent', 'नमूना · संदेश नहीं भेजा गया'));
}
function photo(i, title, sub, action = false) {
  return `<div class="hero" style="background-image:linear-gradient(180deg,#09111208 24%,#080d12d9),url('place${i}.jpg')">${action ? R('save', 'Heart', pref.saved.includes(place) ? 'Remove saved place' : 'Save place', pref.saved.includes(place) ? 'hearted' : '') : ''}<div><h3>${esc(title)}</h3><small>${ico('MapPin')}${esc(sub)}</small></div></div>`;
}

const estimates = new Map();
function tripEstimate(k) {
  const pos = currentOrigin(),
    key = [k, pos, pref.mode, pref.policy, exclusions()].join('|');
  if (!estimates.has(key)) {
    const p = routeTo(landmarks[k], null, null, pos);
    estimates.set(key, p ? proposedLength(p) : 0);
  }
  return estimates.get(key);
}
function results() {
  const keys = Object.keys(places).filter((k) =>
    (places[k][0] + ' ' + places[k][1] + ' ' + k)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  return (
    keys
      .map((k) => {
        const p = places[k],
          metres = tripEstimate(k);
        return `<button class="destinationRow" data-act="place:${k}"><i>${ico(p[3])}</i><span><b>${esc(p[0])}</b><small>${esc(p[1])}</small></span><span class="estimate">${metres ? `<b>${Math.ceil(metres / modes[pref.mode][3])} ${T('min', 'मिनट')}</b><small>${metres} m</small>` : T('No route', 'रास्ता नहीं')}</span></button>`;
      })
      .join('') ||
    info(
      T('No places found', 'स्थान नहीं मिला'),
      T('Try a street, school or hospital.', 'सड़क, स्कूल या अस्पताल खोजें।'),
    )
  );
}

function panel(id) {
  const show = (t, html, light = false) => sheet(id, t, html, light);
  let p = P(),
    h = H(),
    lang = T('Language', 'भाषा');
  switch (id) {
    case 'noRoute':
      show(
        T('No matching route', 'रास्ता नहीं मिला'),
        info(
          T('Route unavailable', 'रास्ता उपलब्ध नहीं है'),
          T(
            'The start, destination or streets between them overlap an excluded area. Choose a different point.',
            'दूसरा स्थान चुनें।',
          ),
        ) +
          B('search', T('Find another place', 'दूसरा स्थान चुनें'), 'Search', 'primary') +
          B('filters', T('Review filters', 'फ़िल्टर देखें'), 'SlidersHorizontal'),
      );
      break;
    case 'language':
      show(
        lang,
        row('lang:en', 'Languages', 'English', 'English (India)', !hi()) +
          row('lang:hi', 'Languages', 'हिन्दी', 'Hindi', hi()) +
          note(
            T(
              'Changes the main controls and spoken guidance. Some source records stay in English.',
              'मुख्य बटन और निर्देश हिन्दी में होंगे। कुछ रिकॉर्ड अंग्रेज़ी में रहेंगे।',
            ),
          ),
      );
      break;
    case 'search':
      show(
        T('Where to?', 'कहाँ जाना है?'),
        `<div class="searchInput">${ico('Search')}<input id="q" aria-label="${T('Destination', 'गंतव्य')}" type="search" value="${esc(query)}" placeholder="${T('Search a place or street', 'जगह या सड़क खोजें')}" autocomplete="off">${R('searchMic', 'Mic', T('Voice search', 'बोलकर खोजें'))}</div>` +
          vehicles(pref.mode) +
          '<div id="results">' +
          results() +
          '</div>',
      );
      break;
    case 'end':
      show(
        T('End navigation?', 'मार्गदर्शन बंद करें?'),
        B('arrive', T('I’ve arrived', 'मैं पहुँच गया'), 'MapPinCheck', 'dark') +
          B('home', T('End route', 'रास्ता समाप्त करें'), 'X') +
          B('close', T('Keep navigating', 'जारी रखें'), 'Navigation'),
      );
      break;
    case 'arrive':
      show(
        T('Arrival', 'पहुँच गए'),
        photo(p[4], p[0], p[1]) +
          info(
            T('Confirm your arrival', 'पुष्टि करें'),
            T('Your location is not independently verified.', 'स्थान की स्वतः पुष्टि नहीं हुई है।'),
          ) +
          B(
            'done',
            active()
              ? T('Finish and stop sharing', 'समाप्त करें और साझा करना रोकें')
              : T('Finish route', 'समाप्त करें'),
            'Check',
            'dark',
          ) +
          (active() ? B('continue', T('Keep sharing', 'साझा करते रहें'), 'Radio') : '') +
          B('evac', T('Find another shelter', 'दूसरा आश्रय खोजें'), 'House'),
      );
      break;
    case 'commands':
      show(
        T('Voice commands', 'वॉइस निर्देश'),
        info(
          T('Try saying', 'बोलकर देखें'),
          T(
            '“Map”, “reroute”, “show alert” or “repeat”.',
            '“नक्शा”, “रास्ता बदलें”, “सूचना” या “दोहराएँ”।',
          ),
        ) +
          B('listen', T('Listen once', 'एक बार सुनें'), 'Mic', 'dark') +
          field(T('Or type a command', 'या लिखें'), 'command') +
          B('run', T('Send command', 'भेजें'), 'Send') +
          B('read', T('Repeat instruction', 'दोहराएँ'), 'Volume2') +
          note(
            T(
              'Your browser may process voice online.',
              'ब्राउज़र आवाज़ को ऑनलाइन संसाधित कर सकता है।',
            ),
          ),
      );
      break;
    case 'condition':
      show(
        T('My condition', 'मेरी स्थिति'),
        field(
          T('What help do you need?', 'आपको किस मदद की ज़रूरत है?'),
          'condition',
          notice,
          T('Describe your situation', 'अपनी स्थिति बताइए'),
        ) +
          B('dictate', T('Use voice', 'बोलें'), 'Mic') +
          note(
            active()
              ? T(
                  'Your update appears in the sharing preview. No message will be sent.',
                  'केवल नमूना।',
                )
              : T(
                  'Saved on this device for your emergency sharing preview.',
                  'नमूने के लिए इसी डिवाइस में सहेजा गया।',
                ),
          ) +
          B('adapt', T('Save update', 'स्थिति सहेजें'), 'Check', 'primary'),
      );
      break;
    case 'setup':
      show(
        T('Safety profile', 'सुरक्षा प्रोफ़ाइल'),
        note(
          T(
            'Use sample details. Preferences stay in this browser.',
            'नमूना डेटा डालें। जानकारी ब्राउज़र में रहेगी।',
          ),
        ) +
          field(T('Your name', 'आपका नाम'), 'name', draft.name) +
          field(T('Trusted contact', 'विश्वसनीय व्यक्ति'), 'contact', draft.contact) +
          field(T('Phone · optional', 'फ़ोन · वैकल्पिक'), 'tel', draft.tel, '', 'tel') +
          field(
            T('Health notes · optional', 'स्वास्थ्य · वैकल्पिक'),
            'medical',
            draft.medical,
            T('Allergies, medication, blood type', 'एलर्जी, दवाइयाँ, रक्त समूह'),
          ) +
          B('next', T('Continue', 'आगे बढ़ें'), 'ArrowRight', 'dark'),
      );
      break;
    case 'preferences':
      show(
        T('Emergency sharing', 'आपातकालीन साझाकरण'),
        info(
          draft.contact,
          T(
            'One tap uses these settings. No messages or files are sent by this prototype.',
            'एक टैप पर ये विकल्प लागू होंगे। इस नमूने से कोई संदेश नहीं भेजा जाता।',
          ),
        ) +
          toggle('status', T('Include status with location', 'स्थिति और स्थान'), draft.status) +
          toggle('media', T('Record a local clip when sharing', 'मीडिया जोड़ें'), draft.media) +
          toggle('officials', T('Include responders', 'सहायता दल'), draft.officials) +
          `<label>${T('Sharing duration', 'अवधि')}<select id="duration">${[15, 30, 60].map((v) => '<option ' + (v === draft.minutes ? 'selected' : '') + ' value="' + v + '">' + v + ' min</option>').join('')}</select></label>` +
          B('next2', T('Continue', 'आगे बढ़ें'), 'ArrowRight', 'dark'),
      );
      break;
    case 'guidance':
      show(
        T('Guidance settings', 'मार्गदर्शन सेटिंग'),
        toggle('cam', T('Use camera for live assist', 'कैमरा इस्तेमाल करें'), draft.camera) +
          toggle('voice', T('Read directions aloud', 'निर्देश सुनाएँ'), draft.voice) +
          toggle('alerts', T('Show nearby alerts', 'स्थानीय सूचनाएँ दिखाएँ'), draft.alerts) +
          note(
            T(
              'When enabled, your browser will request camera access here. If you enable media sharing, the sharing preview can record an 8-second local camera clip.',
              'ब्राउज़र कैमरे की अनुमति यहीं मांगेगा। मीडिया चालू होने पर स्थानीय वीडियो बन सकता है।',
            ),
          ) +
          B('finish', T('Save preferences', 'सहेजें'), 'Check', 'dark'),
      );
      break;
    case 'profile':
      show(
        pref.name || 'FlarePoint',
        row(
          'setup',
          'Contact',
          T('Emergency profile', 'आपात प्रोफ़ाइल'),
          pref.name || T('Contacts and sharing', 'संपर्क और साझाकरण'),
        ) +
          row('saved', 'Bookmark', T('Saved places', 'सहेजी गई जगहें')) +
          row('timeline', 'History', T('Timeline', 'इतिहास')) +
          row('mine', 'MessageSquare', T('My reports', 'मेरी रिपोर्ट')) +
          row('language', 'Languages', lang, T('English', 'हिन्दी')) +
          row('settings', 'Settings2', T('Settings', 'सेटिंग')) +
          row('offline', 'Download', T('Offline maps', 'ऑफ़लाइन नक्शे')) +
          row('about', 'Info', T('About FlarePoint', 'FlarePoint की जानकारी')),
      );
      break;
    case 'settings':
      show(
        T('Settings', 'सेटिंग'),
        row('setup', 'Contact', T('Emergency preferences', 'आपात सेटिंग'), pref.contact) +
          row(
            'guidance',
            'ScanLine',
            T('Camera and voice', 'कैमरा और आवाज़'),
            pref.camera ? T('Camera enabled', 'कैमरा चालू') : T('Street image', 'सड़क चित्र'),
          ) +
          row('language', 'Languages', lang) +
          row('filters', 'SlidersHorizontal', T('Safety filters', 'सुरक्षा फ़िल्टर')) +
          row('timer', 'Timer', T('Emergency countdown', 'आपात उलटी गिनती'), '10 s') +
          row('offline', 'Download', T('Offline maps', 'ऑफ़लाइन नक्शे')) +
          B('clearData', T('Clear local data', 'स्थानीय डेटा हटाएँ'), 'Trash2', 'tint'),
      );
      break;
    case 'about':
      show(
        'FlarePoint',
        info(
          T('Privacy and data', 'निजता और डेटा'),
          T(
            'Fictional map, sample hazards and stock images. Do not use for real emergencies. No live route verification or dispatch. On-device camera detection covers common vehicles and animals. Road damage, smoke and flood overlays use sample reports.',
            'नमूना नक्शा और चित्र। वास्तविक आपात स्थिति के लिए नहीं।',
          ),
        ) +
          note('DM Sans · Lucide · Unsplash · Tempo UI') +
          B('welcome', T('Welcome screen', 'स्वागत स्क्रीन'), 'House'),
      );
      break;
    case 'offline':
      show(
        T('Offline maps', 'ऑफ़लाइन नक्शे'),
        photo(10, 'Central Market', 'FlarePoint') +
          note(
            T(
              'Includes the map, route images and fixed sample records. No live updates offline.',
              'नक्शा, चित्र और नमूना जानकारी। ऑफ़लाइन अपडेट नहीं।',
            ),
          ) +
          B(
            'download',
            pref.offline ? T('Refresh map', 'अपडेट करें') : T('Download map', 'डाउनलोड करें'),
            'Download',
            'dark',
          ),
      );
      break;
    case 'saved':
    case 'timeline': {
      let list = id === 'saved' ? pref.saved : pref.history;
      show(
        id === 'saved' ? T('Saved places', 'सहेजी गई जगहें') : T('Timeline', 'इतिहास'),
        (list.length
          ? list.map((k) => row('place:' + k, places[k][3], places[k][0], places[k][1])).join('')
          : info(
              T('Nothing here yet', 'अभी कुछ नहीं'),
              T('Save a place with the heart or finish a route.', 'दिल के निशान से जगह सहेजें।'),
            )) + B('search', T('Find places', 'जगह खोजें'), 'Search', 'dark'),
      );
      break;
    }
    case 'casual':
      show(
        T('Share location', 'स्थान साझा करें'),
        info(
          pref.contact,
          T('Location preview only. No emergency alert.', 'केवल नमूना स्थान। आपात सूचना नहीं।'),
        ) +
          info('Central Market', gps || T('Sample location', 'नमूना स्थान')) +
          B('gps', T('Check device location', 'डिवाइस का स्थान देखें'), 'LocateFixed') +
          B(
            'casualToggle',
            casual > Date.now()
              ? T('Stop updates', 'रोकें')
              : T('Share for 30 min', '30 मिनट साझा करें'),
            'Send',
            'dark',
          ),
      );
      break;
    case 'timer':
      show(
        T('Emergency countdown', 'उलटी गिनती'),
        '<h1 id="count">' +
          count +
          '</h1>' +
          note(
            T(
              'Saved sharing starts at zero. In-app simulation only.',
              'शून्य पर साझाकरण शुरू होगा। केवल नमूना।',
            ),
          ) +
          B('close', T('Cancel', 'रद्द करें'), 'X', 'dark') +
          B('share', T('Share now', 'अभी साझा करें'), 'Siren', 'red'),
      );
      break;

    case 'filters':
      show(T('Safety filters', 'सुरक्षा फ़िल्टर'), filters());
      for (let k of ['plan', 'sat', 'tilt'])
        drawCity($('#' + k), { zoom: 1.14, three: k === 'tilt', sat: k === 'sat', tiny: true });
      break;
    case 'place':
      show(
        point ? T('Dropped pin', 'चुनी जगह') : T('Place details', 'स्थान का विवरण'),
        placeCard(),
        true,
      );
      break;
    case 'structure':
      show(
        T('Building record', 'भवन विवरण'),
        photo(p[4], p[0], p[1]) +
          info(T('Construction', 'निर्माण'), p[5] ? String(p[5]) : T('No record', 'जानकारी नहीं')) +
          info(T('Last renovation', 'अंतिम मरम्मत'), p[6] || '—') +
          note(
            T(
              'Sample record. Structural safety has not been assessed.',
              'संरचना की सुरक्षा अपुष्ट है।',
            ),
          ),
      );
      break;
    case 'incidents':
      show(T('Incidents · 30 days', 'घटनाएँ · 30 दिन'), photo(p[4], p[0], p[1]) + incidents());
      break;
    case 'exposure':
      show(
        T('Flood exposure', 'बाढ़ का खतरा'),
        info(p[0], p[9]) +
          snapGraph('flood') +
          row('alert:flood', 'Waves', T('Flood report', 'बाढ़ की सूचना')) +
          B('rerouteHere', T('Reroute', 'मार्ग बदलें'), 'Waypoints', 'primary'),
      );
      break;
    case 'access':
      show(
        T('Entrance', 'प्रवेश'),
        photo(p[4], p[0], p[7]) +
          row('condition', 'Accessibility', T('Mobility needs', 'चलने की ज़रूरतें')),
      );
      break;
    case 'shops':
      show(T('Footfall & hours', 'भीड़ और समय'), activity(p).html);
      break;
    case 'photo':
      show(
        T('Area photo', 'स्थान की फोटो'),
        `<img class="attachment" src="place${gallery}.jpg" alt="Area">`,
      );
      break;
    case 'report':
      show(T('Area alert', 'क्षेत्र सूचना'), hazardCard(), !live());
      break;
    case 'prepare':
      show(
        T('Prepare', 'तैयारी'),
        photo(h[8], haz(), h[5]) +
          info(T('Area notice', 'स्थानीय सूचना'), T(h[6], h[7])) +
          row(
            'resource',
            'ExternalLink',
            T('Official guidance', 'आधिकारिक जानकारी'),
            kind === 'flood' ? 'National Weather Service' : 'Ready.gov',
          ) +
          B('evac', T('Evacuate', 'निकासी'), 'Siren', 'red'),
      );
      break;
    case 'situation':
      show(
        T('Hazard overlays', 'खतरे'),
        '<div class="layers">' +
          allFilters
            .map((k) => B('kind:' + k, trKey(k), threats[k][1], kind === k ? 'picked' : ''))
            .join('') +
          '</div>' +
          note(
            T(
              'Illustrative conditions. Live camera detection is limited to common vehicles and animals.',
              'नमूना स्थितियाँ। कैमरा कुछ वाहन और पशु पहचानता है।',
            ),
          ),
      );
      break;
    case 'alerts':
      show(
        T('Notifications', 'सूचनाएँ'),
        pair(
          B('tab:all', T('Nearby', 'आस-पास'), 'Bell', tab === 'all' ? 'picked' : ''),
          B(
            'tab:mine',
            T('My reports', 'रिपोर्ट'),
            'MessageSquare',
            tab === 'mine' ? 'picked' : '',
          ),
        ) +
          (tab === 'mine'
            ? (myReports() || note(T('No reports yet.', 'कोई रिपोर्ट नहीं।'))) +
              B('contribute', T('Contribute', 'योगदान'), 'Plus')
            : entryHistory()),
      );
      break;
    case 'steps':
      show(
        T('Route steps', 'रास्ते के चरण'),
        photo(p[4], destName(), distance() + ' m · ' + mins() + ' min · ' + modeName()) +
          info(cue(), area(coords.leg?.me || pointOf(0, 0))) +
          row('report', h[1], haz(), h[4]) +
          row('filters', 'SlidersHorizontal', T('Safety filters', 'सुरक्षा फ़िल्टर')) +
          B('arrive', T('I’ve arrived', 'मैं पहुँच गया'), 'MapPinCheck', 'primary') +
          note(T('Sample navigation. This route has not been verified.', 'नमूना मार्ग।')),
      );
      break;
    case 'contribute':
      show(
        T('Contribute', 'योगदान'),
        photo(
          10,
          T('Record your route', 'रास्ता रिकॉर्ड करें'),
          area(coords.leg?.me || pointOf(0, 0)),
        ) +
          row(
            'scanReport',
            'ScanLine',
            T('Live detection', 'लाइव पहचान'),
            T('Camera, location and quick marking', 'कैमरा और स्थान'),
          ) +
          row(
            'dash',
            'CarFront',
            T('Connect a dashcam', 'डैशकैम कनेक्ट करें'),
            sourceType || 'Wi-Fi · Bluetooth · USB',
          ) +
          row('review', 'ImagePlus', T('Photos, videos and reviews', 'फ़ोटो, वीडियो, समीक्षा')) +
          row('mine', 'List', T('My reports', 'मेरी रिपोर्ट'), String(pref.reviews.length)) +
          note(T('Reports are saved on this device for review.', 'रिपोर्ट इसी डिवाइस पर रहेगी।')),
      );
      break;
    case 'review':
      show(T('Add a report', 'रिपोर्ट जोड़ें'), reviewForm());
      break;
    case 'preview':
    case 'myreport':
      show(
        T('Area report', 'रिपोर्ट'),
        `<div id="seenMedia">${mediaBlock(reportMedia) || photo(places[feedback.id]?.[4] || 10, feedback.kind ? trKey(feedback.kind) : feedback.rating, feedback.pt ? area(feedback.pt) : P()[1])}</div>` +
          info(
            feedback.kind ? trKey(feedback.kind) + ' · ' + feedback.score + '/5' : feedback.rating,
            feedback.text,
          ) +
          note(
            (feedback.gps || T('Sample pin', 'नमूना स्थान')) +
              ' · ' +
              T('Local report', 'स्थानीय रिपोर्ट'),
          ) +
          (id === 'preview'
            ? B('post', T('Save report', 'सहेजें'), 'Check', 'primary')
            : B('viewReport', T('Show on map', 'नक्शे पर देखें'), 'MapPin')),
      );
      break;
    case 'dash':
      show(T('Dashcam', 'डैशकैम'), sourcesUI());
      break;
    case 'deviceList':
      show(
        T('Choose camera', 'कैमरा चुनें'),
        '<div id="devices"></div>' + B('usePhone', T('Phone camera', 'फ़ोन कैमरा'), 'Camera'),
      );
      listDevices();
      break;
    case 'paired':
      show(
        T('Dashcam preview', 'डैशकैम नमूना'),
        info(
          camSource + ' · ' + T('Simulated connection', 'नमूना कनेक्शन'),
          T(
            'No hardware is paired. Import a dashcam video or select a browser camera for your own footage.',
            'वास्तविक कैमरा जुड़ा नहीं है।',
          ),
        ) +
          B('capture', T('Open preview', 'देखें'), 'Video', 'primary') +
          B('dash', T('Change source', 'स्रोत बदलें'), 'RefreshCw'),
      );
      break;
    case 'capture':
      show(
        T('Live detection', 'लाइव पहचान'),
        `<div class="recordView"><video id="capVideo" hidden muted playsinline></video><div id="captureMarks"></div><button data-act="markPothole" class="markRoad">${ico('MapPin')}${T('Mark pothole', 'गड्ढा चिन्हित करें')}</button></div>
 <small id="modelStatus">${T('Camera · Sample route', 'कैमरा · नमूना मार्ग')}</small>` +
          pair(
            B('shot', T('Photo', 'फ़ोटो'), 'Camera'),
            '<button id="recordBtn" data-act="record" class="primary">' +
              ico('Video') +
              T('Record clip', 'रिकॉर्ड') +
              '</button>',
          ) +
          row(
            'markHazard',
            'MapPin',
            T('Mark at current point', 'इस स्थान पर चिन्हित करें'),
            area(reportPoint || pointOf(0, 0)),
          ) +
          note(
            T(
              'Automatic boxes identify supported vehicles and animals. Mark road damage manually. Clips last up to 15 seconds.',
              'वाहन और पशु पहचान। गड्ढा स्वयं चिह्नित करें।',
            ),
          ),
      );
      camera(true);
      break;
    case 'session':
    case 'help':
      show(
        T('Emergency sharing', 'आपात साझाकरण'),
        active() ? sharePanel() : note(T('Sharing has ended.', 'साझाकरण समाप्त।')),
      );
      break;
    case 'camSetup':
      show(
        T('Camera & detection', 'कैमरा और पहचान'),
        info(
          T('On-device detection', 'डिवाइस पर पहचान'),
          T(
            'The camera can highlight common animals and vehicles. Other warnings come from the sample map.',
            'कैमरा पशु और वाहन पहचानता है। अन्य सूचनाएँ नमूना हैं।',
          ),
        ) +
          B('useCamera', T('Use camera', 'कैमरा चालू करें'), 'Camera', 'primary') +
          B('close', T('Keep sample view', 'नमूना दृश्य रखें'), 'Map'),
      );
      break;
  }
}
async function listDevices() {
  try {
    const d = (await navigator.mediaDevices.enumerateDevices()).filter(
      (v) => v.kind === 'videoinput',
    );
    if ($('#devices'))
      $('#devices').innerHTML =
        d
          .map((v, i) => row('chooseCamera:' + i, 'Video', v.label || 'Camera ' + (i + 1)))
          .join('') || note(T('No connected cameras visible.', 'कोई कैमरा नहीं।'));
  } catch {
    if ($('#devices')) $('#devices').textContent = 'Camera list unavailable';
  }
}
async function existingLocation() {
  try {
    if ((await navigator.permissions?.query({ name: 'geolocation' }))?.state === 'granted')
      recordGPS();
  } catch {}
}
function syncReview() {
  if ($('#message')) reportText = $('#message').value;
}
function recordGPS() {
  if (!navigator.geolocation) return toast('Location unavailable');
  navigator.geolocation.getCurrentPosition(
    (p) => {
      storedLoc =
        p.coords.latitude.toFixed(5) +
        ', ' +
        p.coords.longitude.toFixed(5) +
        ' · ±' +
        Math.round(p.coords.accuracy) +
        ' m';
      if ($('#fix')) $('#fix').textContent = storedLoc;
    },
    () => toast(T('Location unavailable. Sample pin retained.', 'स्थान उपलब्ध नहीं।')),
    { timeout: 6000 },
  );
}
function command(t) {
  if (/alert|report|सूचना|खतरा/i.test(t)) panel('report');
  else if (/reroute|detour|बदल/i.test(t)) act('reroute');
  else if (/map|नक्शा/i.test(t)) act('mapback');
  else if (/read|repeat|दोहरा/i.test(t)) act('read');
  else toast(T('Try “map” or “repeat”.', '“नक्शा” या “दोहराएँ” बोलें।'));
}
function listen(dictate = false) {
  let L = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!L) return toast(T('Speech unavailable. Type instead.', 'लिखकर भेजें।'));
  try {
    rec?.abort();
    rec = new L();
    rec.lang = hi() ? 'hi-IN' : 'en-IN';
    rec.onresult = (e) => {
      let s = e.results[0][0].transcript;
      if (dictate === 'search') {
        if ($('#q')) {
          $('#q').value = query = s;
          $('#results').innerHTML = results();
        }
      } else if (dictate) {
        if ($('#condition')) $('#condition').value = s;
      } else command(s);
    };
    rec.onerror = (e) => {
      if (e.error !== 'aborted') toast('Voice unavailable. Type instead.');
    };
    rec.start();
    toast(T('Listening…', 'सुन रहे हैं…'));
  } catch {
    toast('Voice unavailable');
  }
}

async function act(action) {
  const [id, arg] = action.split(':'),
    prev = modalTop();
  if (
    prev === 'capture' &&
    !['record', 'shot', 'object', 'markHazard', 'markPothole'].includes(id) &&
    recType === 'report'
  )
    finishClip(true);
  if (id !== 'dismissAlert' && !pop.hidden) hideAlert();
  if (id !== 'peek') hideMini();
  if (
    emergency &&
    ['contribute', 'reroute', 'share', 'condition', 'situation', 'help', 'session'].includes(id)
  )
    compactTools = true;

  switch (id) {
    case 'peek':
      showMini(arg);
      break;
    case 'ignoreRoute':
    case 'hideMini':
      break;
    case 'detour':
      kind = arg;
      gIndex = 2;
      avoidReport(arg);
      break;
    case 'clearPreview':
      previewPath = null;
      render();
      break;
    case 'takePreview':
      place = previewDest;
      target = null;
      start();
      break;
    case 'resource':
      window.open(
        kind === 'flood' ? 'https://www.weather.gov/safety/flood' : 'https://www.ready.gov/',
        '_blank',
        'noopener',
      );
      break;
    case 'listen':
      listen();
      break;
    case 'dictate':
      listen(true);
      break;
    case 'run':
      command($('#command').value);
      break;
    case 'next': {
      let name = $('#name').value.trim(),
        contact = $('#contact').value.trim();
      if (!name || !contact) return toast(T('Add your name and a contact', 'नाम और संपर्क जोड़ें'));
      Object.assign(draft, { name, contact, tel: $('#tel').value, medical: $('#medical').value });
      panel('preferences');
      break;
    }
    case 'next2':
      Object.assign(draft, {
        minutes: +$('#duration').value,
        status: $('#status').checked,
        clipConsent: $('#media').checked,
        media: $('#media').checked,
        officials: $('#officials').checked,
      });
      panel('guidance');
      break;
    case 'finish': {
      let cam = $('#cam').checked;
      Object.assign(pref, draft, {
        camera: cam,
        voice: $('#voice').checked,
        alerts: $('#alerts').checked,
        visited: true,
      });
      persist();
      go('home');
      if (cam)
        try {
          let s = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false,
          });
          s.getTracks().forEach((t) => t.stop());
        } catch {
          pref.camera = false;
          persist();
          toast(T('Camera unavailable. Street image enabled.', 'कैमरा उपलब्ध नहीं है।'));
        }
      break;
    }
    case 'timer':
      count = 10;
      panel('timer');
      clearInterval(timer);
      timer = setInterval(() => {
        if (!$('#count')) return clearInterval(timer);
        $('#count').textContent = --count;
        if (count === 0) act('share');
      }, 1000);
      break;
    case 'gps':
      navigator.geolocation?.getCurrentPosition(
        (x) => {
          gps =
            x.coords.latitude.toFixed(4) +
            ', ' +
            x.coords.longitude.toFixed(4) +
            ' · ±' +
            Math.round(x.coords.accuracy) +
            ' m';
          if (stack.at(-1) === 'casual') panel('casual');
        },
        () => toast('Location unavailable'),
        { timeout: 6000 },
      );
      break;
    case 'casualToggle':
      casual = casual > Date.now() ? 0 : Date.now() + 1800000;
      panel('casual');
      break;
    case 'download':
      await downloadPack();
      break;
    case 'clearData':
      if (confirm(T('Clear saved profile and places?', 'सारा डेटा मिटाएँ?'))) {
        indexedDB.deleteDatabase('FlarePoint-media');
        localStorage.removeItem(storage);
        localStorage.removeItem('aegis-drill-v2');
        if (window.caches) await caches.delete('fp-v3');
        location.reload();
      }
      break;

    case 'back':
      if (prev === 'capture') endCapture();
      else if (stack.length < 2) closePanel();
      else {
        stack.pop();
        panel(modalTop());
      }
      break;
    case 'close':
      closePanel();
      break;
    case 'welcome':
    case 'home':
      go('home');
      if (id === 'welcome') intro();
      break;
    case 'evac':
      hideAlert();
      emergency = true;
      compactTools = active();
      if (!route) {
        target = routeTarget = null;
        place = 'school';
        if (!start()) break;
      }
      if (!live()) openLive();
      else closePanel();
      break;
    case 'lang':
      pref.lang = arg;
      persist();
      closePanel();
      break;
    case 'profile':
      panel(id);
      break;
    case 'center':
      mapSpot = null;
      graphFocus = null;
      resetMap();
      draw();
      if (route) {
        allowRecenter = false;
        panX += map.clientWidth / 2 - coords.me.x;
        panY += map.clientHeight * 0.52 - coords.me.y;
        draw();
      }
      break;
    case 'compass':
      bearing = !bearing;
      draw();
      document.querySelector('.compass').style.setProperty('--angle', bearing ? '-22deg' : '0deg');
      break;
    case 'myplace':
      inspect(coords.leg?.me || pointOf(0, 0));
      break;
    case 'inspect':
      inspect(arg.split(',').map(Number));
      break;
    case 'filters':
    case 'setup':
    case 'guidance':
      draft = { ...pref, avoid: exclusions(), layers: [...pref.layers] };
      panel(id);
      break;
    case 'visible':
    case 'mode':
    case 'dim':
    case 'policy':
    case 'layer':
    case 'resetFilters': {
      if (id === 'mode' && prev === 'search') {
        pref.mode = arg;
        persist();
        $('.modeSelect').outerHTML = vehicles(pref.mode);
        $('#results').innerHTML = results();
        break;
      }
      const at = $('.panel').scrollTop;
      if (id === 'dim') draft.style = arg;
      else if (id === 'policy') draft.policy = arg;
      else if (id === 'mode') draft.mode = arg;
      else if (id === 'visible') {
        if (draft.avoid.includes(arg))
          return toast(T('Kept visible for this route', 'इस रास्ते के लिए दिखाई देगा'));
        draft.layers = draft.layers.includes(arg)
          ? draft.layers.filter((k) => k !== arg)
          : [...draft.layers, arg];
      } else if (id === 'resetFilters')
        Object.assign(draft, {
          avoid: [],
          layers: [...defaultLayers],
          policy: 'balanced',
          style: 'plan',
        });
      else
        draft.avoid = draft.avoid.includes(arg)
          ? draft.avoid.filter((k) => k !== arg)
          : [arg, ...draft.avoid];
      const open = $('.visibility').open;
      panel('filters');
      $('.visibility').open = open;
      $('.panel').scrollTop = at;
      break;
    }

    case 'apply': {
      const from = route ? currentOrigin() : [0, 0],
        dest = route ? routePlace : previewDest;
      const candidate = routeTo(
        route && target ? closest(target) : landmarks[dest],
        null,
        route ? target : null,
        from,
        draft,
      );
      if (!candidate && route) {
        noWay();
        break;
      }

      tripAvoid = tripAvoid.filter((k) => draft.avoid.includes(k));
      mapSpot = null;
      graphFocus = null;
      resetAlerts();
      Object.assign(pref, {
        style: draft.style,
        layers: draft.layers,
        avoid: draft.avoid.filter((k) => !tripAvoid.includes(k)),
        policy: draft.policy,
        mode: draft.mode,
        three: draft.style === 'tilt',
      });
      persist();
      kind = exclusions()[0] || pref.layers[0] || kind;
      if (route) {
        origin = from;
        progress = routeSec = 0;
        avoidAt = null;
        path = candidate;
        detour = false;
      } else previewPath = pref.avoid.length ? candidate : null;
      resetMap();
      closePanel();
      if (pref.avoid.length && !candidate) {
        noWay();
        break;
      }
      if (exclusions().length)
        toast(T('Avoiding ', 'बचाव · ') + exclusions().map(trKey).join(' · '));
      break;
    }

    case 'kind':
      kind = arg;
      closePanel();
      log(haz() + ' · ' + H()[5]);
      speak(haz());
      break;
    case 'alert':
      kind = arg;
      place = nearestPlace(points[kind]);
      gIndex = 2;
      streetExpanded = false;
      panel('report');
      break;
    case 'areaInfo':
      point = points[kind];
      place = nearestPlace(point);
      panel('place');
      break;
    case 'sample':
    case 'bar': {
      const [k, i] = arg.split(',');
      gIndex = +i;
      graphKind = k;
      const shell = $('.profilePlot'),
        at = $('.panel').scrollTop;
      shell.outerHTML = snapGraph(k);
      drawTransect();
      $('.panel').scrollTop = at;
      break;
    }
    case 'readingMap': {
      const [k, i] = arg.split(',');
      locateReading(k, +i);
      break;
    }
    case 'readingDetail': {
      const [k, i] = arg.split(',');
      kind = k;
      gIndex = +i;
      place = nearestPlace(points[k]);
      panel('report');
      break;
    }
    case 'showmap':
      locateReading(kind, gIndex);
      break;
    case 'searchMic':
      listen('search');
      break;
    case 'findVoice':
    case 'search':
      query = '';
      panel('search');
      if (id === 'findVoice') listen('search');
      else $('#q')?.focus();
      break;
    case 'destination':
      inspect(target);
      break;
    case 'place':
      point = null;
      place = arg;
      streetExpanded = false;
      gIndex = 2;
      panel('place');
      break;
    case 'photo':
      gallery = Number(arg);
      panel('photo');
      break;
    case 'save':
      pref.saved = pref.saved.includes(place)
        ? pref.saved.filter((k) => k !== place)
        : [place, ...pref.saved];
      persist();
      {
        let at = $('.panel').scrollTop;
        panel(prev);
        $('.panel').scrollTop = at;
      }
      break;

    case 'directions':
      target = point;
      start();
      break;
    case 'live':
      hideAlert();
      openLive();
      break;
    case 'setupCam':
      if (stream) {
        stop();
        pref.camera = false;
        persist();
        render();
      } else panel('camSetup');
      break;
    case 'useCamera':
      pref.camera = true;
      persist();
      dismiss();
      camera();
      break;
    case 'mapback':
      layout = 'split';
      go('guide');
      break;
    case 'swap':
      swap();
      break;
    case 'grow':
      allowRecenter = true;
      layout = expanded() ? 'split' : layout === 'maps' ? 'fullmap' : 'fullcam';
      render();
      break;
    case 'fromHere': {
      const pos = closest(point || pointOf(...landmarks[place]));
      place = routePlace;
      start({ origin: pos, reroute: true });
      toast(T('Starting point updated', 'शुरुआती बिंदु बदला'));
      break;
    }
    case 'rerouteHere': {
      let v = point || pointOf(...landmarks[place]);
      if (route) place = routePlace;
      else {
        target = null;
        place = place === 'school' ? 'hall' : 'school';
      }
      const p = prev === 'exposure' ? readingPoint('flood', gIndex) : v;
      bypass(p, true);
      break;
    }
    case 'reroute':
      if (route) place = routePlace;
      if (prev === 'report') avoidReport(kind);
      else bypass(points[kind]);
      break;
    case 'voice':
      pref.voice = !pref.voice;
      persist();
      if (!pref.voice) window.speechSynthesis?.cancel();
      else speak(cue());
      render();
      break;
    case 'read':
      dismiss();
      speak(cue(), true);
      break;
    case 'adapt':
      notice = $('#condition').value.trim();
      closePanel();
      toast(
        active()
          ? T('Added to sharing preview', 'स्थिति जोड़ी गई')
          : T('Condition saved', 'स्थिति अपडेट'),
      );
      break;
    case 'done':
    case 'continue':
      pref.history = [routePlace, ...pref.history.filter((k) => k !== routePlace)].slice(0, 12);
      if (id === 'done') endShare();
      go('home');
      break;
    case 'dismissAlert':
      hideAlert();
      break;
    case 'mine':
    case 'tab':
    case 'alerts':
      readAlerts = true;
      $('.unread')?.classList.remove('unread');
      tab = id === 'mine' ? 'mine' : arg || 'all';
      panel('alerts');
      break;
    case 'contribute':
      reportPoint = coords?.leg?.me || pointOf(0, 0);
      reportMedia = null;
      reportText = '';
      reportKind = 'pothole';
      storedLoc = null;
      panel('contribute');
      break;
    case 'review':
      existingLocation();
      beginReview('pothole', point || (prev === 'place' ? pointOf(...landmarks[place]) : null));
      break;
    case 'scanReport':
    case 'capture':
      syncReview();
      existingLocation();
      reportPoint = reportPoint || coords?.leg?.me || pointOf(0, 0);
      panel('capture');
      break;
    case 'object':
      reportKind = arg;
      reportPoint = coords.leg?.me || pointOf(0, 0);
      if (prev === 'capture') recordPoint();
      else beginReview(arg);
      break;
    case 'markPothole':
    case 'markHazard':
      if (id === 'markPothole') reportKind = 'pothole';
      reportPoint = coords?.leg?.me || pointOf(0, 0);
      reportText = trKey(reportKind) + ' · ' + area(reportPoint);
      recordPoint();
      break;
    case 'pickReport':
      syncReview();
      reportKind = arg;
      {
        let s = $('.panel').scrollTop;
        panel('review');
        $('.panel').scrollTop = s;
      }
      break;
    case 'score':
      score = Number(arg);
      document
        .querySelectorAll('.stars button')
        .forEach((e, i) => e.classList.toggle('gold', i < score));
      break;
    case 'locReport':
      recordGPS();
      break;
    case 'dash':
      syncReview();
      panel('dash');
      break;
    case 'pair':
      sourceType = 'preview';
      camSource = arg === 'wifi' ? 'Wi-Fi' : 'Bluetooth';
      panel('paired');
      break;
    case 'unpair':
      sourceType = '';
      deviceId = '';
      panel('dash');
      break;
    case 'chooseCamera':
    case 'usePhone':
      {
        try {
          stop();
          deviceId =
            id === 'usePhone'
              ? ''
              : (await navigator.mediaDevices.enumerateDevices()).filter(
                  (d) => d.kind === 'videoinput',
                )[+arg]?.deviceId || '';
          sourceType = deviceId ? 'Connected camera' : 'Phone camera';
          panel('capture');
        } catch {
          toast('No connected camera');
        }
      }
      break;
    case 'shot':
      recordPoint();
      break;
    case 'record':
      startClip('report');
      break;
    case 'preview':
      syncReview();
      feedback = {
        kind: reportKind,
        id: nearestPlace(reportPoint),
        pt: reportPoint,
        score,
        text: reportText || trKey(reportKind),
        gps: storedLoc,
        ts: Date.now(),
      };
      panel('preview');
      break;
    case 'post':
      if (reportMedia) {
        try {
          await mediaStore(feedback.ts, reportMedia);
          feedback.file = true;
        } catch {
          return toast(T('Storage full. Choose a smaller file.', 'जगह नहीं है।'));
        }
      }
      pref.reviews.unshift(feedback);
      pref.reviews = pref.reviews.slice(0, 40);
      persist();
      dismiss();
      render();
      tab = 'mine';
      panel('alerts');
      break;
    case 'myreport':
      feedback = pref.reviews[+arg];
      reportMedia = feedback.file ? await mediaStore(feedback.ts).catch(() => null) : null;
      panel('myreport');
      break;
    case 'viewReport':
      if (live()) layout = 'fullmap';
      closePanel();
      resetMap();
      allowRecenter = false;
      draw();
      {
        let a = coords.project(feedback.pt || pointOf(...landmarks[feedback.id]));
        panX = map.clientWidth / 2 - a.x;
        panY = map.clientHeight * 0.5 - a.y;
        draw();
      }
      break;
    case 'share':
      beginSharing();
      break;
    case 'meet':
      target = null;
      place = 'hall';
      if (!start({ reroute: true, avoid: points.closure })) break;
      helperJoined = true;
      toast(T('Meeting point · Community Hall', 'मिलने का स्थान · कम्युनिटी हॉल'));
      break;
    case 'stopShare':
      endShare();
      closePanel();
      break;
    default:
      panel(id);
  }
}
function endShare() {
  compactTools = false;
  sharing = shareStarted = helperState = 0;
  sessionClip = null;
  helperJoined = false;
  if (recType === 'session') finishClip(true);
  hideAlert();
}
async function downloadPack() {
  try {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    let c = await caches.open('fp-v4');
    await c.addAll([
      './',
      'index.html',
      'app.css?v=6',
      'mark.svg?v=6',
      'manifest.webmanifest',
      'dmsans.woff2',
      'lucide.js',
      'app.js?v=6',
      'city.js?v=6',
      ...[1, 3, 5, 10, 14, 16, 18, 21].map((i) => 'place' + i + '.jpg'),
    ]);
    pref.offline = true;
    persist();
    panel('offline');
    toast(T('Area saved', 'नक्शा सहेजा गया'));
  } catch {
    toast('Offline map unavailable');
  }
}
app.onclick = (e) => {
  let b = e.target.closest('[data-act]');
  if (b && live() && e.detail && b.closest('#lens')) tapped('cam', () => act(b.dataset.act));
  else if (b) act(b.dataset.act);
  else if (e.target === modal) closePanel();
};
app.oninput = (e) => {
  if (e.target.id === 'q') {
    query = e.target.value;
    $('#results').innerHTML = results();
  }
};
app.onchange = (e) => {
  if (!['upload', 'dashFile'].includes(e.target.id)) return;
  let f = e.target.files[0];
  if (!f || !/^(image|video)\//.test(f.type))
    return toast(T('Choose a photo or video', 'फ़ोटो या वीडियो चुनें'));
  if (f.size > 50000000) return toast('Use a file under 50 MB');
  reportMedia = f;
  if (e.target.id === 'dashFile') {
    sourceType = 'file';
    reportPoint = reportPoint || pointOf(0, 0);
    panel('review');
  } else $('#attachment').innerHTML = mediaBlock(f);
};
document.onkeydown = (e) => {
  if (e.key === 'Escape') {
    if (!modal.hidden) act('back');
    else if (live()) act('mapback');
  }
  if (e.key === 'Enter' && e.target.id === 'command') act('run');
};
document.onvisibilitychange = () => {
  if (document.hidden) {
    stop();
    render();
  }
};

// Checking the route never switches on hidden layers. Offer one decision per incident.
function distanceToAlert(k, p) {
  let d = 0;
  for (let i = 1; i < p.length; i++) {
    const u = p[i - 1],
      v = p[i],
      len = delta(u, v);
    if (edgeDistance(u, v, k) < 1.05) {
      const [x, y] = points[k],
        t = Math.min(
          1,
          Math.max(0, ((x - u[0]) * (v[0] - u[0]) + (y - u[1]) * (v[1] - u[1])) / (len * len || 1)),
        );
      return Math.round((d + t * len) * 0.16) * 10;
    }
    d += len;
  }
  return Infinity;
}
setInterval(() => {
  if (paused || document.hidden) return;
  if (sharing && sharing <= Date.now()) {
    endShare();
    closePanel();
  }
  if (active()) {
    let t = (Date.now() - shareStarted) / 1000,
      v = t >= 8 ? 2 : t > 2 ? 1 : 0;
    if (v !== helperState) {
      helperState = v;
      render();
      if (['session', 'help'].includes(modalTop())) panel(modalTop());
      else if (v === 2) announce('help', T('Meeting point received', 'मिलने की जगह मिली'));
    }
    if (v && modal.hidden && t < 66) draw();
  }
  if (!route || !modal.hidden || miniKey) return;
  routeSec++;

  if (routeSec >= nextSuggestion && pref.alerts && pop.hidden) {
    const remaining = coords?.leg?.next || path;
    const k = pathAlerts(remaining).find((k) => !exclusions().includes(k) && !offered.has(k));
    if (k) {
      offered.add(k);
      nextSuggestion = routeSec + 10;
      kind = k;
      gIndex = 2;
      announce(k);
      log(trKey(k) + ' · ' + H()[5]);
      if (live()) liveOverlays();
    }
  }

  if (routeSec % 4 === 0 && progress < 0.94) {
    const old = cue();
    progress = Math.min(0.94, progress + 0.032);
    draw();
    if (old !== cue()) speak(cue());
    if (!live() && $('#chrome .routebar') && !emergency)
      $('#chrome .routebar button:first-child').innerHTML =
        ico('Route') + mins() + ' ' + T('min', 'मिनट');
  }
}, 1000);
window.addEventListener('resize', () => {
  if (miniKey) hideMini();
});

function intro() {
  let n = $('#splash');
  n.hidden = false;
  n.classList.remove('intro');
  void n.offsetWidth;
  n.classList.add('intro');
  setTimeout(() => (n.hidden = true), 2050);
}
render();
intro();
document.fonts.ready.then(redraw);
const deep = location.hash.slice(1);
if (deep === 'live') openLive();
else if (deep === 'settings') panel('settings');
else if (deep === 'evac') act('evac');

if ('serviceWorker' in navigator)
  navigator.serviceWorker
    .getRegistration()
    .then((r) => {
      if (r) r.update().catch(() => {});
    })
    .catch(() => {});
