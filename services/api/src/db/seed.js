const db = require('./index');

// Demonstration dataset only. Coordinates, operational records, service rules,
// and contact fields other than the verified divisional office details are not
// official government data. Population remains NULL until an approved demographic source is available.

const WARDS_DATA = [
  { code: 'NAG', zone: 1, name_en: 'Nagpur', name_mr: 'नागपूर', name_hi: 'नागपुर', lat: 21.1458, lng: 79.0882, population: null, address: 'Divisional Commissioner Office, Civil Lines, Nagpur-440001', helpline: '0712-2532123', ring: [[79.02, 21.08], [79.16, 21.08], [79.16, 21.22], [79.02, 21.22], [79.02, 21.08]] },
  { code: 'WRD', zone: 2, name_en: 'Wardha', name_mr: 'वर्धा', name_hi: 'वर्धा', lat: 20.7452, lng: 78.596, population: null, address: 'Collector Office, Wardha, Maharashtra', helpline: '', ring: [[78.52, 20.68], [78.67, 20.68], [78.67, 20.82], [78.52, 20.82], [78.52, 20.68]] },
  { code: 'BHD', zone: 3, name_en: 'Bhandara', name_mr: 'भंडारा', name_hi: 'भंडारा', lat: 21.166, lng: 79.641, population: null, address: 'Collector Office, Bhandara, Maharashtra', helpline: '', ring: [[79.58, 21.10], [79.70, 21.10], [79.70, 21.23], [79.58, 21.23], [79.58, 21.10]] },
  { code: 'GON', zone: 4, name_en: 'Gondia', name_mr: 'गोंदिया', name_hi: 'गोंदिया', lat: 21.1454, lng: 80.2102, population: null, address: 'Collector Office, Gondia, Maharashtra', helpline: '', ring: [[80.14, 21.08], [80.28, 21.08], [80.28, 21.22], [80.14, 21.22], [80.14, 21.08]] },
  { code: 'CHD', zone: 5, name_en: 'Chandrapur', name_mr: 'चंद्रपूर', name_hi: 'चंद्रपुर', lat: 19.9615, lng: 79.2961, population: null, address: 'Collector Office, Chandrapur, Maharashtra', helpline: '', ring: [[79.22, 19.88], [79.37, 19.88], [79.37, 20.05], [79.22, 20.05], [79.22, 19.88]] },
  { code: 'GAD', zone: 6, name_en: 'Gadchiroli', name_mr: 'गडचिरोली', name_hi: 'गडचिरोली', lat: 20.1656, lng: 80.01, population: null, address: 'Collector Office, Gadchiroli, Maharashtra', helpline: '', ring: [[79.94, 20.08], [80.08, 20.08], [80.08, 20.25], [79.94, 20.25], [79.94, 20.08]] },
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
  ['OTHER', 'Other Civic Issue', 'इतर नागरी समस्या', 'अन्य civic समस्या', 'GENERAL', 'LOW', 72, 'building-2', '#334155'],
];

const DEFAULT_LANGUAGES = [
  { code: 'en', name: 'English', native_name: 'English', is_default: 1, sort_order: 1 },
  { code: 'mr', name: 'Marathi', native_name: 'मराठी', is_default: 0, sort_order: 2 },
  { code: 'hi', name: 'Hindi', native_name: 'हिंदी', is_default: 0, sort_order: 3 },
];

const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();
const hoursFrom = (iso, hours) => new Date(new Date(iso).getTime() + hours * 3600 * 1000).toISOString();
const dateOffset = (days) => new Date(Date.now() + days * 86400 * 1000).toISOString().slice(0, 10);

