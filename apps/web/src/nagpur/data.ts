import { categoryByCode } from './utils';
import { NAGPUR_DISTRICTS } from './config';
import type {
  NagpurComplaint,
  NagpurDataState,
  NagpurDistrictCode,
  NagpurPriority,
  NagpurStatus,
  NagpurTimelineEvent,
} from './types';

const hour = 3600 * 1000;
const day = 24 * hour;
const isoHoursAgo = (hours: number) => new Date(Date.now() - hours * hour).toISOString();
const isoHoursFrom = (value: string, hours: number) => new Date(new Date(value).getTime() + hours * hour).toISOString();
const isoDaysFrom = (days: number) => new Date(Date.now() + days * day).toISOString().slice(0, 10);

function event(id: string, at: string, label: string, detail: string, kind: NagpurTimelineEvent['kind'] = 'STATUS'): NagpurTimelineEvent {
  return { id, at, label, detail, kind };
}

interface ComplaintSeed {
  id: string;
  ticket: string;
  category: string;
  district: NagpurDistrictCode;
  title: string;
  description: string;
  address: string;
  name: string;
  phone: string;
  status: NagpurStatus;
  priority: NagpurPriority;
  ageHours: number;
  assignedTo: string;
  channel?: NagpurComplaint['channel'];
  rating?: number;
  feedback?: string;
  resolutionNote?: string;
  escalationLevel?: number;
  slaBreached?: boolean;
}

