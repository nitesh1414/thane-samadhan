import type { NagpurAsset, NagpurCategory, NagpurDistrict, NagpurStaff } from './types';

export const NAGPUR_OFFICE = {
  platformName: 'Nagpur Samadhan 360',
  shortName: 'Nagpur Samadhan',
  division: 'Nagpur Division',
  authority: 'Divisional Commissioner Office, Nagpur',
  officerName: 'Smt. Vijayalakshmi Prasanna Bidari, IAS',
  officialDirectoryName: 'Smt. Vijayalakshmi Bidari, IAS',
  designation: 'Divisional Commissioner, Nagpur Division',
  email: 'divcom_nagpur@maharashtra.gov.in',
  phone: '0712-2532123',
  phoneHref: 'tel:+917122532123',
  address: 'Old Secretariat Building, Civil Lines, Nagpur-440001, Maharashtra',
  website: 'https://divcomnagpur.maharashtra.gov.in/en/',
  directory: 'https://divcomnagpur.maharashtra.gov.in/en/directory/',
  contact: 'https://divcomnagpur.maharashtra.gov.in/en/contact-us/',
  administrativeSetup: 'https://divcomnagpur.maharashtra.gov.in/en/about-department/administrative-setup/',
};

export const NAGPUR_DISTRICTS: NagpurDistrict[] = [
  { code: 'NAG', name: 'Nagpur', nameMr: 'नागपूर', nameHi: 'नागपुर', lat: 21.1458, lng: 79.0882, subdivisions: 7, talukas: 14, revenueCircles: 86, talathiSazas: 520, villages: 1956 },
  { code: 'WRD', name: 'Wardha', nameMr: 'वर्धा', nameHi: 'वर्धा', lat: 20.7452, lng: 78.596, subdivisions: 3, talukas: 8, revenueCircles: 55, talathiSazas: 327, villages: 1387 },
  { code: 'BHD', name: 'Bhandara', nameMr: 'भंडारा', nameHi: 'भंडारा', lat: 21.166, lng: 79.641, subdivisions: 3, talukas: 7, revenueCircles: 40, talathiSazas: 234, villages: 898 },
  { code: 'GON', name: 'Gondia', nameMr: 'गोंदिया', nameHi: 'गोंदिया', lat: 21.1454, lng: 80.2102, subdivisions: 4, talukas: 8, revenueCircles: 41, talathiSazas: 252, villages: 955 },
  { code: 'CHD', name: 'Chandrapur', nameMr: 'चंद्रपूर', nameHi: 'चंद्रपुर', lat: 19.9615, lng: 79.2961, subdivisions: 8, talukas: 15, revenueCircles: 73, talathiSazas: 432, villages: 1836 },
  { code: 'GAD', name: 'Gadchiroli', nameMr: 'गडचिरोली', nameHi: 'गडचिरोली', lat: 20.1656, lng: 80.01, subdivisions: 6, talukas: 12, revenueCircles: 59, talathiSazas: 347, villages: 1688 },
];

export const NAGPUR_CATEGORIES: NagpurCategory[] = [
  { code: 'POTHOLE', name: 'Potholes & Roads', icon: 'construction', color: '#C2410C', slaHours: 48, priority: 'MEDIUM' },
  { code: 'WATERLOGGING', name: 'Waterlogging', icon: 'cloud-rain', color: '#0369A1', slaHours: 6, priority: 'HIGH' },
  { code: 'SANITATION', name: 'Sanitation & Waste', icon: 'trash-2', color: '#15803D', slaHours: 12, priority: 'MEDIUM' },
  { code: 'WATER_SUPPLY', name: 'Water Supply & Leaks', icon: 'droplets', color: '#0E7490', slaHours: 12, priority: 'HIGH' },
  { code: 'STREETLIGHT', name: 'Streetlights', icon: 'lightbulb', color: '#B45309', slaHours: 24, priority: 'MEDIUM' },
  { code: 'TRAFFIC', name: 'Traffic & Signals', icon: 'traffic-cone', color: '#B91C1C', slaHours: 8, priority: 'HIGH' },
  { code: 'DRAINAGE', name: 'Drainage & Manholes', icon: 'waves', color: '#4338CA', slaHours: 16, priority: 'HIGH' },
  { code: 'TREE_FALL', name: 'Tree Fall & Pruning', icon: 'trees', color: '#047857', slaHours: 4, priority: 'CRITICAL' },
  { code: 'OTHER', name: 'Other Civic Issue', icon: 'building-2', color: '#334155', slaHours: 72, priority: 'LOW' },
];