async function ensureDefaultLanguages() {
  const row = await db.queryOne('SELECT COUNT(*) AS cnt FROM translator_languages');
  if (Number(row?.cnt || 0) > 0) return;
  for (const language of DEFAULT_LANGUAGES) {
    await db.execute(
      `INSERT INTO translator_languages (code, name, native_name, is_default, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [language.code, language.name, language.native_name, language.is_default, language.sort_order, db.nowSql()]
    );
  }
}

async function seedIfEmpty({ force = false } = {}) {
  await ensureDefaultLanguages();
  const existing = await db.queryOne('SELECT COUNT(*) AS cnt FROM wards');
  if (!force && Number(existing?.cnt || 0) > 0) return false;
  if (force) {
    // Force seeding is intended for a disposable demo database only.
    for (const table of ['notification_logs', 'setu_appointments', 'setu_services', 'setu_centers', 'scheme_interests', 'welfare_schemes', 'tanker_deliveries', 'water_tankers', 'citizen_feedback', 'complaint_photos', 'complaint_updates', 'escalation_logs', 'complaints', 'qr_assets', 'routing_rules', 'users', 'categories', 'wards']) {
      await db.execute(`DELETE FROM ${table}`);
    }
  }

  console.log('[Seed] Populating Nagpur Samadhan 360 demonstration dataset...');
  const wardIdByCode = {};
  for (const ward of WARDS_DATA) {
    const geo = JSON.stringify({ type: 'Polygon', coordinates: [ward.ring] });
    await db.execute(
      `INSERT INTO wards (code, name_en, name_mr, name_hi, zone_number, center_lat, center_lng, population, district_office_address, helpline, geojson_polygon)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [ward.code, ward.name_en, ward.name_mr, ward.name_hi, ward.zone, ward.lat, ward.lng, ward.population, ward.address, ward.helpline, geo]
    );
    wardIdByCode[ward.code] = (await db.queryOne('SELECT id FROM wards WHERE code = ?', [ward.code])).id;
  }

  const categoryByCode = {};
  for (const category of CATEGORIES_DATA) {
    await db.execute(
      `INSERT INTO categories (code, name_en, name_mr, name_hi, department, default_priority, sla_hours, icon, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      category
    );
    categoryByCode[category[0]] = { department: category[4], priority: category[5], sla: category[6], name: category[1] };
  }

  const usersSeed = [
    ['9120111222', 'Priya Kulkarni', 'priya.k@example.in', 'CITIZEN', 'NAG', null, 'Citizen', null, 'en', null, null],
    ['9120111223', 'Amit Deshmukh', 'amit.d@example.in', 'CITIZEN', 'NAG', null, 'Citizen', null, 'en', null, null],
    ['9120111224', 'Sunita Ramteke', 'sunita.r@example.in', 'CITIZEN', 'BHD', null, 'Citizen', null, 'mr', null, null],
    ['9120111225', 'Imran Khan', 'imran.k@example.in', 'CITIZEN', 'CHD', null, 'Citizen', null, 'hi', null, null],
    ['9120111226', 'Rahul Patil', 'rahul.p@example.in', 'CITIZEN', 'GON', null, 'Citizen', null, 'en', null, null],
    ['9120333401', 'Aarav Deshpande', 'aarav.d@nagpur.demo.in', 'FIELD_STAFF', 'NAG', 'PWD_ROADS', 'District Field Engineer', 'NAG-FS-101', 'en', 21.15, 79.08],
    ['9120333402', 'Meera Kulkarni', 'meera.k@nagpur.demo.in', 'FIELD_STAFF', 'WRD', 'SOLID_WASTE', 'Sanitation Inspector', 'NAG-FS-102', 'mr', 20.74, 78.59],
    ['9120333403', 'Rohan Bhoyar', 'rohan.b@nagpur.demo.in', 'FIELD_STAFF', 'BHD', 'WATER_SUPPLY', 'Water Line Supervisor', 'NAG-FS-103', 'en', 21.16, 79.64],
    ['9120333404', 'Sneha Raut', 'sneha.r@nagpur.demo.in', 'FIELD_STAFF', 'GON', 'ELECTRICAL', 'Electrical Technician', 'NAG-FS-104', 'mr', 21.14, 80.21],
    ['9120333405', 'Vikram Meshram', 'vikram.m@nagpur.demo.in', 'FIELD_STAFF', 'CHD', 'DRAINAGE', 'Drainage Field Officer', 'NAG-FS-105', 'en', 19.96, 79.29],
    ['9120333406', 'Priya Wankhede', 'priya.w@nagpur.demo.in', 'FIELD_STAFF', 'GAD', 'GARDEN_TREE', 'Tree Response Supervisor', 'NAG-FS-106', 'mr', 20.16, 80.01],
    ['9120555601', 'Amit Rao', 'amit.rao@nagpur.demo.in', 'WARD_OFFICER', 'NAG', 'PWD_ROADS', 'District Coordinator — Nagpur', 'NAG-WO-201', 'en', null, null],
    ['9120555602', 'Kavita Meshram', 'kavita.m@nagpur.demo.in', 'WARD_OFFICER', 'WRD', 'SOLID_WASTE', 'District Coordinator — Wardha', 'NAG-WO-202', 'mr', null, null],
    ['9120555603', 'Prakash Rane', 'prakash.r@nagpur.demo.in', 'WARD_OFFICER', 'BHD', 'WATER_SUPPLY', 'District Coordinator — Bhandara', 'NAG-WO-203', 'en', null, null],
    ['9120555604', 'Anjali Chavan', 'anjali.c@nagpur.demo.in', 'WARD_OFFICER', 'GON', 'ELECTRICAL', 'District Coordinator — Gondia', 'NAG-WO-204', 'mr', null, null],
    ['9120555605', 'Tariq Siddiqui', 'tariq.s@nagpur.demo.in', 'WARD_OFFICER', 'CHD', 'DRAINAGE', 'District Coordinator — Chandrapur', 'NAG-WO-205', 'hi', null, null],
    ['9120555606', 'Mangesh Netti', 'mangesh.n@nagpur.demo.in', 'WARD_OFFICER', 'GAD', 'GARDEN_TREE', 'District Coordinator — Gadchiroli', 'NAG-WO-206', 'en', null, null],
    ['9120777801', 'Milind Kulkarni', 'milind.k@nagpur.demo.in', 'DEPT_OFFICER', 'NAG', 'PWD_ROADS', 'Additional Divisional Commissioner (Demo)', 'NAG-DO-301', 'en', null, null],
    ['9120777802', 'Sunita Narkar', 'sunita.n@nagpur.demo.in', 'DEPT_OFFICER', 'NAG', 'SOLID_WASTE', 'Department Officer (Demo)', 'NAG-DO-302', 'mr', null, null],
    ['9120999001', 'Smt. Vijayalakshmi Prasanna Bidari', 'divcom_nagpur@maharashtra.gov.in', 'COMMISSIONER', 'NAG', 'GENERAL', 'Divisional Commissioner — Nagpur Division', 'NAG-IAS-001', 'en', null, null],
    ['9120999002', 'Nagpur Division Admin', 'admin@nagpur.demo.in', 'ADMIN', 'NAG', 'GENERAL', 'Platform Administrator (Demo)', 'NAG-ADM-002', 'en', null, null],
  ];
  const userIdByPhone = {};
  for (const user of usersSeed) {
    await db.execute(
      `INSERT INTO users (phone, full_name, email, role, ward_id, department, designation, employee_code, preferred_lang, last_lat, last_lng, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [user[0], user[1], user[2], user[3], wardIdByCode[user[4]], user[5], user[6], user[7], user[8], user[9], user[10], user[9] ? hoursAgo(0.2) : null]
    );
    userIdByPhone[user[0]] = (await db.queryOne('SELECT id FROM users WHERE phone = ?', [user[0]])).id;
  }

  const officerByDistrict = { NAG: '9120555601', WRD: '9120555602', BHD: '9120555603', GON: '9120555604', CHD: '9120555605', GAD: '9120555606' };
  const departments = ['PWD_ROADS', 'STORM_WATER', 'SOLID_WASTE', 'WATER_SUPPLY', 'ELECTRICAL', 'TRAFFIC_CELL', 'DRAINAGE', 'GARDEN_TREE'];
  for (const district of Object.keys(wardIdByCode)) {
    for (const department of departments) {
      await db.execute(
        `INSERT INTO routing_rules (ward_id, department, ward_officer_id, auto_assign_field, escalation_l2_user_id, escalation_l3_user_id) VALUES (?, ?, ?, 1, ?, ?)`,
        [wardIdByCode[district], department, userIdByPhone[officerByDistrict[district]], userIdByPhone['9120777801'], userIdByPhone['9120999001']]
      );
    }
  }

  const qrAssets = [
    ['NAG360:ASSET:NAG-NAG-BIN-101', 'WASTE_BIN', 'Civil Lines community waste bin', 'NAG', 'SANITATION', 'Near Civil Lines Market, Nagpur', 21.1517, 79.0812],
    ['NAG360:ASSET:NAG-NAG-WP-401', 'WATER_POINT', 'Civil Lines water supply point', 'NAG', 'WATER_SUPPLY', 'Civil Lines, Nagpur', 21.1517, 79.0812],
    ['NAG360:ASSET:WRD-RD-204', 'ROAD_POINT', 'Wardha road maintenance point', 'WRD', 'POTHOLE', 'Wardha–Nagpur Road, Wardha', 20.7492, 78.6012],
    ['NAG360:ASSET:BHD-SL-309', 'STREETLIGHT', 'Bhandara streetlight #309', 'BHD', 'STREETLIGHT', 'Main Road, Bhandara', 21.172, 79.635],
    ['NAG360:ASSET:GON-WP-401', 'WATER_POINT', 'Gondia water supply point', 'GON', 'WATER_SUPPLY', 'Station Road, Gondia', 21.151, 80.205],
    ['NAG360:ASSET:CHD-DR-118', 'DRAIN_NODE', 'Chandrapur drainage node', 'CHD', 'DRAINAGE', 'Near old bus stand, Chandrapur', 19.967, 79.29],
    ['NAG360:ASSET:GAD-TS-212', 'TREE_FALL', 'Gadchiroli tree-fall response point', 'GAD', 'TREE_FALL', 'District Road, Gadchiroli', 20.17, 80.005],
  ];
  for (const asset of qrAssets) {
    await db.execute(
      `INSERT INTO qr_assets (qr_code, asset_type, label, ward_id, default_category_code, address, lat, lng, scan_count, last_scanned_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [asset[0], asset[1], asset[2], wardIdByCode[asset[3]], asset[4], asset[5], asset[6], asset[7], 12, hoursAgo(3)]
    );
  }

  const complaintsSeed = [
    { ticket: 'NAG-2026-00101', cat: 'POTHOLE', ward: 'NAG', citizen: '9120111223', name: 'Amit Deshmukh', title: 'Deep pothole near Civil Lines junction', desc: 'A large pothole is making two-wheeler movement unsafe.', addr: 'Civil Lines Main Road, Nagpur', lat: 21.1517, lng: 79.0812, ch: 'QR', qr: 'NAG360:ASSET:NAG-NAG-BIN-101', prio: 'HIGH', status: 'IN_PROGRESS', officer: '9120555601', field: '9120333401', ageH: 30, gpsVer: 1, qrVer: 1, resNote: 'Inspection completed; repair material arranged.' },
    { ticket: 'NAG-2026-00102', cat: 'WATERLOGGING', ward: 'WRD', citizen: '9120111222', name: 'Priya Kulkarni', title: 'Waterlogging near Wardha station road', desc: 'Rainwater is collecting near the station approach.', addr: 'Station Road, Wardha', lat: 20.7492, lng: 78.6012, ch: 'WEB', prio: 'CRITICAL', status: 'SUBMITTED', ageH: 3 },
    { ticket: 'NAG-2026-00103', cat: 'SANITATION', ward: 'GON', citizen: '9120111226', name: 'Rahul Patil', title: 'Overflowing waste bin at Gondia market', desc: 'The community waste bin needs an additional pickup.', addr: 'Main Market Road, Gondia', lat: 21.151, lng: 80.205, ch: 'MOBILE', prio: 'MEDIUM', status: 'RESOLVED', officer: '9120555604', field: '9120333404', ageH: 52, gpsVer: 1, resAfterH: 8, resNote: 'Waste cleared and area disinfected.', fb: [5, 'The team responded promptly.', 'POSITIVE'] },
    { ticket: 'NAG-2026-00104', cat: 'STREETLIGHT', ward: 'BHD', citizen: '9120111224', name: 'Sunita Ramteke', title: 'Streetlight not working near bus stop', desc: 'The streetlight near the bus stop has been dark.', addr: 'Bus Stand Road, Bhandara', lat: 21.172, lng: 79.635, ch: 'WEB', prio: 'MEDIUM', status: 'ASSIGNED', officer: '9120555603', field: '9120333403', ageH: 20 },
    { ticket: 'NAG-2026-00105', cat: 'DRAINAGE', ward: 'CHD', citizen: '9120111225', name: 'Imran Khan', title: 'Blocked drainage near old bus stand', desc: 'A blocked drain is causing water to enter the lane.', addr: 'Old Bus Stand Lane, Chandrapur', lat: 19.967, lng: 79.29, ch: 'QR', qr: 'NAG360:ASSET:CHD-DR-118', prio: 'HIGH', status: 'VERIFIED', officer: '9120555605', field: '9120333405', ageH: 28, gpsVer: 1, qrVer: 1 },
    { ticket: 'NAG-2026-00106', cat: 'TREE_FALL', ward: 'GAD', citizen: '9120111222', name: 'Priya Kulkarni', title: 'Fallen tree blocking district road', desc: 'A fallen tree is partially blocking the road.', addr: 'District Road, Gadchiroli', lat: 20.17, lng: 80.005, ch: 'HELPLINE', prio: 'CRITICAL', status: 'IN_PROGRESS', officer: '9120555606', field: '9120333406', ageH: 8, esc: 2, gpsVer: 1 },
    { ticket: 'NAG-2026-00107', cat: 'WATER_SUPPLY', ward: 'NAG', citizen: '9120111223', name: 'Amit Deshmukh', title: 'Water leak near residential lane', desc: 'A supply leak is wasting water.', addr: 'Residential Lane 4, Nagpur', lat: 21.15, lng: 79.08, ch: 'WEB', prio: 'HIGH', status: 'CLOSED', officer: '9120555601', field: '9120333401', ageH: 76, gpsVer: 1, resAfterH: 10, resNote: 'Valve repaired and supply restored.', fb: [4, 'Leak was repaired promptly.', 'POSITIVE'] },
    { ticket: 'NAG-2026-00108', cat: 'TRAFFIC', ward: 'WRD', citizen: '9120111222', name: 'Priya Kulkarni', title: 'Traffic signal not responding', desc: 'The signal at the main crossing is not responding.', addr: 'Main Crossing, Wardha', lat: 20.75, lng: 78.6, ch: 'QR', prio: 'HIGH', status: 'SUBMITTED', ageH: 7 },
    { ticket: 'NAG-2026-00109', cat: 'SANITATION', ward: 'BHD', citizen: '9120111224', name: 'Sunita Ramteke', title: 'Garbage dumping near empty plot', desc: 'Fresh garbage dumping has been reported.', addr: 'Station Road, Bhandara', lat: 21.16, lng: 79.64, ch: 'WEB', prio: 'MEDIUM', status: 'REOPENED', officer: '9120555603', field: '9120333403', ageH: 96, esc: 1, breached: 1 },
    { ticket: 'NAG-2026-00110', cat: 'POTHOLE', ward: 'GON', citizen: '9120111226', name: 'Rahul Patil', title: 'Road patch needed near school gate', desc: 'The road surface is damaged near the school entrance.', addr: 'School Road, Gondia', lat: 21.15, lng: 80.21, ch: 'WEB', prio: 'MEDIUM', status: 'ASSIGNED', officer: '9120555604', field: '9120333404', ageH: 15 },
    { ticket: 'NAG-2026-00111', cat: 'OTHER', ward: 'CHD', citizen: '9120111225', name: 'Imran Khan', title: 'Request for street cleaning assistance', desc: 'Residents request additional cleaning support.', addr: 'Community Area, Chandrapur', lat: 19.96, lng: 79.29, ch: 'HELPLINE', prio: 'LOW', status: 'RESOLVED', officer: '9120555605', field: '9120333405', ageH: 60, gpsVer: 1, resAfterH: 5, resNote: 'Cleaning support completed.', fb: [5, 'Helpful response.', 'POSITIVE'] },
    { ticket: 'NAG-2026-00112', cat: 'WATERLOGGING', ward: 'GAD', citizen: '9120111222', name: 'Priya Kulkarni', title: 'Drainage overflow near market lane', desc: 'Drain water is overflowing into the market lane.', addr: 'Market Lane, Gadchiroli', lat: 20.17, lng: 80.01, ch: 'QR', prio: 'HIGH', status: 'IN_PROGRESS', officer: '9120555606', field: '9120333406', ageH: 42, esc: 1, breached: 1, gpsVer: 1 },
  ];

  for (const complaint of complaintsSeed) {
    const category = categoryByCode[complaint.cat];
    const createdAt = hoursAgo(complaint.ageH);
    const slaDue = hoursFrom(createdAt, category.sla);
    const resolvedAt = complaint.resAfterH ? hoursFrom(createdAt, complaint.resAfterH) : null;
    const result = await db.execute(
      `INSERT INTO complaints (ticket_no, citizen_id, citizen_name, citizen_phone, category_code, department, title, description, ward_id, address, landmark, lat, lng, channel, qr_asset_code, priority, status, assigned_officer_id, assigned_field_id, sla_hours, sla_due_at, sla_breached, escalation_level, qr_verified, qr_verified_at, gps_verified, gps_verify_distance_m, resolution_notes, resolved_at, closed_at, language, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [complaint.ticket, userIdByPhone[complaint.citizen] || null, complaint.name, complaint.citizen, complaint.cat, category.department, complaint.title, complaint.desc, wardIdByCode[complaint.ward], complaint.addr, null, complaint.lat, complaint.lng, complaint.ch, complaint.qr || null, complaint.prio, complaint.status, complaint.officer ? userIdByPhone[complaint.officer] : null, complaint.field ? userIdByPhone[complaint.field] : null, category.sla, slaDue, complaint.breached ? 1 : 0, complaint.esc || 0, complaint.qrVer ? 1 : 0, complaint.qrVer ? hoursFrom(createdAt, 1.5) : null, complaint.gpsVer ? 1 : 0, complaint.gpsVer ? 12 : null, complaint.resNote || null, resolvedAt, complaint.status === 'CLOSED' && resolvedAt ? hoursFrom(resolvedAt, 2) : null, 'en', createdAt, resolvedAt || createdAt]
    );
    const complaintId = result.insertId;
    await db.execute(`INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, to_status, note, created_at) VALUES (?, ?, 'CITIZEN', 'CREATED', 'SUBMITTED', ?, ?)`, [complaintId, complaint.name, `Complaint filed via ${complaint.ch} for ${complaint.ward} district.`, createdAt]);
    if (complaint.officer) await db.execute(`INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at) VALUES (?, 'GIS Routing Engine', 'SYSTEM', 'ASSIGNED', 'SUBMITTED', 'ASSIGNED', ?, ?)`, [complaintId, `Assigned to ${complaint.ward} district team.`, hoursFrom(createdAt, 0.2)]);
    if (complaint.gpsVer) await db.execute(`INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, from_status, to_status, note, lat, lng, created_at) VALUES (?, 'Field Staff', 'FIELD_STAFF', 'VERIFIED', 'ASSIGNED', 'VERIFIED', ?, ?, ?, ?)`, [complaintId, 'On-site verification completed.', complaint.lat, complaint.lng, hoursFrom(createdAt, 1.5)]);
    if (resolvedAt) await db.execute(`INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at) VALUES (?, 'Field Staff', 'FIELD_STAFF', 'RESOLVED', 'IN_PROGRESS', 'RESOLVED', ?, ?)`, [complaintId, complaint.resNote || 'Issue resolved.', resolvedAt]);
    if (complaint.esc) await db.execute(`INSERT INTO escalation_logs (complaint_id, from_level, to_level, escalated_to_name, reason, created_at) VALUES (?, 0, ?, 'Divisional Commissioner Office', 'Automated SLA breach escalation', ?)`, [complaintId, complaint.esc, hoursFrom(slaDue, 0.5)]);
    if (complaint.fb && resolvedAt) await db.execute(`INSERT INTO citizen_feedback (complaint_id, citizen_phone, rating, comment, sentiment, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [complaintId, complaint.citizen, complaint.fb[0], complaint.fb[1], complaint.fb[2], hoursFrom(resolvedAt, 2)]);
  }

  const tankersSeed = [
    ['MH-31-GC-4102', 'Shankar Mhatre', '9120444001', 12000, 'NAG', 'Civil Lines Filling Station', 'IN_TRANSIT', 21.15, 79.08, 26.5],
    ['MH-31-GC-4108', 'Ganesh Koli', '9120444002', 10000, 'WRD', 'Wardha Filling Station', 'IN_TRANSIT', 20.74, 78.59, 19],
    ['MH-31-GC-4115', 'Ramesh Yadav', '9120444003', 12000, 'BHD', 'Bhandara Filling Station', 'DISPATCHED', 21.16, 79.64, 12],
    ['MH-31-GC-4121', 'Salim Sheikh', '9120444004', 10000, 'GON', 'Gondia Filling Station', 'FILLING', 21.14, 80.21, 0],
    ['MH-31-GC-4129', 'Mahesh Surve', '9120444005', 10000, 'CHD', 'Chandrapur Filling Station', 'IDLE', 19.96, 79.29, 0],
    ['MH-31-GC-4134', 'Dinesh Tare', '9120444006', 12000, 'GAD', 'Gadchiroli Filling Station', 'IDLE', 20.16, 80.01, 0],
  ];
  const tankerIdByVehicle = {};
  for (const tanker of tankersSeed) {
    const result = await db.execute(`INSERT INTO water_tankers (vehicle_no, driver_name, driver_phone, capacity_liters, home_ward_id, filling_station, status, current_lat, current_lng, speed_kmph, last_gps_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [tanker[0], tanker[1], tanker[2], tanker[3], wardIdByCode[tanker[4]], tanker[5], tanker[6], tanker[7], tanker[8], tanker[9], hoursAgo(0.05)]);
    tankerIdByVehicle[tanker[0]] = result.insertId;
  }
  const deliveriesSeed = [
    ['TNK-NAG-2026-0301', 'MH-31-GC-4102', 'NAG', 'Priya Kulkarni', '9120111222', 'Civil Lines Residents Forum', 'Civil Lines, Nagpur', 21.1517, 79.0812, 12000, 'NAG360:ASSET:NAG-NAG-WP-401', '4821', 'IN_TRANSIT', 18, 1, null, 0, 0],
    ['TNK-NAG-2026-0302', 'MH-31-GC-4108', 'WRD', 'Amit Deshmukh', '9120111223', 'Wardha Community Centre', 'Station Road, Wardha', 20.7492, 78.6012, 10000, null, '7394', 'IN_TRANSIT', 11, 0.8, null, 0, 0],
    ['TNK-NAG-2026-0303', 'MH-31-GC-4115', 'BHD', 'Sunita Ramteke', '9120111224', 'Bhandara Market Association', 'Main Road, Bhandara', 21.172, 79.635, 12000, null, '6150', 'DISPATCHED', 24, 0.3, null, 0, 0],
    ['TNK-NAG-2026-0304', null, 'GON', 'Rahul Patil', '9120111226', 'Gondia Residents Committee', 'Station Road, Gondia', 21.151, 80.205, 10000, null, '9042', 'REQUESTED', null, null, null, 0, 0],
    ['TNK-NAG-2026-0305', 'MH-31-GC-4129', 'CHD', 'Imran Khan', '9120111225', 'Chandrapur Community Centre', 'Old Bus Stand, Chandrapur', 19.967, 79.29, 10000, null, '2287', 'VERIFIED', 0, 6, 4.5, 1, 1],
  ];
  for (const delivery of deliveriesSeed) {
    await db.execute(
      `INSERT INTO tanker_deliveries (request_code, tanker_id, ward_id, requester_name, requester_phone, society_or_area, address, dest_lat, dest_lng, quantity_liters, qr_point_code, delivery_otp, status, eta_minutes, dispatched_at, delivered_at, verified_qr, verified_otp, verified_gps_distance_m, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [delivery[0], delivery[1] ? tankerIdByVehicle[delivery[1]] : null, wardIdByCode[delivery[2]], delivery[3], delivery[4], delivery[5], delivery[6], delivery[7], delivery[8], delivery[9], delivery[10], delivery[11], delivery[12], delivery[13], delivery[14] ? hoursAgo(delivery[14]) : null, delivery[15] ? hoursAgo(delivery[15]) : null, delivery[16], delivery[17], delivery[16] ? 12 : null, hoursAgo(delivery[14] ? delivery[14] + 1 : 0.6)]
    );
  }

  const schemesSeed = [
    ['LADKI_BAHIN', 'WOMEN', 'Mukhyamantri Majhi Ladki Bahin Yojana', 'Women-focused welfare assistance', 'Financial assistance for eligible women residents', 21, 65, 250000, 'FEMALE', 'WOMEN', 120],
    ['MJPJAY', 'HEALTH', 'Mahatma Jyotirao Phule Jan Arogya Yojana', 'Health coverage assistance', 'Cashless medical treatment support for eligible families', 0, 120, 1000000, 'ALL', 'ALL', 98],
    ['PM_AWAS', 'HOUSING', 'Pradhan Mantri Awas Yojana — Urban', 'Housing assistance', 'Affordable housing support for eligible urban families', 18, 70, 900000, 'ALL', 'ALL', 89],
    ['ATAL_PENSION', 'PENSION', 'Atal Pension Yojana', 'Pension enrollment', 'Pension enrollment facilitation for eligible citizens', 18, 60, 1000000, 'ALL', 'ALL', 76],
    ['SANJAY_GANDHI', 'SOCIAL', 'Sanjay Gandhi Niradhar Anudan Yojana', 'Social security pension', 'Social security assistance for eligible destitute individuals', 18, 64, 100000, 'ALL', 'ALL', 41],
    ['STUDENT_AID', 'EDUCATION', 'Student Welfare Assistance', 'Education support', 'Illustrative education assistance for eligible students', 6, 24, 400000, 'ALL', 'STUDENT', 52],
  ];
  for (const scheme of schemesSeed) {
    await db.execute(
      `INSERT INTO welfare_schemes (code, category, department, title_en, title_mr, title_hi, summary_en, summary_mr, summary_hi, benefit_en, benefit_mr, benefit_hi, eligibility_json, documents_json, apply_url, min_age, max_age, max_income, target_gender, target_group, interest_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [scheme[0], scheme[1], 'Government of Maharashtra / Nagpur Division', scheme[2], scheme[2], scheme[2], scheme[3], scheme[3], scheme[3], scheme[4], scheme[4], scheme[4], JSON.stringify(['Resident of Nagpur Division', 'Meet the published eligibility criteria']), JSON.stringify(['Aadhaar Card', 'Domicile or Residence Proof']), 'https://divcomnagpur.maharashtra.gov.in/en/', scheme[5], scheme[6], scheme[7], scheme[8], scheme[9], scheme[10]]
    );
  }

  const centersSeed = [
    ['NAG', 'NAG', 'Nagpur District Setu Kendra', 'नागपूर जिल्हा सेतू केंद्र', 'नागपुर जिला सेतु केंद्र', 'Civil Lines, Nagpur-440001', '0712-2532123', 10, 21.1458, 79.0882],
    ['WRD', 'WRD', 'Wardha District Setu Kendra', 'वर्धा जिल्हा सेतू केंद्र', 'वर्धा जिला सेतु केंद्र', 'Collector Office, Wardha', '', 8, 20.7452, 78.596],
    ['BHD', 'BHD', 'Bhandara District Setu Kendra', 'भंडारा जिल्हा सेतू केंद्र', 'भंडारा जिला सेतु केंद्र', 'Collector Office, Bhandara', '', 8, 21.166, 79.641],
    ['GON', 'GON', 'Gondia District Setu Kendra', 'गोंदिया जिल्हा सेतू केंद्र', 'गोंदिया जिला सेतु केंद्र', 'Collector Office, Gondia', '', 6, 21.1454, 80.2102],
    ['CHD', 'CHD', 'Chandrapur District Setu Kendra', 'चंद्रपूर जिल्हा सेतू केंद्र', 'चंद्रपुर जिला सेतु केंद्र', 'Collector Office, Chandrapur', '', 8, 19.9615, 79.2961],
    ['GAD', 'GAD', 'Gadchiroli District Setu Kendra', 'गडचिरोली जिल्हा सेतू केंद्र', 'गडचिरोली जिला सेतु केंद्र', 'Collector Office, Gadchiroli', '', 6, 20.1656, 80.01],
  ];
  const centerIdByCode = {};
  for (const center of centersSeed) {
    const result = await db.execute(`INSERT INTO setu_centers (code, ward_id, name_en, name_mr, name_hi, address, phone, counters_count, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [center[0], wardIdByCode[center[1]], center[2], center[3], center[4], center[5], center[6], center[7], center[8], center[9]]);
    centerIdByCode[center[0]] = result.insertId;
  }
  const servicesSeed = [
    ['INCOME_CERT', 'Income Certificate', 'उत्पन्नाचा दाखला', 'आय प्रमाणपत्र', 57, 15, ['Aadhaar Card', 'Ration Card', 'Income Proof']],
    ['DOMICILE_CERT', 'Domicile Certificate', 'अधिवास दाखला', 'निवास प्रमाणपत्र', 57, 15, ['Aadhaar Card', 'Residence Proof']],
    ['BIRTH_CERT', 'Birth Certificate', 'जन्म दाखला', 'जन्म प्रमाणपत्र', 25, 3, ['Hospital Record', 'Identity Proof']],
    ['DEATH_CERT', 'Death Certificate', 'मृत्यू दाखला', 'मृत्यु प्रमाणपत्र', 25, 3, ['Hospital Record', 'Identity Proof']],
    ['CASTE_CERT', 'Caste Certificate', 'जातीचा दाखला', 'जाति प्रमाणपत्र', 57, 21, ['Aadhaar Card', 'Revenue Record']],
    ['PROPERTY_TAX', 'Property Tax Name Transfer', 'मालमत्ता कर नाव हस्तांतरण', 'संपत्ति कर नाम हस्तांतरण', 200, 14, ['Sale Deed', 'Property Tax Receipt']],
    ['MARRIAGE_REG', 'Marriage Registration', 'विवाह नोंदणी', 'विवाह पंजीकरण', 100, 5, ['Marriage Proof', 'Identity Proof']],
    ['SHOP_ACT', 'Shop & Establishment Registration', 'दुकान व आस्थापना नोंदणी', 'दुकान एवं स्थापना पंजीकरण', 150, 7, ['PAN & Aadhaar', 'Shop Proof']],
  ];
  for (const service of servicesSeed) await db.execute(`INSERT INTO setu_services (code, name_en, name_mr, name_hi, fee_inr, processing_days, documents_json) VALUES (?, ?, ?, ?, ?, ?, ?)`, [service[0], service[1], service[2], service[3], service[4], service[5], JSON.stringify(service[6])]);
  const appointmentsSeed = [
    ['SETU-NAG-2026-001', 'NAG', 'INCOME_CERT', 'Priya Kulkarni', '9120111222', dateOffset(1), '10:30 - 11:30', 'BOOKED', 3],
    ['SETU-WRD-2026-002', 'WRD', 'DOMICILE_CERT', 'Sunita Ramteke', '9120111224', dateOffset(0), '11:30 - 12:30', 'CHECKED_IN', 2],
    ['SETU-CHD-2026-003', 'CHD', 'BIRTH_CERT', 'Imran Khan', '9120111225', dateOffset(0), '14:30 - 15:30', 'BOOKED', 4],
  ];
  for (const appointment of appointmentsSeed) await db.execute(`INSERT INTO setu_appointments (token_no, center_id, service_code, applicant_name, applicant_phone, appointment_date, time_slot, status, counter_no, qr_payload, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [appointment[0], centerIdByCode[appointment[1]], appointment[2], appointment[3], appointment[4], appointment[5], appointment[6], appointment[7], appointment[8], `NAG360:SETU:${appointment[0]}`, hoursAgo(5)]);

  const notifications = [
    ['WHATSAPP', 'OUTBOUND', '919120111223', 'COMPLAINT_RESOLVED', 'en', 'Nagpur Samadhan 360: Complaint NAG-2026-00103 is marked RESOLVED.', 'SIMULATED', 'COMPLAINT', 'NAG-2026-00103', 50],
    ['WHATSAPP', 'OUTBOUND', '919120111222', 'COMPLAINT_CREATED', 'en', 'Nagpur Samadhan 360: Complaint NAG-2026-00102 registered for Wardha district.', 'SIMULATED', 'COMPLAINT', 'NAG-2026-00102', 9],
    ['PUSH', 'OUTBOUND', '9120333401', 'New Assignment: NAG-2026-00101', 'en', 'Civil Lines junction — HIGH priority demonstration task', 'SIMULATED', 'COMPLAINT', 'NAG-2026-00101', 5],
  ];
  for (const notification of notifications) await db.execute(`INSERT INTO notification_logs (channel, direction, recipient_phone, template_name, language, message_body, status, provider_message_id, related_entity, related_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [notification[0], notification[1], notification[2], notification[3], notification[4], notification[5], notification[6], `nagpur.seed.${notification[8]}`, notification[7], notification[8], hoursAgo(notification[9])]);

  console.log('[Seed] Seeded 6 Nagpur districts, 21 users, 12 complaints, 7 QR assets, 6 tankers, 6 schemes, 6 Setu centers.');
  return true;
}

module.exports = { seedIfEmpty };