const complaintSeeds: ComplaintSeed[] = [
  {
    id: 'nag-001', ticket: 'NAG-2026-00101', category: 'POTHOLE', district: 'NAG',
    title: 'Deep pothole near Civil Lines junction', description: 'A large pothole is making two-wheeler movement unsafe near the Civil Lines junction.',
    address: 'Civil Lines Main Road, Nagpur', name: 'Amit Deshmukh', phone: '9120111101', status: 'IN_PROGRESS', priority: 'HIGH', ageHours: 30,
    assignedTo: 'Roads & Drainage Cell', channel: 'QR', resolutionNote: 'Inspection completed; repair material arranged.',
  },
  {
    id: 'nag-002', ticket: 'NAG-2026-00102', category: 'WATERLOGGING', district: 'WRD',
    title: 'Waterlogging after rainfall near station road', description: 'Rainwater is collecting near the station approach and slowing traffic.',
    address: 'Station Road, Wardha', name: 'Priya Sharma', phone: '9120111102', status: 'SUBMITTED', priority: 'CRITICAL', ageHours: 3,
    assignedTo: 'Unassigned', channel: 'WEB',
  },
  {
    id: 'nag-003', ticket: 'NAG-2026-00103', category: 'SANITATION', district: 'GON',
    title: 'Overflowing waste bin at Gondia market', description: 'The community waste bin has overflowed and needs an additional pickup.',
    address: 'Main Market Road, Gondia', name: 'Rahul Patil', phone: '9120111103', status: 'RESOLVED', priority: 'MEDIUM', ageHours: 52,
    assignedTo: 'Sanitation Team', channel: 'MOBILE', rating: 5, feedback: 'The team responded promptly and the area is clean now.',
    resolutionNote: 'Waste cleared, bin emptied and area disinfected.',
  },
  {
    id: 'nag-004', ticket: 'NAG-2026-00104', category: 'STREETLIGHT', district: 'BHD',
    title: 'Streetlight not working near bus stop', description: 'The streetlight near the bus stop has been dark for two nights.',
    address: 'Bus Stand Road, Bhandara', name: 'Sunita Ramteke', phone: '9120111104', status: 'ASSIGNED', priority: 'MEDIUM', ageHours: 20,
    assignedTo: 'Electrical Department', channel: 'WEB',
  },
  {
    id: 'nag-005', ticket: 'NAG-2026-00105', category: 'DRAINAGE', district: 'CHD',
    title: 'Blocked drainage near old bus stand', description: 'A blocked drain is causing water to enter the nearby lane during rain.',
    address: 'Old Bus Stand Lane, Chandrapur', name: 'Imran Khan', phone: '9120111105', status: 'VERIFIED', priority: 'HIGH', ageHours: 28,
    assignedTo: 'Drainage Department', channel: 'QR', resolutionNote: 'On-site verification recorded; clearing crew assigned.',
  },
  {
    id: 'nag-006', ticket: 'NAG-2026-00106', category: 'TREE_FALL', district: 'GAD',
    title: 'Fallen tree blocking district road', description: 'A fallen tree is partially blocking the road and needs immediate clearance.',
    address: 'District Road, Gadchiroli', name: 'Mangesh Netti', phone: '9120111106', status: 'IN_PROGRESS', priority: 'CRITICAL', ageHours: 8,
    assignedTo: 'Garden & Trees Cell', channel: 'HELPLINE', escalationLevel: 2,
  },
  {
    id: 'nag-007', ticket: 'NAG-2026-00107', category: 'WATER_SUPPLY', district: 'NAG',
    title: 'Water leak near residential lane', description: 'A supply leak is wasting water and making the lane muddy.',
    address: 'Residential Lane 4, Nagpur', name: 'Neha Joshi', phone: '9120111107', status: 'CLOSED', priority: 'HIGH', ageHours: 76,
    assignedTo: 'Water Supply Department', channel: 'WEB', rating: 4, feedback: 'Leak was repaired within the expected time.',
    resolutionNote: 'Valve repaired and supply restored.',
  },
  {
    id: 'nag-008', ticket: 'NAG-2026-00108', category: 'TRAFFIC', district: 'WRD',
    title: 'Traffic signal not responding', description: 'The signal at the main crossing is not responding to the timer.',
    address: 'Main Crossing, Wardha', name: 'Sandeep Rao', phone: '9120111108', status: 'SUBMITTED', priority: 'HIGH', ageHours: 7,
    assignedTo: 'Unassigned', channel: 'QR',
  },
  {
    id: 'nag-009', ticket: 'NAG-2026-00109', category: 'SANITATION', district: 'BHD',
    title: 'Garbage dumping near empty plot', description: 'Fresh garbage dumping has been reported near an empty plot.',
    address: 'Station Road, Bhandara', name: 'Kavita Meshram', phone: '9120111109', status: 'REOPENED', priority: 'MEDIUM', ageHours: 96,
    assignedTo: 'Sanitation Team', channel: 'WEB', escalationLevel: 1, slaBreached: true,
    resolutionNote: 'Earlier cleanup did not address the repeated dumping.',
  },
  {
    id: 'nag-010', ticket: 'NAG-2026-00110', category: 'POTHOLE', district: 'GON',
    title: 'Road patch needed near school gate', description: 'The road surface is damaged near the school entrance.',
    address: 'School Road, Gondia', name: 'Dinesh Bhende', phone: '9120111110', status: 'ASSIGNED', priority: 'MEDIUM', ageHours: 15,
    assignedTo: 'Roads & Drainage Cell', channel: 'WEB',
  },
  {
    id: 'nag-011', ticket: 'NAG-2026-00111', category: 'OTHER', district: 'CHD',
    title: 'Request for street cleaning assistance', description: 'Residents request additional cleaning support near the community area.',
    address: 'Community Area, Chandrapur', name: 'Asha Kamble', phone: '9120111111', status: 'RESOLVED', priority: 'LOW', ageHours: 60,
    assignedTo: 'Sanitation Team', channel: 'HELPLINE', rating: 5, feedback: 'Helpful response from the local team.',
    resolutionNote: 'Cleaning support completed.',
  },
  {
    id: 'nag-012', ticket: 'NAG-2026-00112', category: 'WATERLOGGING', district: 'GAD',
    title: 'Drainage overflow near market lane', description: 'Drain water is overflowing into the market lane.',
    address: 'Market Lane, Gadchiroli', name: 'Ramesh Dodla', phone: '9120111112', status: 'IN_PROGRESS', priority: 'HIGH', ageHours: 42,
    assignedTo: 'Drainage Department', channel: 'QR', escalationLevel: 1, slaBreached: true,
  },
];