export const NAGPUR_ASSETS: NagpurAsset[] = [
  { code: 'NAG360:ASSET:NAG-NAG-BIN-101', label: 'Civil Lines community waste bin', districtCode: 'NAG', categoryCode: 'SANITATION', address: 'Near Civil Lines Market, Nagpur', lat: 21.1517, lng: 79.0812 },
  { code: 'NAG360:ASSET:NAG-NAG-WP-401', label: 'Civil Lines water supply point', districtCode: 'NAG', categoryCode: 'WATER_SUPPLY', address: 'Civil Lines, Nagpur', lat: 21.1517, lng: 79.0812 },
  { code: 'NAG360:ASSET:WRD-RD-204', label: 'Wardha road maintenance point', districtCode: 'WRD', categoryCode: 'POTHOLE', address: 'Wardha–Nagpur Road, Wardha', lat: 20.7492, lng: 78.6012 },
  { code: 'NAG360:ASSET:BHD-SL-309', label: 'Bhandara streetlight #309', districtCode: 'BHD', categoryCode: 'STREETLIGHT', address: 'Main Road, Bhandara', lat: 21.172, lng: 79.635 },
  { code: 'NAG360:ASSET:GON-WP-401', label: 'Gondia water supply point', districtCode: 'GON', categoryCode: 'WATER_SUPPLY', address: 'Station Road, Gondia', lat: 21.151, lng: 80.205 },
  { code: 'NAG360:ASSET:CHD-DR-118', label: 'Chandrapur drainage node', districtCode: 'CHD', categoryCode: 'DRAINAGE', address: 'Near old bus stand, Chandrapur', lat: 19.967, lng: 79.29 },
  { code: 'NAG360:ASSET:GAD-TS-212', label: 'Gadchiroli tree-fall response point', districtCode: 'GAD', categoryCode: 'TREE_FALL', address: 'District Road, Gadchiroli', lat: 20.17, lng: 80.005 },
];

export const NAGPUR_STAFF: NagpurStaff[] = [
  { id: 'staff-1', name: 'Aarav Deshpande', role: 'Field Staff', districtCode: 'NAG', department: 'Roads & Drainage', phone: '9120333401', demo: true },
  { id: 'staff-2', name: 'Meera Kulkarni', role: 'Field Staff', districtCode: 'WRD', department: 'Sanitation', phone: '9120333402', demo: true },
  { id: 'staff-3', name: 'Rohan Bhoyar', role: 'District Coordinator', districtCode: 'BHD', department: 'Water Supply', phone: '9120333403', demo: true },
  { id: 'staff-4', name: 'Sneha Raut', role: 'District Coordinator', districtCode: 'GON', department: 'Electrical', phone: '9120333404', demo: true },
  { id: 'staff-5', name: 'Vikram Meshram', role: 'Department Officer', districtCode: 'CHD', department: 'Drainage', phone: '9120333405', demo: true },
  { id: 'staff-6', name: 'Priya Wankhede', role: 'Field Staff', districtCode: 'GAD', department: 'Garden & Trees', phone: '9120333406', demo: true },
];

export const NAGPUR_SCHEMES = [
  { code: 'LADKI_BAHIN', name: 'Mukhyamantri Majhi Ladki Bahin Yojana', category: 'Women', description: 'Illustrative directory entry for women-focused welfare assistance.', ageMin: 18, gender: 'female' },
  { code: 'PM_AWAS', name: 'Pradhan Mantri Awas Yojana', category: 'Housing', description: 'Illustrative directory entry for housing assistance; verify eligibility on the official portal.', ageMin: 18, gender: 'any' },
  { code: 'NFBS', name: 'National Family Benefit Scheme', category: 'Social Security', description: 'Illustrative directory entry for eligible families; verify criteria with the district office.', ageMin: 18, gender: 'any' },
  { code: 'ATAL_PENSION', name: 'Atal Pension Yojana', category: 'Pension', description: 'Illustrative directory entry for pension enrollment assistance.', ageMin: 18, gender: 'any' },
  { code: 'ANNAPURNA', name: 'Mukhyamantri Annapurna Yojana', category: 'Food Security', description: 'Illustrative directory entry for food-security assistance.', ageMin: 18, gender: 'any' },
  { code: 'STUDENT_AID', name: 'Student Welfare Assistance', category: 'Education', description: 'Illustrative directory entry for education-related assistance.', ageMin: 6, gender: 'any' },
];

export const NAGPUR_SETU_SERVICES = [
  'Income Certificate',
  'Domicile Certificate',
  'Birth Certificate',
  'Death Certificate',
  'Caste Certificate',
  'Residence Proof',
];

export const NAGPUR_TIME_SLOTS = ['09:30 - 10:30', '10:30 - 11:30', '11:30 - 12:30', '12:30 - 13:30', '14:30 - 15:30', '15:30 - 16:30'];

export const NAGPUR_SOURCES = {
  directory: NAGPUR_OFFICE.directory,
  administrativeSetup: NAGPUR_OFFICE.administrativeSetup,
  contact: NAGPUR_OFFICE.contact,
};
