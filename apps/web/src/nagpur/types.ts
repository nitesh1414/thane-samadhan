export type NagpurDistrictCode = 'NAG' | 'WRD' | 'BHD' | 'GON' | 'CHD' | 'GAD';
export type NagpurPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type NagpurStatus =
  | 'SUBMITTED'
  | 'ASSIGNED'
  | 'VERIFIED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REOPENED'
  | 'REJECTED';

export interface NagpurDistrict {
  code: NagpurDistrictCode;
  name: string;
  nameMr: string;
  nameHi: string;
  lat: number;
  lng: number;
  subdivisions: number;
  talukas: number;
  revenueCircles: number;
  talathiSazas: number;
  villages: number;
}

export interface NagpurCategory {
  code: string;
  name: string;
  icon: string;
  color: string;
  slaHours: number;
  priority: NagpurPriority;
}

export interface NagpurPhoto {
  name: string;
  dataUrl: string;
  stage: 'CITIZEN' | 'BEFORE' | 'AFTER';
}

export interface NagpurTimelineEvent {
  id: string;
  at: string;
  label: string;
  detail: string;
  kind: 'CREATED' | 'ASSIGNED' | 'VERIFIED' | 'STATUS' | 'FEEDBACK' | 'ESCALATED';
}

export interface NagpurComplaint {
  id: string;
  ticketNo: string;
  categoryCode: string;
  districtCode: NagpurDistrictCode;
  title: string;
  description: string;
  address: string;
  landmark?: string;
  lat: number;
  lng: number;
  citizenName: string;
  citizenPhone: string;
  channel: 'WEB' | 'QR' | 'WHATSAPP' | 'HELPLINE' | 'MOBILE';
  priority: NagpurPriority;
  status: NagpurStatus;
  slaHours: number;
  slaDueAt: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: string;
  qrVerified?: boolean;
  gpsVerified?: boolean;
  escalationLevel: number;
  slaBreached?: boolean;
  resolutionNote?: string;
  rating?: number;
  feedback?: string;
  photos: NagpurPhoto[];
  timeline: NagpurTimelineEvent[];
}

export interface NagpurStaff {
  id: string;
  name: string;
  role: 'Field Staff' | 'District Coordinator' | 'Department Officer';
  districtCode: NagpurDistrictCode;
  department: string;
  phone: string;
  demo?: boolean;
}

export interface NagpurAsset {
  code: string;
  label: string;
  districtCode: NagpurDistrictCode;
  categoryCode: string;
  address: string;
  lat: number;
  lng: number;
}

export interface NagpurTankerRequest {
  id: string;
  reference: string;
  name: string;
  phone: string;
  districtCode: NagpurDistrictCode;
  quantity: number;
  neededOn: string;
  status: 'REQUESTED' | 'DISPATCHED' | 'DELIVERED';
  otp?: string;
  createdAt: string;
}

export interface NagpurAppointment {
  id: string;
  reference: string;
  name: string;
  phone: string;
  districtCode: NagpurDistrictCode;
  service: string;
  date: string;
  slot: string;
  status: 'BOOKED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
}

export interface NagpurSchemeInterest {
  id: string;
  schemeCode: string;
  name: string;
  phone: string;
  districtCode: NagpurDistrictCode;
  createdAt: string;
}

export interface NagpurDataState {
  complaints: NagpurComplaint[];
  tankerRequests: NagpurTankerRequest[];
  appointments: NagpurAppointment[];
  schemeInterests: NagpurSchemeInterest[];
}