function makeComplaint(seed: ComplaintSeed): NagpurComplaint {
  const category = categoryByCode(seed.category);
  const createdAt = isoHoursAgo(seed.ageHours);
  const updatedAt = isoHoursAgo(Math.max(0, seed.ageHours - 2));
  const timeline: NagpurTimelineEvent[] = [
    event(`${seed.id}-created`, createdAt, 'Complaint registered', `${seed.ticket} received through ${seed.channel || 'WEB'}.`, 'CREATED'),
  ];
  if (seed.assignedTo !== 'Unassigned') {
    timeline.push(event(`${seed.id}-assigned`, isoHoursAgo(Math.max(0, seed.ageHours - 1)), 'Assigned to department', seed.assignedTo, 'ASSIGNED'));
  }
  if (['VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(seed.status)) {
    timeline.push(event(`${seed.id}-verified`, isoHoursAgo(Math.max(0, seed.ageHours - 4)), 'On-site verification', 'Field team verification recorded in the demonstration workflow.', 'VERIFIED'));
  }
  if (['IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'].includes(seed.status)) {
    timeline.push(event(`${seed.id}-progress`, updatedAt, seed.status === 'REOPENED' ? 'Complaint reopened' : 'Resolution work in progress', seed.resolutionNote || 'The responsible department is processing the request.', 'STATUS'));
  }
  if (['RESOLVED', 'CLOSED'].includes(seed.status)) {
    timeline.push(event(`${seed.id}-resolved`, updatedAt, 'Resolution recorded', seed.resolutionNote || 'Issue marked as resolved.', 'STATUS'));
  }
  if (seed.rating) {
    timeline.push(event(`${seed.id}-feedback`, updatedAt, 'Citizen feedback received', `${seed.rating}/5 · ${seed.feedback || 'Thank you for the feedback.'}`, 'FEEDBACK'));
  }
  if (seed.escalationLevel) {
    timeline.push(event(`${seed.id}-escalation`, updatedAt, `Escalated to level ${seed.escalationLevel}`, 'SLA escalation recorded for supervisory review.', 'ESCALATED'));
  }
  const district = NAGPUR_DISTRICTS.find((item) => item.code === seed.district) || NAGPUR_DISTRICTS[0];
  return {
    id: seed.id,
    ticketNo: seed.ticket,
    categoryCode: seed.category,
    districtCode: seed.district,
    title: seed.title,
    description: seed.description,
    address: seed.address,
    lat: district.lat,
    lng: district.lng,
    citizenName: seed.name,
    citizenPhone: seed.phone,
    channel: seed.channel || 'WEB',
    priority: seed.priority,
    status: seed.status,
    slaHours: category.slaHours,
    slaDueAt: isoHoursFrom(createdAt, category.slaHours),
    createdAt,
    updatedAt,
    assignedTo: seed.assignedTo,
    qrVerified: seed.channel === 'QR',
    gpsVerified: ['VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(seed.status),
    escalationLevel: seed.escalationLevel || 0,
    slaBreached: seed.slaBreached || (seed.ageHours > category.slaHours && !['RESOLVED', 'CLOSED'].includes(seed.status)),
    resolutionNote: seed.resolutionNote,
    rating: seed.rating,
    feedback: seed.feedback,
    photos: [],
    timeline: timeline.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()),
  };
}

export function createInitialNagpurData(): NagpurDataState {
  return {
    complaints: complaintSeeds.map(makeComplaint),
    tankerRequests: [
      { id: 'tank-001', reference: 'TNK-NAG-2026-0301', name: 'Society Secretariat', phone: '9120112001', districtCode: 'NAG', quantity: 10000, neededOn: isoDaysFrom(1), status: 'DISPATCHED', otp: '4821', createdAt: isoHoursAgo(5) },
      { id: 'tank-002', reference: 'TNK-NAG-2026-0302', name: 'Wardha Community Centre', phone: '9120112002', districtCode: 'WRD', quantity: 6000, neededOn: isoDaysFrom(2), status: 'REQUESTED', createdAt: isoHoursAgo(2) },
    ],
    appointments: [
      { id: 'setu-001', reference: 'SETU-NAG-2026-0401', name: 'Demo Citizen', phone: '9120113001', districtCode: 'NAG', service: 'Income Certificate', date: isoDaysFrom(1), slot: '10:30 - 11:30', status: 'BOOKED', createdAt: isoHoursAgo(4) },
      { id: 'setu-002', reference: 'SETU-NAG-2026-0402', name: 'Demo Citizen', phone: '9120113002', districtCode: 'CHD', service: 'Domicile Certificate', date: isoDaysFrom(3), slot: '12:30 - 13:30', status: 'BOOKED', createdAt: isoHoursAgo(1) },
    ],
    schemeInterests: [],
  };
}
