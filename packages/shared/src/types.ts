export type Language = string;

export interface GoogleLanguageOption {
  code: string;
  name: string;
  native_name: string;
  region?: 'India' | 'Global';
}

export interface TranslatorLanguage {
  code: string;
  name: string;
  native_name: string;
  is_default: number | boolean;
  sort_order: number;
  created_at?: string;
}

export type UserRole =
  | 'CITIZEN'
  | 'FIELD_STAFF'
  | 'WARD_OFFICER'
  | 'DEPT_OFFICER'
  | 'ADMIN'
  | 'COMMISSIONER';

export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ComplaintStatus =
  | 'SUBMITTED'
  | 'ASSIGNED'
  | 'VERIFIED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REOPENED'
  | 'REJECTED';

export type ComplaintChannel = 'WEB' | 'MOBILE' | 'QR' | 'WHATSAPP' | 'HELPLINE';

export type PhotoStage = 'CITIZEN' | 'BEFORE' | 'DURING' | 'AFTER';

export type TankerStatus =
  | 'IDLE'
  | 'FILLING'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'MAINTENANCE';

export type DeliveryStatus =
  | 'REQUESTED'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'VERIFIED'
  | 'CANCELLED';

export type SetuStatus = 'BOOKED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface User {
  id: number;
  phone: string;
  full_name: string;
  email?: string | null;
  role: UserRole;
  ward_id?: number | null;
  ward_name?: string | null;
  department?: string | null;
  designation?: string | null;
  employee_code?: string | null;
  preferred_lang: Language;
  whatsapp_opt_in: number | boolean;
  is_on_duty?: number | boolean;
  last_lat?: number | null;
  last_lng?: number | null;
  last_seen_at?: string | null;
}

export interface Ward {
  id: number;
  code: string;
  name_en: string;
  name_mr: string;
  name_hi: string;
  zone_number: number;
  center_lat: number;
  center_lng: number;
  population: number | null;
  district_office_address: string;
  helpline: string;
  geojson?: {
    type: 'Polygon';
    coordinates: number[][][];
  };
}

export interface Category {
  id: number;
  code: string;
  name_en: string;
  name_mr: string;
  name_hi: string;
  department: string;
  default_priority: ComplaintPriority;
  sla_hours: number;
  icon: string;
  color: string;
}

export interface ComplaintPhoto {
  id: number;
  complaint_id: number;
  stage: PhotoStage;
  file_url: string;
  caption?: string | null;
  uploaded_by?: number | null;
  lat?: number | null;
  lng?: number | null;
  captured_at: string;
}

export interface ComplaintUpdate {
  id: number;
  complaint_id: number;
  actor_id?: number | null;
  actor_name: string;
  actor_role: string;
  event_type: string;
  from_status?: string | null;
  to_status?: string | null;
  note: string;
  is_internal: number | boolean;
  lat?: number | null;
  lng?: number | null;
  created_at: string;
}

export interface CitizenFeedback {
  id: number;
  complaint_id: number;
  rating: number;
  comment?: string | null;
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  created_at: string;
}

export interface Complaint {
  id: number;
  ticket_no: string;
  citizen_id?: number | null;
  citizen_name: string;
  citizen_phone: string;
  category_code: string;
  category_name_en?: string;
  category_name_mr?: string;
  category_name_hi?: string;
  category_color?: string;
  department: string;
  title: string;
  description: string;
  ward_id: number;
  ward_code?: string;
  ward_name_en?: string;
  ward_name_mr?: string;
  ward_name_hi?: string;
  address: string;
  landmark?: string | null;
  lat: number;
  lng: number;
  channel: ComplaintChannel;
  qr_asset_code?: string | null;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  assigned_officer_id?: number | null;
  assigned_officer_name?: string | null;
  assigned_field_id?: number | null;
  assigned_field_name?: string | null;
  sla_hours: number;
  sla_due_at: string;
  sla_breached: number | boolean;
  escalation_level: number;
  qr_verified: number | boolean;
  qr_verified_at?: string | null;
  gps_verified: number | boolean;
  gps_verify_distance_m?: number | null;
  resolution_notes?: string | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  reopen_count: number;
  ai_triage_summary?: string | null;
  language: Language;
  created_at: string;
  updated_at: string;
  photos?: ComplaintPhoto[];
  updates?: ComplaintUpdate[];
  feedback?: CitizenFeedback | null;
  escalations?: Array<{
    id: number;
    from_level: number;
    to_level: number;
    escalated_to_name: string;
    reason: string;
    created_at: string;
  }>;
  photo_count?: number;
}

