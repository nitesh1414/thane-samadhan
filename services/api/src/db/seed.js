const fs = require('fs');
const path = require('path');
const config = require('../config');
const db = require('./index');

const WARDS_DATA = [
  {
    code: 'NPD', zone: 1, name_en: 'Naupada-Kopri', name_mr: 'नौपाडा-कोपरी', name_hi: 'नौपाड़ा-कोपरी',
    lat: 19.1905, lng: 72.9715, pop: 245000,
    addr: 'Naupada-Kopri Prabhaag Samiti, Ram Maruti Road, Thane (W) 400602', helpline: '022-25420101',
    ring: [[72.9520,19.1740],[72.9890,19.1740],[72.9905,19.1975],[72.9720,19.2015],[72.9560,19.1950],[72.9520,19.1740]],
  },
  {
    code: 'WGL', zone: 2, name_en: 'Wagle Estate', name_mr: 'वागळे इस्टेट', name_hi: 'वागले एस्टेट',
    lat: 19.1965, lng: 72.9485, pop: 218000,
    addr: 'Wagle Prabhaag Samiti, Road No. 16, MIDC, Thane (W) 400604', helpline: '022-25820102',
    ring: [[72.9330,19.1800],[72.9520,19.1740],[72.9595,19.1995],[72.9540,19.2090],[72.9360,19.2060],[72.9330,19.1800]],
  },
  {
    code: 'LKM', zone: 3, name_en: 'Lokmanya-Savarkar Nagar', name_mr: 'लोकमान्य-सावरकर नगर', name_hi: 'लोकमान्य-सावरकर नगर',
    lat: 19.2105, lng: 72.9510, pop: 196000,
    addr: 'Lokmanya Nagar Prabhaag Samiti, Pada No. 3, Thane (W) 400606', helpline: '022-25850103',
    ring: [[72.9360,19.2060],[72.9560,19.2060],[72.9630,19.2165],[72.9535,19.2245],[72.9365,19.2215],[72.9360,19.2060]],
  },
  {
    code: 'VTK', zone: 4, name_en: 'Vartak Nagar', name_mr: 'वर्तक नगर', name_hi: 'वर्तक नगर',
    lat: 19.2095, lng: 72.9685, pop: 232000,
    addr: 'Vartak Nagar Prabhaag Samiti, Pokhran Road No. 1, Thane (W) 400606', helpline: '022-25880104',
    ring: [[72.9560,19.1950],[72.9720,19.2015],[72.9795,19.2185],[72.9630,19.2235],[72.9560,19.2090],[72.9560,19.1950]],
  },
  {
    code: 'UTH', zone: 5, name_en: 'Uthalsar', name_mr: 'उथळसर', name_hi: 'उथलसर',
    lat: 19.2070, lng: 72.9845, pop: 184000,
    addr: 'Uthalsar Prabhaag Samiti, Castle Mill Naka, Thane (W) 400601', helpline: '022-25470105',
    ring: [[72.9720,19.2015],[72.9905,19.1975],[72.9960,19.2130],[72.9890,19.2225],[72.9775,19.2200],[72.9720,19.2015]],
  },
  {
    code: 'MJW', zone: 6, name_en: 'Majhiwada-Manpada', name_mr: 'माजीवडा-मानपाडा', name_hi: 'माजीवड़ा-मानपाड़ा',
    lat: 19.2420, lng: 72.9755, pop: 365000,
    addr: 'Majhiwada-Manpada Prabhaag Samiti, Ghodbunder Road, Thane (W) 400607', helpline: '022-25890106',
    ring: [[72.9480,19.2235],[72.9890,19.2210],[72.9980,19.2480],[72.9860,19.2790],[72.9560,19.2760],[72.9460,19.2480],[72.9480,19.2235]],
  },
  {
    code: 'KLW', zone: 7, name_en: 'Kalwa', name_mr: 'कळवा', name_hi: 'कलवा',
    lat: 19.2005, lng: 73.0055, pop: 274000,
    addr: 'Kalwa Prabhaag Samiti, Near Manisha Nagar, Kalwa 400605', helpline: '022-25340107',
    ring: [[72.9905,19.1860],[73.0195,19.1860],[73.0250,19.2110],[73.0120,19.2235],[72.9945,19.2180],[72.9905,19.1860]],
  },
  {
    code: 'MBR', zone: 8, name_en: 'Mumbra', name_mr: 'मुंब्रा', name_hi: 'मुंब्रा',
    lat: 19.1775, lng: 73.0235, pop: 312000,
    addr: 'Mumbra Prabhaag Samiti, Kausa Market Road, Mumbra 400612', helpline: '022-25350108',
    ring: [[73.0030,19.1560],[73.0380,19.1560],[73.0420,19.1880],[73.0195,19.1930],[73.0020,19.1840],[73.0030,19.1560]],
  },
  {
    code: 'DVA', zone: 9, name_en: 'Diva', name_mr: 'दिवा', name_hi: 'दिवा',
    lat: 19.1875, lng: 73.0495, pop: 289000,
    addr: 'Diva Prabhaag Samiti, Near Diva Station East, Thane 400612', helpline: '022-25360109',
    ring: [[73.0350,19.1680],[73.0680,19.1680],[73.0710,19.2040],[73.0410,19.2070],[73.0340,19.1890],[73.0350,19.1680]],
  },
];

const CATEGORIES_DATA = [
  ['POTHOLE', 'Potholes & Roads', 'खड्डे व रस्ते', 'गड्ढे और सड़कें', 'PWD_ROADS', 'MEDIUM', 48, 'construction', '#C2410C'],
  ['WATERLOGGING', 'Waterlogging', 'पाणी साचणे', 'जलभराव', 'STORM_WATER', 'HIGH', 6, 'cloud-rain', '#0369A1'],
  ['SANITATION', 'Sanitation & Waste', 'स्वच्छता व कचरा', 'स्वच्छता और कचरा', 'SOLID_WASTE', 'MEDIUM', 12, 'trash-2', '#15803D'],
  ['WATER_SUPPLY', 'Water Supply & Leaks', 'पाणी पुरवठा व गळती', 'जल आपूर्ति और लीकेज', 'WATER_SUPPLY', 'HIGH', 12, 'droplets', '#0E7490'],
  ['STREETLIGHT', 'Streetlights', 'पथदिवे', 'स्ट्रीटलाइट', 'ELECTRICAL', 'MEDIUM', 24, 'lightbulb', '#B45309'],
  ['TRAFFIC', 'Traffic & Signals', 'वाहतूक व सिग्नल', 'यातायात और सिग्नल', 'TRAFFIC_CELL', 'HIGH', 8, 'traffic-cone', '#B91C1C'],
  ['DRAINAGE', 'Drainage & Manholes', 'गटार व मॅनहोल', 'नाली और मैनहोल', 'DRAINAGE', 'HIGH', 16, 'waves', '#4338CA'],
  ['TREE_FALL', 'Tree Fall & Pruning', 'झाड पडणे व छाटणी', 'पेड़ गिरना और छंटाई', 'GARDEN_TREE', 'CRITICAL', 4, 'trees', '#047857'],
  ['OTHER', 'Other Municipal Issue', 'इतर नागरी समस्या', 'अन्य नगर निगम समस्या', 'GENERAL', 'LOW', 72, 'building-2', '#334155'],
];

function copySeedAssets() {
  const srcDir = path.resolve(__dirname, '../../seed-assets');
  fs.mkdirSync(config.UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(srcDir)) return;
  for (const file of fs.readdirSync(srcDir)) {
    const dest = path.join(config.UPLOAD_DIR, file);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(path.join(srcDir, file), dest);
    }
  }
}

function hoursAgo(h) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}
function hoursFrom(iso, h) {
  return new Date(new Date(iso).getTime() + h * 3600 * 1000).toISOString();
}
function dateOffset(days) {
  const d = new Date(Date.now() + days * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_LANGUAGES = [
  { code: 'en', name: 'English', native_name: 'English', is_default: 1, sort_order: 1 },
  { code: 'mr', name: 'Marathi', native_name: 'मराठी', is_default: 0, sort_order: 2 },
  { code: 'hi', name: 'Hindi', native_name: 'हिंदी', is_default: 0, sort_order: 3 },
];

async function ensureDefaultLanguages() {
  const row = await db.queryOne('SELECT COUNT(*) AS cnt FROM translator_languages');
  if (Number(row?.cnt || 0) > 0) return;
  const now = db.nowSql();
  for (const lang of DEFAULT_LANGUAGES) {
    await db.execute(
      `INSERT INTO translator_languages (code, name, native_name, is_default, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [lang.code, lang.name, lang.native_name, lang.is_default, lang.sort_order, now]
    );
  }
}

async function seedIfEmpty({ force = false } = {}) {
  copySeedAssets();
  await ensureDefaultLanguages();
  const existing = await db.queryOne('SELECT COUNT(*) AS cnt FROM wards');
  if (!force && Number(existing?.cnt || 0) > 0) {
    return false;
  }

  console.log('[Seed] Populating Thane Samadhan 360 realistic dataset...');

  // 1. Wards
  const wardIdByCode = {};
  for (const w of WARDS_DATA) {
    const geo = JSON.stringify({ type: 'Polygon', coordinates: [w.ring] });
    await db.execute(
      `INSERT INTO wards (code, name_en, name_mr, name_hi, zone_number, center_lat, center_lng, population, prabhaag_office_address, helpline, geojson_polygon)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [w.code, w.name_en, w.name_mr, w.name_hi, w.zone, w.lat, w.lng, w.pop, w.addr, w.helpline, geo]
    );
    const row = await db.queryOne('SELECT id FROM wards WHERE code = ?', [w.code]);
    wardIdByCode[w.code] = row.id;
  }

  // 2. Categories
  const catByCode = {};
  for (const c of CATEGORIES_DATA) {
    await db.execute(
      `INSERT INTO categories (code, name_en, name_mr, name_hi, department, default_priority, sla_hours, icon, color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      c
    );
    catByCode[c[0]] = { department: c[4], priority: c[5], sla: c[6], name: c[1] };
  }

  // 3. Users
  const usersSeed = [
    ['9820111222', 'Priya Kulkarni', 'priya.k@example.in', 'CITIZEN', 'NPD', null, 'Citizen', null, 'en', null, null],
    ['9820111223', 'Amit Sawant', 'amit.s@example.in', 'CITIZEN', 'MJW', null, 'Citizen', null, 'mr', null, null],
    ['9820111224', 'Sneha Jadhav', 'sneha.j@example.in', 'CITIZEN', 'WGL', null, 'Citizen', null, 'mr', null, null],
    ['9820111225', 'Imran Shaikh', 'imran.s@example.in', 'CITIZEN', 'MBR', null, 'Citizen', null, 'hi', null, null],
    ['9820111226', 'Rohan Mhatre', 'rohan.m@example.in', 'CITIZEN', 'DVA', null, 'Citizen', null, 'en', null, null],

    ['9820333401', 'Rajesh Patil', 'rajesh.patil@thanecity.gov.in', 'FIELD_STAFF', 'MJW', 'PWD_ROADS', 'Junior Field Engineer', 'TMC-FS-101', 'mr', 19.2458, 72.9784],
    ['9820333402', 'Kiran Shinde', 'kiran.shinde@thanecity.gov.in', 'FIELD_STAFF', 'NPD', 'SOLID_WASTE', 'Sanitary Inspector', 'TMC-FS-102', 'mr', 19.1932, 72.9742],
    ['9820333403', 'Vikram More', 'vikram.more@thanecity.gov.in', 'FIELD_STAFF', 'WGL', 'ELECTRICAL', 'Electrical Technician', 'TMC-FS-103', 'en', 19.1981, 72.9504],
    ['9820333404', 'Sanjay Pawar', 'sanjay.pawar@thanecity.gov.in', 'FIELD_STAFF', 'KLW', 'WATER_SUPPLY', 'Water Line Supervisor', 'TMC-FS-104', 'mr', 19.2024, 73.0041],
    ['9820333405', 'Farhan Khan', 'farhan.khan@thanecity.gov.in', 'FIELD_STAFF', 'MBR', 'DRAINAGE', 'Drainage Field Officer', 'TMC-FS-105', 'hi', 19.1795, 73.0252],
    ['9820333406', 'Deepak Bhoir', 'deepak.bhoir@thanecity.gov.in', 'FIELD_STAFF', 'DVA', 'WATER_SUPPLY', 'Tanker & Supply Supervisor', 'TMC-FS-106', 'mr', 19.1886, 73.0468],
    ['9820333407', 'Nitin Gaikwad', 'nitin.gaikwad@thanecity.gov.in', 'FIELD_STAFF', 'VTK', 'PWD_ROADS', 'Road Maintenance Inspector', 'TMC-FS-107', 'en', 19.2112, 72.9675],

    ['9820555601', 'Suresh Deshmukh', 's.deshmukh@thanecity.gov.in', 'WARD_OFFICER', 'MJW', 'PWD_ROADS', 'Ward Officer — Majhiwada-Manpada', 'TMC-WO-201', 'en', null, null],
    ['9820555602', 'Kavita Gokhale', 'k.gokhale@thanecity.gov.in', 'WARD_OFFICER', 'NPD', 'SOLID_WASTE', 'Ward Officer — Naupada-Kopri', 'TMC-WO-202', 'mr', null, null],
    ['9820555603', 'Prakash Rane', 'p.rane@thanecity.gov.in', 'WARD_OFFICER', 'WGL', 'ELECTRICAL', 'Ward Officer — Wagle & Lokmanya', 'TMC-WO-203', 'en', null, null],
    ['9820555604', 'Anjali Chavan', 'a.chavan@thanecity.gov.in', 'WARD_OFFICER', 'KLW', 'WATER_SUPPLY', 'Ward Officer — Kalwa & Uthalsar', 'TMC-WO-204', 'mr', null, null],
    ['9820555605', 'Tariq Siddiqui', 't.siddiqui@thanecity.gov.in', 'WARD_OFFICER', 'MBR', 'DRAINAGE', 'Ward Officer — Mumbra & Diva', 'TMC-WO-205', 'hi', null, null],

    ['9820777801', 'Milind Kulkarni', 'm.kulkarni@thanecity.gov.in', 'DEPT_OFFICER', 'VTK', 'PWD_ROADS', 'Deputy Municipal Commissioner (Engg.)', 'TMC-DO-301', 'en', null, null],
    ['9820777802', 'Sunita Narkar', 's.narkar@thanecity.gov.in', 'DEPT_OFFICER', 'NPD', 'SOLID_WASTE', 'Deputy Municipal Commissioner (Health)', 'TMC-DO-302', 'mr', null, null],

    ['9820999001', 'Dr. Meera Joshi', 'commissioner@thanecity.gov.in', 'COMMISSIONER', 'VTK', 'GENERAL', 'Municipal Commissioner — TMC', 'TMC-IAS-001', 'en', null, null],
    ['9820999002', 'Raghavendra Rao', 'it.admin@thanecity.gov.in', 'ADMIN', 'VTK', 'GENERAL', 'Chief Smart City Officer', 'TMC-ADM-002', 'en', null, null],
  ];

  const userIdByPhone = {};
  for (const u of usersSeed) {
    await db.execute(
      `INSERT INTO users (phone, full_name, email, role, ward_id, department, designation, employee_code, preferred_lang, last_lat, last_lng, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u[0], u[1], u[2], u[3], wardIdByCode[u[4]], u[5], u[6], u[7], u[8], u[9], u[10], u[9] ? hoursAgo(0.2) : null]
    );
    const row = await db.queryOne('SELECT id FROM users WHERE phone = ?', [u[0]]);
    userIdByPhone[u[0]] = row.id;
  }

  // 4. Routing Rules
  const wardOfficerMap = {
    MJW: '9820555601', NPD: '9820555602', WGL: '9820555603', LKM: '9820555603',
    VTK: '9820555601', UTH: '9820555604', KLW: '9820555604', MBR: '9820555605', DVA: '9820555605',
  };
  const depts = ['PWD_ROADS', 'STORM_WATER', 'SOLID_WASTE', 'WATER_SUPPLY', 'ELECTRICAL', 'TRAFFIC_CELL', 'DRAINAGE', 'GARDEN_TREE'];
  for (const wCode of Object.keys(wardIdByCode)) {
    for (const dept of depts) {
      await db.execute(
        `INSERT INTO routing_rules (ward_id, department, ward_officer_id, auto_assign_field, escalation_l2_user_id, escalation_l3_user_id)
         VALUES (?, ?, ?, 1, ?, ?)`,
        [
          wardIdByCode[wCode],
          dept,
          userIdByPhone[wardOfficerMap[wCode]],
          dept === 'SOLID_WASTE' ? userIdByPhone['9820777802'] : userIdByPhone['9820777801'],
          userIdByPhone['9820999001'],
        ]
      );
    }
  }

  // 5. QR Assets
  const qrAssets = [
    ['TS360:ASSET:TMC-NPD-BIN-101', 'WASTE_BIN', 'Talao Pali East Smart Twin Bin', 'NPD', 'SANITATION', 'Near Masunda Lake Promenade, Naupada', 19.1941, 72.9762],
    ['TS360:ASSET:TMC-MJW-RD-204', 'ROAD_POINT', 'Ghodbunder Service Rd — Manpada Junction', 'MJW', 'POTHOLE', 'Opp. R-Mall, Ghodbunder Road, Manpada', 19.2435, 72.9768],
    ['TS360:ASSET:TMC-WGL-SL-309', 'STREETLIGHT', 'LED Pole #309 — Wagle Road No. 16', 'WGL', 'STREETLIGHT', 'Near Ashar IT Park, Road No. 16, Wagle Estate', 19.1972, 72.9496],
    ['TS360:ASSET:TMC-VTK-DR-118', 'DRAIN_NODE', 'Stormwater Chamber #118 — Pokhran Rd 2', 'VTK', 'DRAINAGE', 'Near Bethany Hospital, Vartak Nagar', 19.2145, 72.9668],
    ['TS360:ASSET:TMC-DVA-WP-401', 'WATER_POINT', 'Diva East Dativali Tanker Delivery Point', 'DVA', 'WATER_POINT' === 'WATER_POINT' ? 'WATER_SUPPLY' : 'OTHER', 'Ganesh Nagar Main Tanker Stand, Diva (E)', 19.1912, 73.0528],
    ['TS360:ASSET:TMC-MBR-WP-405', 'WATER_POINT', 'Kausa Amrut Nagar Tanker Delivery Point', 'MBR', 'WATER_SUPPLY', 'Amrut Nagar Masjid Chowk, Mumbra', 19.1718, 73.0282],
    ['TS360:ASSET:TMC-KLW-TS-212', 'TRAFFIC_SIGNAL', 'Kalwa Naka 4-Way Smart Signal', 'KLW', 'TRAFFIC', 'Mumbai-Pune Old Hwy, Kalwa Naka', 19.1986, 72.9968],
    ['TS360:ASSET:TMC-MJW-WP-409', 'WATER_POINT', 'Kasarvadavali ESR Tanker Bay', 'MJW', 'WATER_SUPPLY', 'Near Hypercity, Kasarvadavali, GB Road', 19.2662, 72.9695],
    ['TS360:ASSET:TMC-UTH-BIN-142', 'WASTE_BIN', 'Castle Mill Naka Community Compactor', 'UTH', 'SANITATION', 'Castle Mill Circle, Uthalsar', 19.2062, 72.9838],
    ['TS360:ASSET:TMC-LKM-PT-088', 'PUBLIC_TOILET', 'Lokmanya Nagar Bus Depot Public Toilet', 'LKM', 'SANITATION', 'TMT Bus Depot, Lokmanya Nagar', 19.2118, 72.9518],
  ];
  for (const a of qrAssets) {
    await db.execute(
      `INSERT INTO qr_assets (qr_code, asset_type, label, ward_id, default_category_code, address, lat, lng, scan_count, last_scanned_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [a[0], a[1], a[2], wardIdByCode[a[3]], a[4], a[5], a[6], a[7], Math.floor(Math.random() * 45) + 5, hoursAgo(3)]
    );
  }

  // 6. Complaints (26 rich tickets)
  const complaintsSeed = [
    // Resolved with real before/after photos!
    {
      ticket: 'TMC-2026-00101', cat: 'POTHOLE', ward: 'MJW', citizen: '9820111223', name: 'Amit Sawant',
      title: 'Deep pothole near Manpada flyover exit',
      desc: 'Large asphalt pothole causing sudden braking for two-wheelers exiting Manpada flyover towards Kasarvadavali.',
      addr: 'Ghodbunder Road Service Lane, Manpada', landmark: 'Near R-Mall Gate 2',
      lat: 19.2435, lng: 72.9768, ch: 'QR', qr: 'TS360:ASSET:TMC-MJW-RD-204', prio: 'HIGH',
      status: 'RESOLVED', officer: '9820555601', field: '9820333401', ageH: 72, resAfterH: 18,
      qrVer: 1, gpsVer: 1, gpsDist: 14, lang: 'en',
      resNote: 'Cold-mix asphalt patching completed and roller-compacted. Road surface verified level.',
      photos: [
        ['BEFORE', '/uploads/sample-pothole-before.jpg', 'Field inspection before repair'],
        ['AFTER', '/uploads/sample-pothole-after.jpg', 'Compacted asphalt patch completed'],
      ],
      fb: [5, 'Prompt repair within 18 hours! The before/after photos gave full confidence.', 'POSITIVE'],
    },
    {
      ticket: 'TMC-2026-00102', cat: 'SANITATION', ward: 'NPD', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Overflowing twin waste bin at Talao Pali promenade',
      desc: 'Both green and blue bins near the eastern walking track are overflowing since morning rush.',
      addr: 'Masunda Lake Promenade East, Naupada', landmark: 'Opp. Gadkari Rangayatan',
      lat: 19.1941, lng: 72.9762, ch: 'MOBILE', qr: 'TS360:ASSET:TMC-NPD-BIN-101', prio: 'MEDIUM',
      status: 'CLOSED', officer: '9820555602', field: '9820333402', ageH: 54, resAfterH: 5.5,
      qrVer: 1, gpsVer: 1, gpsDist: 8, lang: 'en',
      resNote: 'Ghanta Gadi cleared waste, area swept and disinfected, extra evening pickup scheduled.',
      photos: [
        ['BEFORE', '/uploads/sample-sanitation-before.jpg', 'Overflowing waste bins logged'],
        ['AFTER', '/uploads/sample-sanitation-after.jpg', 'Cleared & swept sidewalk'],
      ],
      fb: [5, 'Very clean and fast turnaround by the Naupada sanitation team.', 'POSITIVE'],
    },
    // Active Hotspot 1: Ghodbunder / Manpada cluster
    {
      ticket: 'TMC-2026-00103', cat: 'POTHOLE', ward: 'MJW', citizen: '9820111223', name: 'Amit Sawant',
      title: 'Cracked road patch near Tikuji-ni-Wadi turn',
      desc: 'Surface disintegration after heavy truck movement creating dust and uneven ride.',
      addr: 'Chitalsar Manpada Junction, Thane West', landmark: 'Near Happy Valley entrance',
      lat: 19.2421, lng: 72.9749, ch: 'WEB', prio: 'MEDIUM',
      status: 'IN_PROGRESS', officer: '9820555601', field: '9820333401', ageH: 38,
      qrVer: 1, gpsVer: 1, gpsDist: 22, lang: 'en',
      photos: [['CITIZEN', '/uploads/sample-pothole-before.jpg', 'Citizen submitted road view']],
    },
    {
      ticket: 'TMC-2026-00104', cat: 'WATERLOGGING', ward: 'MJW', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Stagnant water near Kapurbawdi–Manpada bus bay',
      desc: 'Blocked roadside culvert causing ankle-deep water accumulation near the TMT bus stop.',
      addr: 'Ghodbunder Road, Manpada Bus Stop', landmark: 'Below Kapurbawdi Metro Pillar 42',
      lat: 19.2448, lng: 72.9781, ch: 'WHATSAPP', prio: 'CRITICAL',
      status: 'VERIFIED', officer: '9820555601', field: '9820333401', ageH: 14, breached: 1, esc: 2,
      qrVer: 0, gpsVer: 1, gpsDist: 31, lang: 'en',
    },
    {
      ticket: 'TMC-2026-00105', cat: 'TRAFFIC', ward: 'MJW', citizen: '9820111226', name: 'Rohan Mhatre',
      title: 'Pedestrian signal blinking amber at Manpada',
      desc: 'Zebra crossing countdown timer stuck; school children struggling to cross during morning peak.',
      addr: 'Manpada Junction, Ghodbunder Road', landmark: 'Near D-Mart',
      lat: 19.2439, lng: 72.9761, ch: 'MOBILE', prio: 'HIGH',
      status: 'ASSIGNED', officer: '9820555601', field: '9820333401', ageH: 5.5,
      lang: 'en',
    },
    // Active Hotspot 2: Wagle Estate Road 16
    {
      ticket: 'TMC-2026-00106', cat: 'STREETLIGHT', ward: 'WGL', citizen: '9820111224', name: 'Sneha Jadhav',
      title: 'वागळे इस्टेट रोड क्र. १६ वर तीन पथदिवे बंद',
      desc: 'आशर आयटी पार्क समोरील तीन एलईडी पथदिवे दोन दिवसांपासून बंद आहेत. रात्री अंधारामुळे प्रवाशांना त्रास होतो.',
      addr: 'Road No. 16, Wagle Industrial Estate', landmark: 'Opp. Ashar IT Park',
      lat: 19.1972, lng: 72.9496, ch: 'QR', qr: 'TS360:ASSET:TMC-WGL-SL-309', prio: 'HIGH',
      status: 'IN_PROGRESS', officer: '9820555603', field: '9820333403', ageH: 20,
      qrVer: 1, gpsVer: 1, gpsDist: 11, lang: 'mr',
    },
    {
      ticket: 'TMC-2026-00107', cat: 'DRAINAGE', ward: 'WGL', citizen: '9820111224', name: 'Sneha Jadhav',
      title: 'Loose manhole cover rattling on Road No. 16',
      desc: 'Cast-iron cover shifted slightly near the bus lane, posing a hazard to cyclists.',
      addr: 'Road No. 16, Near Ambica Nagar', landmark: 'Next to ICICI ATM',
      lat: 19.1964, lng: 72.9481, ch: 'WEB', prio: 'CRITICAL',
      status: 'ASSIGNED', officer: '9820555603', field: '9820333403', ageH: 28, breached: 1, esc: 1,
      lang: 'en',
    },
    {
      ticket: 'TMC-2026-00108', cat: 'SANITATION', ward: 'WGL', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Uncollected garden trimmings near IT Park lane',
      desc: 'Dry branch heap stacked along footpath after private society trimming.',
      addr: 'Wagle Estate Sector 2, Lane 4', landmark: 'Behind Centrum Park',
      lat: 19.1983, lng: 72.9508, ch: 'WHATSAPP', prio: 'LOW',
      status: 'SUBMITTED', officer: '9820555603', field: null, ageH: 3,
      lang: 'en',
    },
    // Overdue & NOT yet escalated (so "Run SLA Sweep" immediately demonstrates live escalation!)
    {
      ticket: 'TMC-2026-00109', cat: 'WATER_SUPPLY', ward: 'DVA', citizen: '9820111226', name: 'Rohan Mhatre',
      title: 'Low water pressure in Ganesh Nagar, Diva East',
      desc: 'Morning supply dropped below 20 minutes for the last two days across 4 chawls.',
      addr: 'Ganesh Nagar, Dativali Road, Diva (E)', landmark: 'Near Tanker Stand 401',
      lat: 19.1912, lng: 73.0528, ch: 'QR', qr: 'TS360:ASSET:TMC-DVA-WP-401', prio: 'HIGH',
      status: 'ASSIGNED', officer: '9820555605', field: '9820333406', ageH: 15, breached: 0, esc: 0,
      lang: 'en',
    },
    // Mumbra, Kalwa, Vartak, Uthalsar, Lokmanya, Naupada
    {
      ticket: 'TMC-2026-00110', cat: 'DRAINAGE', ward: 'MBR', citizen: '9820111225', name: 'Imran Shaikh',
      title: 'कौसा अमृत नगर नाली चोक और बदबू',
      desc: 'मस्जिद चौक के पास मुख्य नाली में प्लास्टिक फंसने से पानी सड़क पर आ रहा है। कृपया तुरंत सफाई करें।',
      addr: 'Amrut Nagar Main Road, Kausa, Mumbra', landmark: 'Near Kausa Masjid Chowk',
      lat: 19.1718, lng: 73.0282, ch: 'WHATSAPP', prio: 'HIGH',
      status: 'IN_PROGRESS', officer: '9820555605', field: '9820333405', ageH: 9,
      gpsVer: 1, gpsDist: 19, lang: 'hi',
    },
    {
      ticket: 'TMC-2026-00111', cat: 'WATER_SUPPLY', ward: 'MBR', citizen: '9820111225', name: 'Imran Shaikh',
      title: 'Minor pipeline joint leakage near Shilphata Rd',
      desc: 'Clean drinking water dripping continuously from an exposed valve chamber.',
      addr: 'Old Mumbai-Pune Hwy, Mumbra', landmark: 'Opp. Darul Falah',
      lat: 19.1802, lng: 73.0214, ch: 'MOBILE', prio: 'HIGH',
      status: 'RESOLVED', officer: '9820555605', field: '9820333405', ageH: 96, resAfterH: 8,
      gpsVer: 1, gpsDist: 12, lang: 'hi',
      resNote: 'Gasket replaced and valve chamber resealed.',
      fb: [4, 'Leakage stopped quickly. Good response.', 'POSITIVE'],
    },
    {
      ticket: 'TMC-2026-00112', cat: 'TRAFFIC', ward: 'KLW', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Kalwa Naka signal red phase stuck on East arm',
      desc: 'Traffic backing up onto New Kalwa Bridge due to controller timing fault.',
      addr: 'Kalwa Naka Junction', landmark: 'Near Kalwa Bridge East',
      lat: 19.1986, lng: 72.9968, ch: 'QR', qr: 'TS360:ASSET:TMC-KLW-TS-212', prio: 'CRITICAL',
      status: 'RESOLVED', officer: '9820555604', field: '9820333404', ageH: 48, resAfterH: 3.5,
      qrVer: 1, gpsVer: 1, gpsDist: 6, lang: 'en',
      resNote: 'Signal controller module reset and timing synchronized with Traffic Police.',
      fb: [5, 'Fixed before evening rush hour. Excellent coordination!', 'POSITIVE'],
    },
    {
      ticket: 'TMC-2026-00113', cat: 'WATER_SUPPLY', ward: 'KLW', citizen: '9820111226', name: 'Rohan Mhatre',
      title: 'Turbid tap water reported in Manisha Nagar',
      desc: 'Slight brownish discoloration during first 10 minutes of evening supply.',
      addr: 'Manisha Nagar Gate 3, Kalwa', landmark: 'Near Shivaji Hospital Rd',
      lat: 19.2054, lng: 73.0082, ch: 'WEB', prio: 'HIGH',
      status: 'VERIFIED', officer: '9820555604', field: '9820333404', ageH: 6,
      gpsVer: 1, gpsDist: 25, lang: 'en',
    },
    {
      ticket: 'TMC-2026-00114', cat: 'TREE_FALL', ward: 'VTK', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Low-hanging broken gulmohar branch on Pokhran Rd 1',
      desc: 'Large branch cracked and resting near overhead cable; needs urgent pruning.',
      addr: 'Pokhran Road No. 1, Vartak Nagar', landmark: 'Near Singhania School',
      lat: 19.2082, lng: 72.9648, ch: 'MOBILE', prio: 'CRITICAL',
      status: 'ASSIGNED', officer: '9820555601', field: '9820333407', ageH: 2.5,
      lang: 'en',
    },
    {
      ticket: 'TMC-2026-00115', cat: 'DRAINAGE', ward: 'VTK', citizen: '9820111223', name: 'Amit Sawant',
      title: 'Desilting required at Bethany Hospital chamber',
      desc: 'Silt build-up observed inside stormwater grating after last week cleaning.',
      addr: 'Pokhran Road No. 2, Vartak Nagar', landmark: 'Outside Bethany Hospital',
      lat: 19.2145, lng: 72.9668, ch: 'QR', qr: 'TS360:ASSET:TMC-VTK-DR-118', prio: 'MEDIUM',
      status: 'RESOLVED', officer: '9820555601', field: '9820333407', ageH: 140, resAfterH: 12,
      qrVer: 1, gpsVer: 1, gpsDist: 10, lang: 'en',
      resNote: 'Suction jetting completed and grating reinstalled.',
      fb: [4, 'Satisfied with cleanup.', 'POSITIVE'],
    },
    {
      ticket: 'TMC-2026-00116', cat: 'SANITATION', ward: 'UTH', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Castle Mill compactor door hinge damaged',
      desc: 'Hopper flap stays slightly open causing odor near the bus stop.',
      addr: 'Castle Mill Circle, Uthalsar', landmark: 'Near Civil Hospital Rd',
      lat: 19.2062, lng: 72.9838, ch: 'QR', qr: 'TS360:ASSET:TMC-UTH-BIN-142', prio: 'MEDIUM',
      status: 'REOPENED', officer: '9820555604', field: '9820333402', ageH: 30, breached: 1, esc: 1,
      gpsVer: 1, gpsDist: 17, lang: 'en',
    },
    {
      ticket: 'TMC-2026-00117', cat: 'STREETLIGHT', ward: 'LKM', citizen: '9820111224', name: 'Sneha Jadhav',
      title: 'लोकमान्य नगर पाडा क्र. ३ गल्लीतील दिवा बंद',
      desc: 'शाळेच्या मागील गल्लीत पथदिवा बंद आहे.',
      addr: 'Pada No. 3, Lokmanya Nagar', landmark: 'Near TMC School 18',
      lat: 19.2098, lng: 72.9482, ch: 'WHATSAPP', prio: 'MEDIUM',
      status: 'RESOLVED', officer: '9820555603', field: '9820333403', ageH: 120, resAfterH: 19,
      gpsVer: 1, gpsDist: 15, lang: 'mr',
      resNote: 'LED driver replaced and timer relay tested.',
      fb: [5, 'छान काम झाले, धन्यवाद!', 'POSITIVE'],
    },
    {
      ticket: 'TMC-2026-00118', cat: 'SANITATION', ward: 'LKM', citizen: '9820111224', name: 'Sneha Jadhav',
      title: 'Water tap broken inside depot public toilet',
      desc: 'Washbasin tap needs replacement; caretakers requested plumbing support.',
      addr: 'TMT Bus Depot, Lokmanya Nagar', landmark: 'Platform 2',
      lat: 19.2118, lng: 72.9518, ch: 'QR', qr: 'TS360:ASSET:TMC-LKM-PT-088', prio: 'MEDIUM',
      status: 'ASSIGNED', officer: '9820555603', field: '9820333402', ageH: 4,
      lang: 'en',
    },
    {
      ticket: 'TMC-2026-00119', cat: 'POTHOLE', ward: 'NPD', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Paver blocks uneven near Ram Maruti Road cross',
      desc: 'Several footpath paver blocks sank near utility duct cover.',
      addr: 'Ram Maruti Road, Naupada', landmark: 'Near Gajanan Vada Pav',
      lat: 19.1888, lng: 72.9718, ch: 'WEB', prio: 'LOW',
      status: 'RESOLVED', officer: '9820555602', field: '9820333407', ageH: 180, resAfterH: 36,
      gpsVer: 1, gpsDist: 9, lang: 'en',
      resNote: 'Paver blocks re-leveled on sand bedding.',
      fb: [3, 'Work is fine, took almost two days.', 'NEUTRAL'],
    },
    {
      ticket: 'TMC-2026-00120', cat: 'OTHER', ward: 'NPD', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Unauthorized flex banner on Kopri ROB railing',
      desc: 'Large commercial banner obstructing cyclist visibility at the ramp bend.',
      addr: 'Kopri Bridge West Approach, Thane (E)', landmark: 'Near Anand Nagar Octroi',
      lat: 19.1824, lng: 72.9812, ch: 'MOBILE', prio: 'LOW',
      status: 'SUBMITTED', officer: '9820555602', field: null, ageH: 7,
      lang: 'en',
    },
    {
      ticket: 'TMC-2026-00121', cat: 'STREETLIGHT', ward: 'MJW', citizen: '9820111223', name: 'Amit Sawant',
      title: 'Flickering high-mast lamp at Hiranandani Circle',
      desc: 'Two fixtures on the 16m high-mast tower flicker intermittently.',
      addr: 'Hiranandani Estate Gate, Patlipada', landmark: 'Rodas Enclave Circle',
      lat: 19.2546, lng: 72.9822, ch: 'WEB', prio: 'MEDIUM',
      status: 'RESOLVED', officer: '9820555601', field: '9820333403', ageH: 210, resAfterH: 14,
      gpsVer: 1, gpsDist: 20, lang: 'en',
      resNote: 'Replaced ballast & 2x200W LED floodlight modules.',
      fb: [5, 'Bright and steady again.', 'POSITIVE'],
    },
    {
      ticket: 'TMC-2026-00122', cat: 'POTHOLE', ward: 'DVA', citizen: '9820111226', name: 'Rohan Mhatre',
      title: 'Potholes along Diva-Agasan feeder road',
      desc: 'Multiple shallow potholes slowing morning auto-rickshaws near station.',
      addr: 'Agasan Road, Diva East', landmark: 'Near BR Nagar Arch',
      lat: 19.1862, lng: 73.0475, ch: 'WHATSAPP', prio: 'HIGH',
      status: 'IN_PROGRESS', officer: '9820555605', field: '9820333406', ageH: 42,
      gpsVer: 1, gpsDist: 28, lang: 'en',
    },
    {
      ticket: 'TMC-2026-00123', cat: 'SANITATION', ward: 'MBR', citizen: '9820111225', name: 'Imran Shaikh',
      title: 'Delayed morning Ghanta Gadi in Tanwar Nagar',
      desc: 'Collection van skipped lane 7 twice this week.',
      addr: 'Tanwar Nagar, Kausa, Mumbra', landmark: 'Near Symbiosis School',
      lat: 19.1748, lng: 73.0308, ch: 'MOBILE', prio: 'MEDIUM',
      status: 'RESOLVED', officer: '9820555605', field: '9820333405', ageH: 160, resAfterH: 11,
      gpsVer: 1, gpsDist: 14, lang: 'hi',
      resNote: 'Route GPS audited; backup vehicle assigned to lane 7 at 7:30 AM.',
      fb: [2, 'It resumed today, but took two complaints to fix the delay.', 'NEGATIVE'],
    },
    {
      ticket: 'TMC-2026-00124', cat: 'WATERLOGGING', ward: 'KLW', citizen: '9820111226', name: 'Rohan Mhatre',
      title: 'Minor waterlogging at Kharegaon railway underpass',
      desc: 'Sump pump float switch tripped; water cleared partially.',
      addr: 'Kharegaon Subway, Kalwa', landmark: 'Near Parsik Nagar Rd',
      lat: 19.2089, lng: 73.0124, ch: 'WEB', prio: 'HIGH',
      status: 'CLOSED', officer: '9820555604', field: '9820333404', ageH: 240, resAfterH: 4,
      gpsVer: 1, gpsDist: 18, lang: 'en',
      resNote: 'Sump pump restarted, float switch replaced.',
      fb: [5, 'Super fast response before office commute!', 'POSITIVE'],
    },
    {
      ticket: 'TMC-2026-00125', cat: 'STREETLIGHT', ward: 'UTH', citizen: '9820111222', name: 'Priya Kulkarni',
      title: 'Dark stretch near Vrindavan Society bus stop',
      desc: 'Two consecutive poles unlit since evening.',
      addr: 'Vrindavan Society Main Rd, Uthalsar', landmark: 'Gate 1',
      lat: 19.2115, lng: 72.9875, ch: 'WEB', prio: 'MEDIUM',
      status: 'SUBMITTED', officer: '9820555604', field: null, ageH: 1.5,
      lang: 'en',
    },
    {
      ticket: 'TMC-2026-00126', cat: 'POTHOLE', ward: 'VTK', citizen: '9820111223', name: 'Amit Sawant',
      title: 'Utility trench patch settled near Koram Mall',
      desc: 'Backfilled telecom trench sunk by ~3 inches along left lane.',
      addr: 'Samata Nagar Service Road, Vartak Nagar', landmark: 'Opp. Korum Mall',
      lat: 19.2038, lng: 72.9662, ch: 'MOBILE', prio: 'MEDIUM',
      status: 'ASSIGNED', officer: '9820555601', field: '9820333407', ageH: 10,
      lang: 'en',
    },
  ];

  const complaintIdByTicket = {};
  for (const c of complaintsSeed) {
    const cat = catByCode[c.cat];
    const createdAt = hoursAgo(c.ageH);
    const slaDue = hoursFrom(createdAt, cat.sla);
    const resolvedAt = c.resAfterH ? hoursFrom(createdAt, c.resAfterH) : null;
    const closedAt = c.status === 'CLOSED' && resolvedAt ? hoursFrom(resolvedAt, 4) : null;
    const res = await db.execute(
      `INSERT INTO complaints
       (ticket_no, citizen_id, citizen_name, citizen_phone, category_code, department, title, description,
        ward_id, address, landmark, lat, lng, channel, qr_asset_code, priority, status,
        assigned_officer_id, assigned_field_id, sla_hours, sla_due_at, sla_breached, escalation_level,
        qr_verified, qr_verified_at, gps_verified, gps_verify_distance_m, resolution_notes,
        resolved_at, closed_at, language, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        c.ticket, userIdByPhone[c.citizen] || null, c.name, c.citizen, c.cat, cat.department, c.title, c.desc,
        wardIdByCode[c.ward], c.addr, c.landmark || null, c.lat, c.lng, c.ch, c.qr || null, c.prio, c.status,
        c.officer ? userIdByPhone[c.officer] : null, c.field ? userIdByPhone[c.field] : null,
        cat.sla, slaDue, c.breached ? 1 : 0, c.esc || 0,
        c.qrVer ? 1 : 0, c.qrVer ? hoursFrom(createdAt, 1.5) : null,
        c.gpsVer ? 1 : 0, c.gpsDist || null, c.resNote || null,
        resolvedAt, closedAt, c.lang || 'en', createdAt, resolvedAt || createdAt,
      ]
    );
    const cid = res.insertId;
    complaintIdByTicket[c.ticket] = cid;

    // Timeline updates
    await db.execute(
      `INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, to_status, note, created_at)
       VALUES (?, ?, 'CITIZEN', 'CREATED', 'SUBMITTED', ?, ?)`,
      [cid, c.name, `Complaint filed via ${c.ch}. Auto-routed to ${c.ward} Ward (SLA ${cat.sla}h).`, createdAt]
    );
    if (c.field) {
      const fUser = usersSeed.find((u) => u[0] === c.field);
      await db.execute(
        `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at)
         VALUES (?, ?, 'GIS Routing Engine', 'SYSTEM', 'ASSIGNED', 'SUBMITTED', 'ASSIGNED', ?, ?)`,
        [cid, userIdByPhone[c.officer] || null, `Auto-assigned to ${fUser[1]} (${fUser[6]}).`, hoursFrom(createdAt, 0.2)]
      );
    }
    if (c.gpsVer) {
      const fUser = usersSeed.find((u) => u[0] === c.field);
      await db.execute(
        `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, lat, lng, created_at)
         VALUES (?, ?, ?, 'FIELD_STAFF', 'VERIFIED', 'ASSIGNED', 'VERIFIED', ?, ?, ?, ?)`,
        [
          cid, userIdByPhone[c.field] || null, fUser ? fUser[1] : 'Field Staff',
          `On-site verification completed (${c.gpsDist}m from pin${c.qrVer ? ', QR asset verified' : ''}).`,
          c.lat, c.lng, hoursFrom(createdAt, 1.5),
        ]
      );
    }
    if (c.esc) {
      const toName = c.esc >= 2 ? 'Milind Kulkarni (DMC Engg.)' : 'Ward Officer';
      await db.execute(
        `INSERT INTO escalation_logs (complaint_id, from_level, to_level, escalated_to_name, reason, created_at)
         VALUES (?, 0, ?, ?, 'Automated SLA breach escalation triggered by monitor', ?)`,
        [cid, c.esc, toName, hoursFrom(slaDue, 0.5)]
      );
      await db.execute(
        `INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, note, created_at)
         VALUES (?, 'SLA Monitor Engine', 'SYSTEM', 'ESCALATED', ?, ?)`,
        [cid, `Escalated to Level ${c.esc} (${toName}) due to SLA breach.`, hoursFrom(slaDue, 0.5)]
      );
    }
    if (resolvedAt) {
      const fUser = usersSeed.find((u) => u[0] === c.field);
      await db.execute(
        `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at)
         VALUES (?, ?, ?, 'FIELD_STAFF', 'RESOLVED', 'IN_PROGRESS', 'RESOLVED', ?, ?)`,
        [cid, userIdByPhone[c.field] || null, fUser ? fUser[1] : 'Field Staff', c.resNote, resolvedAt]
      );
    }
    if (c.photos) {
      for (const p of c.photos) {
        await db.execute(
          `INSERT INTO complaint_photos (complaint_id, stage, file_url, caption, lat, lng, captured_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [cid, p[0], p[1], p[2], c.lat, c.lng, p[0] === 'AFTER' && resolvedAt ? resolvedAt : hoursFrom(createdAt, 1)]
        );
      }
    }
    if (c.fb && resolvedAt) {
      await db.execute(
        `INSERT INTO citizen_feedback (complaint_id, citizen_phone, rating, comment, sentiment, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [cid, c.citizen, c.fb[0], c.fb[1], c.fb[2], hoursFrom(resolvedAt, 2)]
      );
    }
  }

  // 7. Water Tankers & Deliveries
  const tankersSeed = [
    ['MH-04-GC-4102', 'Shankar Mhatre', '9820444001', 12000, 'DVA', 'Kalwa-Parsik MBR', 'IN_TRANSIT', 19.1932, 73.0340, 26.5],
    ['MH-04-GC-4108', 'Ganesh Koli', '9820444002', 10000, 'MBR', 'Mumbra Bypass ESR', 'IN_TRANSIT', 19.1760, 73.0225, 19.0],
    ['MH-04-GC-4115', 'Ramesh Yadav', '9820444003', 12000, 'MJW', 'Kasarvadavali ESR', 'DISPATCHED', 19.2640, 72.9712, 12.0],
    ['MH-04-GC-4121', 'Salim Sheikh', '9820444004', 10000, 'KLW', 'Kalwa-Parsik MBR', 'FILLING', 19.2042, 73.0110, 0],
    ['MH-04-GC-4129', 'Mahesh Surve', '9820444005', 10000, 'WGL', 'Indira Nagar ESR', 'IDLE', 19.1950, 72.9445, 0],
    ['MH-04-GC-4134', 'Dinesh Tare', '9820444006', 12000, 'NPD', 'Panchpakhadi GSR', 'IDLE', 19.1985, 72.9680, 0],
  ];
  const tankerIdByVeh = {};
  for (const t of tankersSeed) {
    const r = await db.execute(
      `INSERT INTO water_tankers (vehicle_no, driver_name, driver_phone, capacity_liters, home_ward_id, filling_station, status, current_lat, current_lng, speed_kmph, last_gps_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [t[0], t[1], t[2], t[3], wardIdByCode[t[4]], t[5], t[6], t[7], t[8], t[9], hoursAgo(0.05)]
    );
    tankerIdByVeh[t[0]] = r.insertId;
  }

  const deliveriesSeed = [
    ['TNK-2026-0301', 'MH-04-GC-4102', 'DVA', 'Rohan Mhatre', '9820111226', 'Ganesh Nagar CHS — Wing A/B', 'Dativali Rd, Diva East', 19.1912, 73.0528, 12000, 'TS360:ASSET:TMC-DVA-WP-401', '4821', 'IN_TRANSIT', 18, 1, null, 0, 0],
    ['TNK-2026-0302', 'MH-04-GC-4108', 'MBR', 'Imran Shaikh', '9820111225', 'Amrut Nagar Residents Forum', 'Masjid Chowk, Kausa, Mumbra', 19.1718, 73.0282, 10000, 'TS360:ASSET:TMC-MBR-WP-405', '7394', 'IN_TRANSIT', 11, 0.8, null, 0, 0],
    ['TNK-2026-0303', 'MH-04-GC-4115', 'MJW', 'Amit Sawant', '9820111223', 'Green Acres Phase II', 'Kasarvadavali, Ghodbunder Rd', 19.2598, 72.9765, 12000, 'TS360:ASSET:TMC-MJW-WP-409', '6150', 'DISPATCHED', 24, 0.3, null, 0, 0],
    ['TNK-2026-0304', null, 'DVA', 'Rohan Mhatre', '9820111226', 'Shanti Sadan Chawl Committee', 'Agasan Road, Diva East', 19.1852, 73.0556, 10000, null, '9042', 'REQUESTED', null, null, null, 0, 0],
    ['TNK-2026-0305', 'MH-04-GC-4129', 'WGL', 'Sneha Jadhav', '9820111224', 'Sahyadri Residency', 'Road No. 22, Wagle Estate', 19.1992, 72.9522, 10000, null, '2287', 'VERIFIED', 0, 6, 4.5, 1, 1],
  ];
  for (const d of deliveriesSeed) {
    await db.execute(
      `INSERT INTO tanker_deliveries
       (request_code, tanker_id, ward_id, requester_name, requester_phone, society_or_area, address,
        dest_lat, dest_lng, quantity_liters, qr_point_code, delivery_otp, status, eta_minutes,
        dispatched_at, delivered_at, verified_qr, verified_otp, verified_gps_distance_m, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        d[0], d[1] ? tankerIdByVeh[d[1]] : null, wardIdByCode[d[2]], d[3], d[4], d[5], d[6],
        d[7], d[8], d[9], d[10], d[11], d[12], d[13],
        d[14] ? hoursAgo(d[14]) : null, d[15] ? hoursAgo(d[15]) : null,
        d[16], d[17], d[16] ? 12 : null, hoursAgo(d[14] ? d[14] + 1 : 0.6),
      ]
    );
  }

  // 8. Welfare Schemes (EN / MR / HI)
  const schemesSeed = [
    {
      code: 'LADKI_BAHIN', cat: 'WOMEN', dept: 'Women & Child Development, Govt. of Maharashtra',
      title_en: 'Mukhyamantri Majhi Ladki Bahin Yojana',
      title_mr: 'मुख्यमंत्री माझी लाडकी बहीण योजना',
      title_hi: 'मुख्यमंत्री माझी लाड़की बहिन योजना',
      summary_en: 'Monthly direct financial assistance for eligible women residents of Maharashtra to strengthen economic independence and family nutrition.',
      summary_mr: 'महाराष्ट्रातील पात्र महिलांच्या आर्थिक स्वावलंबन व कुटुंब पोषणासाठी दरमहा थेट वित्तीय सहाय्य.',
      summary_hi: 'महाराष्ट्र की पात्र महिलाओं के आर्थिक सशक्तिकरण और परिवार पोषण हेतु मासिक प्रत्यक्ष वित्तीय सहायता।',
      benefit_en: '₹1,500 / month via DBT to Aadhaar-linked bank account',
      benefit_mr: 'आधार-संलग्न बँक खात्यात दरमहा ₹१,५०० थेट लाभ (DBT)',
      benefit_hi: 'आधार-लिंक्ड बैंक खाते में ₹1,500 / माह DBT द्वारा',
      elig: ['Female resident of Maharashtra (Thane)', 'Age between 21 and 65 years', 'Annual family income up to ₹2,50,000', 'Aadhaar-seeded bank account'],
      docs: ['Aadhaar Card', 'Domicile Certificate / 15-year Ration Card', 'Income Certificate (or Yellow/Orange Ration Card)', 'Bank Passbook', 'Passport Photo'],
      min_age: 21, max_age: 65, max_income: 250000, gender: 'FEMALE', group: 'WOMEN', url: 'https://ladakibahin.maharashtra.gov.in', count: 1420,
    },
    {
      code: 'MJPJAY', cat: 'HEALTH', dept: 'Public Health Department / TMC Health',
      title_en: 'Mahatma Jyotirao Phule Jan Arogya Yojana',
      title_mr: 'महात्मा ज्योतिराव फुले जन आरोग्य योजना',
      title_hi: 'महात्मा ज्योतिराव फुले जन आरोग्य योजना',
      summary_en: 'Cashless secondary and tertiary medical treatment coverage across empanelled hospitals in Thane and Maharashtra.',
      summary_mr: 'ठाणे व महाराष्ट्रातील संलग्न रुग्णालयांमध्ये कॅशलेस शस्त्रक्रिया व वैद्यकीय उपचार संरक्षण.',
      summary_hi: 'ठाणे और महाराष्ट्र के सूचीबद्ध अस्पतालों में कैशलेस चिकित्सा एवं सर्जरी सुरक्षा।',
      benefit_en: 'Up to ₹5,00,000 / family per year cashless cover',
      benefit_mr: 'प्रति कुटुंब प्रति वर्ष ₹५,००,००० पर्यंत कॅशलेस उपचार',
      benefit_hi: 'प्रति परिवार प्रति वर्ष ₹5,00,000 तक कैशलेस इलाज',
      elig: ['Resident of Maharashtra with valid Ration Card / Domicile', 'Covers all family members with zero age cap', 'Includes 1,356+ medical procedures'],
      docs: ['Aadhaar Card', 'Ration Card / Domicile Certificate', 'ABHA Health ID (optional)'],
      min_age: 0, max_age: 120, max_income: 1000000, gender: 'ALL', group: 'ALL', url: 'https://www.jeevandayee.gov.in', count: 980,
    },
    {
      code: 'PM_SVANIDHI', cat: 'LIVELIHOOD', dept: 'TMC Urban Poverty Alleviation Cell (NULM)',
      title_en: 'PM SVANidhi Street Vendor Micro-Credit',
      title_mr: 'पीएम स्वनिधी पथविक्रेता सूक्ष्म कर्ज योजना',
      title_hi: 'पीएम स्वनिधि स्ट्रीट वेंडर सूक्ष्म ऋण योजना',
      summary_en: 'Collateral-free working capital loans with 7% interest subsidy and digital cashback for registered Thane street vendors.',
      summary_mr: 'नोंदणीकृत ठाणे पथविक्रेत्यांसाठी तारणमुक्त खेळते भांडवल कर्ज, ७% व्याज अनुदान व डिजिटल कॅशबॅक.',
      summary_hi: 'पंजीकृत ठाणे स्ट्रीट वेंडरों के लिए बिना गारंटी कार्यशील पूंजी ऋण, 7% ब्याज सब्सिडी और डिजिटल कैशबैक।',
      benefit_en: '₹10,000 → ₹20,000 → ₹50,000 progressive collateral-free loan',
      benefit_mr: '₹१०,००० → ₹२०,००० → ₹५०,००० टप्प्याटप्प्याने तारणमुक्त कर्ज',
      benefit_hi: '₹10,000 → ₹20,000 → ₹50,000 क्रमिक बिना गारंटी ऋण',
      elig: ['Active street vendor in Thane Municipal limits', 'Certificate of Vending (CoV) or Letter of Recommendation (LoR)', 'Age 18 years or above'],
      docs: ['Aadhaar Card', 'Voter ID / PAN', 'TMC Vending Certificate / LoR', 'Active Bank Account & UPI'],
      min_age: 18, max_age: 75, max_income: 500000, gender: 'ALL', group: 'VENDOR', url: 'https://pmsvanidhi.mohua.gov.in', count: 615,
    },
    {
      code: 'TMC_DIVYANG', cat: 'SOCIAL', dept: 'TMC Social Development Department',
      title_en: 'TMC Divyang Kalyan & Assistive Aid Scheme',
      title_mr: 'ठामपा दिव्यांग कल्याण व साहित्य सहाय्य योजना',
      title_hi: 'TMC दिव्यांग कल्याण एवं सहायक उपकरण योजना',
      summary_en: 'Financial grant, motorized tricycles, hearing aids, and education scholarships for persons with benchmark disabilities residing in Thane.',
      summary_mr: 'ठाणे रहिवासी दिव्यांग नागरिकांसाठी अर्थसहाय्य, मोटाराइज्ड ट्रायसायकल, श्रवणयंत्र व शिष्यवृत्ती.',
      summary_hi: 'ठाणे निवासी दिव्यांग नागरिकों के लिए वित्तीय अनुदान, मोटराइज्ड ट्राइसाइकिल, श्रवण यंत्र और छात्रवृत्ति।',
      benefit_en: 'Up to ₹25,000 annual grant / free assistive device + 50% TMT pass',
      benefit_mr: '₹२५,००० पर्यंत वार्षिक सहाय्य / मोफत साहित्य + ५०% टीएमटी पास सवलत',
      benefit_hi: '₹25,000 तक वार्षिक अनुदान / नि:शुल्क उपकरण + 50% TMT पास छूट',
      elig: ['Minimum 40% benchmark disability (UDID card)', 'Thane resident for at least 3 years', 'Annual income below ₹3,00,000'],
      docs: ['UDID Card / Disability Certificate (40%+)', 'Aadhaar Card', 'Thane Residence Proof', 'Income Certificate', 'Bank Passbook'],
      min_age: 5, max_age: 90, max_income: 300000, gender: 'ALL', group: 'DIVYANG', url: 'https://thanecity.gov.in', count: 342,
    },
    {
      code: 'SENIOR_CARD', cat: 'SENIOR', dept: 'TMC Social Welfare & TMT Transport',
      title_en: 'TMC Senior Citizen Samman Card & Pension',
      title_mr: 'ठामपा ज्येष्ठ नागरिक सन्मान कार्ड व निवृत्तीवेतन',
      title_hi: 'TMC वरिष्ठ नागरिक सम्मान कार्ड एवं पेंशन',
      summary_en: 'Concessional TMT bus travel, priority OPD queues at TMC Chhatrapati Shivaji Maharaj Hospital, and Shravanbal pension facilitation.',
      summary_mr: 'टीएमटी बस प्रवासात सवलत, छत्रपती शिवाजी महाराज रुग्णालयात प्राधान्य ओपीडी व श्रावणबाळ पेन्शन सुविधा.',
      summary_hi: 'TMT बस यात्रा में छूट, छत्रपति शिवाजी महाराज अस्पताल में प्राथमिकता OPD और श्रवणबाल पेंशन सुविधा।',
      benefit_en: '50% TMT fare concession + priority health desk + ₹1,500/mo (if BPL)',
      benefit_mr: 'टीएमटी भाड्यात ५०% सवलत + प्राधान्य आरोग्य सेवा + ₹१,५००/महिना (पात्र असल्यास)',
      benefit_hi: 'TMT किराए में 50% छूट + प्राथमिकता स्वास्थ्य डेस्क + ₹1,500/माह (पात्रता पर)',
      elig: ['Age 60 years or above (65+ for Shravanbal pension)', 'Resident of Thane Municipal Corporation'],
      docs: ['Aadhaar Card / Age Proof', '2 Passport Photos', 'Thane Address Proof', 'Income Certificate (for pension)'],
      min_age: 60, max_age: 120, max_income: 1000000, gender: 'ALL', group: 'SENIOR', url: 'https://thanecity.gov.in', count: 784,
    },
    {
      code: 'PMAY_URBAN', cat: 'HOUSING', dept: 'TMC Housing & PMAY-U 2.0 Cell',
      title_en: 'Pradhan Mantri Awas Yojana — Urban 2.0',
      title_mr: 'प्रधानमंत्री आवास योजना — शहरी २.०',
      title_hi: 'प्रधानमंत्री आवास योजना — शहरी 2.0',
      summary_en: 'Interest subsidy and affordable housing allotment support for EWS, LIG, and MIG urban families without a pucca house.',
      summary_mr: 'पक्के घर नसलेल्या EWS, LIG व MIG शहरी कुटुंबांसाठी व्याज अनुदान व परवडणारी घरकुल योजना.',
      summary_hi: 'पक्का मकान न रखने वाले EWS, LIG और MIG शहरी परिवारों के लिए ब्याज सब्सिडी और किफायती आवास।',
      benefit_en: 'Up to ₹2,50,000 central/state subsidy assistance',
      benefit_mr: '₹२,५०,००० पर्यंत केंद्र/राज्य अनुदान सहाय्य',
      benefit_hi: '₹2,50,000 तक केंद्र/राज्य सब्सिडी सहायता',
      elig: ['No pucca house in family name anywhere in India', 'EWS (≤₹3L), LIG (≤₹6L), or MIG (≤₹9L) annual income', 'Age 18+'],
      docs: ['Aadhaar Card (all family members)', 'Income Certificate', 'PAN Card', 'Self-declaration of no pucca house', 'Bank Statement'],
      min_age: 18, max_age: 70, max_income: 900000, gender: 'ALL', group: 'ALL', url: 'https://pmay-urban.gov.in', count: 890,
    },
    {
      code: 'SAVITRIBAI_EDU', cat: 'EDUCATION', dept: 'TMC Education Board',
      title_en: 'Savitribai Phule Girl Student Scholarship',
      title_mr: 'सावित्रीबाई फुले विद्यार्थिनी शिष्यवृत्ती योजना',
      title_hi: 'सावित्रीबाई फुले छात्रा छात्रवृत्ति योजना',
      summary_en: 'Annual merit and attendance scholarship supporting girl students in TMC and aided schools for books, uniforms, and higher studies.',
      summary_mr: 'ठामपा व अनुदानित शाळांमधील विद्यार्थिनींना पुस्तके, गणवेश व उच्च शिक्षणासाठी वार्षिक शिष्यवृत्ती.',
      summary_hi: 'TMC एवं अनुदानित विद्यालयों की छात्राओं को पुस्तकों, गणवेश और उच्च शिक्षा हेतु वार्षिक छात्रवृत्ति।',
      benefit_en: '₹5,000 – ₹15,000 annual education grant',
      benefit_mr: '₹५,००० – ₹१५,००० वार्षिक शिक्षण अनुदान',
      benefit_hi: '₹5,000 – ₹15,000 वार्षिक शिक्षा अनुदान',
      elig: ['Female student enrolled in Std 8–12 / degree college in Thane', 'Minimum 75% school attendance', 'Annual family income ≤ ₹4,00,000'],
      docs: ['Student Aadhaar Card', 'Bonafide Certificate', 'Previous Marksheet', 'Income Certificate', 'Bank Account'],
      min_age: 12, max_age: 24, max_income: 400000, gender: 'FEMALE', group: 'STUDENT', url: 'https://thanecity.gov.in', count: 526,
    },
    {
      code: 'SANJAY_GANDHI', cat: 'SOCIAL', dept: 'Revenue & Social Justice Department',
      title_en: 'Sanjay Gandhi Niradhar Anudan Yojana',
      title_mr: 'संजय गांधी निराधार अनुदान योजना',
      title_hi: 'संजय गांधी निराधार अनुदान योजना',
      summary_en: 'Monthly social security pension for destitute individuals, widows, orphans, and single mothers below the income ceiling.',
      summary_mr: 'निराधार व्यक्ती, विधवा, अनाथ व एकल मातांसाठी दरमहा सामाजिक सुरक्षा निवृत्तीवेतन.',
      summary_hi: 'निराश्रित व्यक्तियों, विधवाओं, अनाथों और एकल माताओं के लिए मासिक सामाजिक सुरक्षा पेंशन।',
      benefit_en: '₹1,500 / month direct pension transfer',
      benefit_mr: 'दरमहा ₹१,५०० थेट पेन्शन जमा',
      benefit_hi: '₹1,500 / माह प्रत्यक्ष पेंशन हस्तांतरण',
      elig: ['Resident of Maharashtra for 15+ years', 'Age below 65 years', 'Annual family income up to ₹50,000 (or BPL)'],
      docs: ['Aadhaar Card', 'Domicile Certificate', 'Income Certificate / BPL Card', 'Age Proof', 'Supporting Category Certificate'],
      min_age: 18, max_age: 64, max_income: 100000, gender: 'ALL', group: 'ALL', url: 'https://sjsa.maharashtra.gov.in', count: 410,
    },
  ];

  for (const s of schemesSeed) {
    await db.execute(
      `INSERT INTO welfare_schemes
       (code, category, department, title_en, title_mr, title_hi, summary_en, summary_mr, summary_hi,
        benefit_en, benefit_mr, benefit_hi, eligibility_json, documents_json, apply_url,
        min_age, max_age, max_income, target_gender, target_group, interest_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        s.code, s.cat, s.dept, s.title_en, s.title_mr, s.title_hi, s.summary_en, s.summary_mr, s.summary_hi,
        s.benefit_en, s.benefit_mr, s.benefit_hi, JSON.stringify(s.elig), JSON.stringify(s.docs), s.url,
        s.min_age, s.max_age, s.max_income, s.gender, s.group, s.count,
      ]
    );
  }

  // 9. Setu Centers, Services & Appointments
  const centersSeed = [
    ['HQ', 'VTK', 'TMC HQ Setu Suvidha Kendra (Pachpakhadi)', 'ठामपा मुख्यालय सेतू केंद्र (पाचपाखाडी)', 'TMC मुख्यालय सेतु केंद्र (पाचपाखाड़ी)', 'Mahapalika Bhavan, Chandanwadi, Pachpakhadi, Thane (W)', '022-25331590', 10, 19.2015, 72.9688],
    ['NPD', 'NPD', 'Naupada-Kopri Setu Kendra', 'नौपाडा-कोपरी सेतू केंद्र', 'नौपाड़ा-कोपरी सेतु केंद्र', 'Near Thane Station West, Collector Office Annex, Naupada', '022-25420220', 8, 19.1922, 72.9748],
    ['MJW', 'MJW', 'Majhiwada-Manpada Setu Kendra', 'माजीवडा-मानपाडा सेतू केंद्र', 'माजीवड़ा-मानपाड़ा सेतु केंद्र', 'Ghodbunder Road, Opp. Manpada Fire Station, Thane (W)', '022-25890225', 8, 19.2415, 72.9742],
    ['WGL', 'WGL', 'Wagle Estate Setu Kendra', 'वागळे इस्टेट सेतू केंद्र', 'वागले एस्टेट सेतु केंद्र', 'Road No. 16, Civic Facilitation Wing, Wagle Estate', '022-25820228', 6, 19.1968, 72.9488],
    ['KLW', 'KLW', 'Kalwa Civic Setu Kendra', 'कळवा नागरी सेतू केंद्र', 'कलवा नागरिक सेतु केंद्र', 'Near Manisha Nagar, Old Mumbai-Pune Rd, Kalwa', '022-25340230', 6, 19.2008, 73.0048],
    ['MBR', 'MBR', 'Mumbra-Diva Setu Kendra', 'मुंब्रा-दिवा सेतू केंद्र', 'मुंब्रा-दिवा सेतु केंद्र', 'Kausa Prabhaag Bhavan, Mumbra 400612', '022-25350232', 6, 19.1778, 73.0238],
  ];
  const centerIdByCode = {};
  for (const c of centersSeed) {
    const r = await db.execute(
      `INSERT INTO setu_centers (code, ward_id, name_en, name_mr, name_hi, address, phone, counters_count, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [c[0], wardIdByCode[c[1]], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9]]
    );
    centerIdByCode[c[0]] = r.insertId;
  }

  const servicesSeed = [
    ['INCOME_CERT', 'Income Certificate', 'उत्पन्नाचा दाखला', 'आय प्रमाणपत्र', 57, 15, ['Aadhaar Card', 'Ration Card', 'Salary Slip / Form 16 / Talathi Report', 'Self-Declaration']],
    ['DOMICILE_CERT', 'Age, Nationality & Domicile', 'वय, राष्ट्रीयत्व व अधिवास दाखला', 'आयु, राष्ट्रीयता और निवास प्रमाणपत्र', 57, 15, ['Aadhaar Card', 'School Leaving / Birth Certificate', '15-Year Residence Proof', 'Self-Declaration']],
    ['BIRTH_CERT', 'Birth / Death Certificate', 'जन्म / मृत्यू दाखला', 'जन्म / मृत्यु प्रमाणपत्र', 25, 3, ['Hospital Discharge / Form 1', 'Parents Aadhaar Cards', 'Marriage Certificate']],
    ['CASTE_CERT', 'Caste Certificate', 'जातीचा दाखला', 'जाति प्रमाणपत्र', 57, 21, ['Aadhaar Card', 'Applicant & Father School Leaving', 'Genealogy Affidavit', 'Revenue Record (1950/1961)']],
    ['PROPERTY_TAX', 'Property Tax Name Transfer', 'मालमत्ता कर नाव हस्तांतरण', 'संपत्ति कर नाम हस्तांतरण', 200, 14, ['Registered Sale Deed / Index II', 'Latest Property Tax Receipt', 'Society NOC', 'Aadhaar Card']],
    ['MARRIAGE_REG', 'Marriage Registration', 'विवाह नोंदणी प्रमाणपत्र', 'विवाह पंजीकरण प्रमाणपत्र', 100, 5, ['Wedding Invitation / Photo', 'Bride & Groom Aadhaar & Age Proof', '3 Witnesses with ID Proof']],
    ['SHOP_ACT', 'Shop & Establishment (Gumasta)', 'दुकान व आस्थापना (गुमास्ता)', 'दुकान एवं स्थापना (गुमास्ता)', 150, 7, ['PAN & Aadhaar', 'Shop Photo with Marathi Signboard', 'Rent Agreement / Electricity Bill']],
    ['WATER_CONN', 'New Municipal Water Connection', 'नवीन नळ जोडणी अर्ज', 'नया नगर निगम जल कनेक्शन', 300, 21, ['Property Tax Receipt', 'Occupancy Certificate / Index II', 'Aadhaar Card', 'Licensed Plumber Form']],
  ];
  for (const s of servicesSeed) {
    await db.execute(
      `INSERT INTO setu_services (code, name_en, name_mr, name_hi, fee_inr, processing_days, documents_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [s[0], s[1], s[2], s[3], s[4], s[5], JSON.stringify(s[6])]
    );
  }

  const today = dateOffset(0);
  const tomorrow = dateOffset(1);
  const apptsSeed = [
    ['SETU-HQ-2026-001', 'HQ', 'INCOME_CERT', 'Priya Kulkarni', '9820111222', tomorrow, '10:30 - 11:30', 'BOOKED', 3],
    ['SETU-NPD-2026-002', 'NPD', 'DOMICILE_CERT', 'Sneha Jadhav', '9820111224', today, '11:30 - 12:30', 'CHECKED_IN', 2],
    ['SETU-MJW-2026-003', 'MJW', 'BIRTH_CERT', 'Amit Sawant', '9820111223', today, '14:30 - 15:30', 'BOOKED', 4],
    ['SETU-MBR-2026-004', 'MBR', 'INCOME_CERT', 'Imran Shaikh', '9820111225', today, '09:30 - 10:30', 'COMPLETED', 1],
    ['SETU-WGL-2026-005', 'WGL', 'SHOP_ACT', 'Rohan Mhatre', '9820111226', tomorrow, '15:30 - 16:30', 'BOOKED', 5],
    ['SETU-KLW-2026-006', 'KLW', 'MARRIAGE_REG', 'Priya Kulkarni', '9820111222', today, '16:30 - 17:30', 'BOOKED', 2],
  ];
  for (const a of apptsSeed) {
    await db.execute(
      `INSERT INTO setu_appointments (token_no, center_id, service_code, applicant_name, applicant_phone, appointment_date, time_slot, status, counter_no, qr_payload, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [a[0], centerIdByCode[a[1]], a[2], a[3], a[4], a[5], a[6], a[7], a[8], `TS360:SETU:${a[0]}`, hoursAgo(5)]
    );
  }

  // 10. Sample Notification Logs
  const notifs = [
    ['WHATSAPP', 'OUTBOUND', '919820111223', 'COMPLAINT_RESOLVED', 'en', 'Thane Samadhan 360: Good news! Complaint TMC-2026-00101 is marked RESOLVED. Please inspect & share your feedback.', 'SIMULATED', 'COMPLAINT', 'TMC-2026-00101', 50],
    ['WHATSAPP', 'OUTBOUND', '919820111222', 'COMPLAINT_RESOLVED', 'en', 'Thane Samadhan 360: Good news! Complaint TMC-2026-00102 is marked RESOLVED.', 'SIMULATED', 'COMPLAINT', 'TMC-2026-00102', 45],
    ['WHATSAPP', 'INBOUND', '919820111225', 'INBOUND_CHAT', 'hi', 'कौसा अमृत नगर नाली चोक और बदबू', 'RECEIVED', 'COMPLAINT', 'TMC-2026-00110', 9],
    ['WHATSAPP', 'OUTBOUND', '919820111225', 'COMPLAINT_CREATED', 'hi', 'ठाणे समाधान 360: आपकी शिकायत TMC-2026-00110 वार्ड Mumbra में दर्ज हुई है। SLA समय: 16 घंटे।', 'SIMULATED', 'COMPLAINT', 'TMC-2026-00110', 9],
    ['WHATSAPP', 'OUTBOUND', '919820777801', 'SLA_ESCALATED', 'en', '[SLA ALERT L2] Ticket TMC-2026-00104 (Majhiwada-Manpada) exceeded SLA. Escalated to Milind Kulkarni.', 'SIMULATED', 'COMPLAINT', 'TMC-2026-00104', 7],
    ['PUSH', 'OUTBOUND', '9820333401', 'New Assignment: TMC-2026-00105', 'en', 'Pedestrian signal blinking amber at Manpada (HIGH)', 'SIMULATED', 'COMPLAINT', 'TMC-2026-00105', 5],
    ['WHATSAPP', 'OUTBOUND', '919820111226', 'TANKER_DISPATCHED', 'en', 'TMC Water Tanker MH-04-GC-4102 (12000L) dispatched for Ganesh Nagar CHS (TNK-2026-0301). ETA: ~18 min. Delivery OTP: 4821.', 'SIMULATED', 'TANKER', 'TNK-2026-0301', 1],
    ['WHATSAPP', 'OUTBOUND', '919820111222', 'SETU_BOOKED', 'en', `Setu Suvidha Confirmed! Token SETU-HQ-2026-001 for Income Certificate at TMC HQ on ${tomorrow} (10:30 - 11:30).`, 'SIMULATED', 'SETU', 'SETU-HQ-2026-001', 4],
  ];
  for (const n of notifs) {
    await db.execute(
      `INSERT INTO notification_logs (channel, direction, recipient_phone, template_name, language, message_body, status, provider_message_id, related_entity, related_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [n[0], n[1], n[2], n[3], n[4], n[5], n[6], `wamid.seed.${n[8]}.${n[9]}`, n[7], n[8], hoursAgo(n[9])]
    );
  }

  console.log('[Seed] Seeded 9 wards, 21 users, 26 complaints, 10 QR assets, 6 tankers, 8 schemes, 6 Setu centers.');
  return true;
}

module.exports = { seedIfEmpty };