export interface QrAsset {
  id: number;
  qr_code: string;
  asset_type: string;
  label: string;
  ward_id: number;
  ward_name_en?: string;
  default_category_code: string;
  address: string;
  lat: number;
  lng: number;
  scan_count: number;
  last_scanned_at?: string | null;
}

export interface WaterTanker {
  id: number;
  vehicle_no: string;
  driver_name: string;
  driver_phone: string;
  capacity_liters: number;
  home_ward_id: number;
  home_ward_name?: string;
  filling_station: string;
  status: TankerStatus;
  current_lat: number;
  current_lng: number;
  speed_kmph: number;
  last_gps_at: string;
}

export interface TankerDelivery {
  id: number;
  request_code: string;
  tanker_id?: number | null;
  vehicle_no?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  ward_id: number;
  ward_name_en?: string;
  requester_name: string;
  requester_phone: string;
  society_or_area: string;
  address: string;
  dest_lat: number;
  dest_lng: number;
  quantity_liters: number;
  qr_point_code?: string | null;
  delivery_otp?: string;
  status: DeliveryStatus;
  eta_minutes?: number | null;
  dispatched_at?: string | null;
  delivered_at?: string | null;
  verified_qr: number | boolean;
  verified_otp: number | boolean;
  verified_gps_distance_m?: number | null;
  delivery_photo_url?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface WelfareScheme {
  id: number;
  code: string;
  category: string;
  department: string;
  title_en: string;
  title_mr: string;
  title_hi: string;
  summary_en: string;
  summary_mr: string;
  summary_hi: string;
  benefit_en: string;
  benefit_mr: string;
  benefit_hi: string;
  eligibility: string[];
  documents: string[];
  apply_url?: string | null;
  min_age?: number | null;
  max_age?: number | null;
  max_income?: number | null;
  target_gender: 'ALL' | 'FEMALE' | 'MALE';
  target_group: string;
  is_active: number | boolean;
  interest_count: number;
}

export interface SetuCenter {
  id: number;
  code: string;
  ward_id: number;
  ward_name_en?: string;
  name_en: string;
  name_mr: string;
  name_hi: string;
  address: string;
  hours: string;
  counters_count: number;
  phone: string;
  lat: number;
  lng: number;
}

export interface SetuService {
  id: number;
  code: string;
  name_en: string;
  name_mr: string;
  name_hi: string;
  fee_inr: number;
  processing_days: number;
  documents: string[];
}

export interface SetuAppointment {
  id: number;
  token_no: string;
  center_id: number;
  center_name_en?: string;
  center_address?: string;
  service_code: string;
  service_name_en?: string;
  applicant_name: string;
  applicant_phone: string;
  appointment_date: string;
  time_slot: string;
  status: SetuStatus;
  counter_no?: number | null;
  qr_payload: string;
  remarks?: string | null;
  created_at: string;
}

export interface OfflineMutation {
  client_sync_id: string;
  mutation_type:
    | 'CREATE_COMPLAINT'
    | 'VERIFY_COMPLAINT'
    | 'UPDATE_STATUS'
    | 'ADD_NOTE'
    | 'ASSIGN_COMPLAINT'
    | 'VERIFY_TANKER';
  payload: Record<string, unknown>;
  created_at: string;
  retries?: number;
  last_error?: string | null;
}

export interface ParsedQr {
  raw: string;
  kind: 'ASSET' | 'COMPLAINT' | 'TANKER' | 'SETU' | 'UNKNOWN';
  code: string;
}
