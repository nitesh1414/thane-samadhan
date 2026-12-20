import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialNagpurData } from './data';
import { categoryByCode, uid } from './utils';
import type {
  NagpurAppointment,
  NagpurComplaint,
  NagpurDataState,
  NagpurPhoto,
  NagpurSchemeInterest,
  NagpurTankerRequest,
} from './types';

const STORAGE_KEY = 'nagpur-samadhan-360-demo-v1';

export interface NewNagpurComplaint {
  categoryCode: string;
  districtCode: NagpurComplaint['districtCode'];
  title: string;
  description: string;
  address: string;
  landmark?: string;
  lat: number;
  lng: number;
  citizenName: string;
  citizenPhone: string;
  channel?: NagpurComplaint['channel'];
  priority?: NagpurComplaint['priority'];
  photos?: NagpurPhoto[];
  qrAssetCode?: string;
}

interface NagpurDataContextValue extends NagpurDataState {
  addComplaint: (input: NewNagpurComplaint) => NagpurComplaint;
  updateComplaint: (id: string, patch: Partial<NagpurComplaint>) => void;
  rateComplaint: (id: string, rating: number, feedback: string) => void;
  reopenComplaint: (id: string, reason: string) => void;
  verifyComplaint: (id: string, method: 'GPS' | 'QR') => void;
  runSlaSweep: () => number;
  addTankerRequest: (input: Omit<NagpurTankerRequest, 'id' | 'reference' | 'status' | 'createdAt'>) => NagpurTankerRequest;
  updateTankerStatus: (id: string, status: NagpurTankerRequest['status']) => void;
  addAppointment: (input: Omit<NagpurAppointment, 'id' | 'reference' | 'status' | 'createdAt'>) => NagpurAppointment;
  updateAppointmentStatus: (id: string, status: NagpurAppointment['status']) => void;
  addSchemeInterest: (input: Omit<NagpurSchemeInterest, 'id' | 'createdAt'>) => void;
  resetDemoData: () => void;
}

const NagpurDataContext = createContext<NagpurDataContextValue | null>(null);

function loadData(): NagpurDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialNagpurData();
    const parsed = JSON.parse(raw) as Partial<NagpurDataState>;
    const fallback = createInitialNagpurData();
    return {
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : fallback.complaints,
      tankerRequests: Array.isArray(parsed.tankerRequests) ? parsed.tankerRequests : fallback.tankerRequests,
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : fallback.appointments,
      schemeInterests: Array.isArray(parsed.schemeInterests) ? parsed.schemeInterests : fallback.schemeInterests,
    };
  } catch {
    return createInitialNagpurData();
  }
}

function nextTicket(complaints: NagpurComplaint[]) {
  const year = new Date().getFullYear();
  const highest = complaints.reduce((max, complaint) => {
    const match = complaint.ticketNo.match(/-(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 100);
  return `NAG-${year}-${String(highest + 1).padStart(5, '0')}`;
}

function nextReference(complaints: Array<{ reference: string }>, prefix: string) {
  const highest = complaints.reduce((max, item) => {
    const match = item.reference.match(/-(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 400);
  return `${prefix}-${new Date().getFullYear()}-${String(highest + 1).padStart(4, '0')}`;
}

export function NagpurDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<NagpurDataState>(loadData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // The demo remains usable in memory if browser storage is full or blocked.
    }
  }, [data]);

  const value = useMemo<NagpurDataContextValue>(() => ({
    ...data,
    addComplaint: (input) => {
      const now = new Date().toISOString();
      const category = categoryByCode(input.categoryCode);
      const ticketNo = nextTicket(data.complaints);
      const complaint: NagpurComplaint = {
        id: uid('nag'),
        ticketNo,
        categoryCode: input.categoryCode,
        districtCode: input.districtCode,
        title: input.title.trim(),
        description: input.description.trim(),
        address: input.address.trim(),
        landmark: input.landmark?.trim(),
        lat: input.lat,
        lng: input.lng,
        citizenName: input.citizenName.trim(),
        citizenPhone: input.citizenPhone.trim(),
        channel: input.channel || (input.qrAssetCode ? 'QR' : 'WEB'),
        priority: input.priority || category.priority,
        status: 'SUBMITTED',
        slaHours: category.slaHours,
        slaDueAt: new Date(Date.now() + category.slaHours * 3600 * 1000).toISOString(),
        createdAt: now,
        updatedAt: now,
        assignedTo: 'Unassigned',
        escalationLevel: 0,
        photos: input.photos || [],
        timeline: [{ id: uid('event'), at: now, label: 'Complaint registered', detail: `${ticketNo} received through ${input.channel || (input.qrAssetCode ? 'QR' : 'WEB')}.`, kind: 'CREATED' }],
      };
      setData((previous) => ({ ...previous, complaints: [complaint, ...previous.complaints] }));
      return complaint;
    },
    updateComplaint: (id, patch) => {
      setData((previous) => ({
        ...previous,
        complaints: previous.complaints.map((complaint) => {
          if (complaint.id !== id) return complaint;
          const now = new Date().toISOString();
          const next = { ...complaint, ...patch, updatedAt: now };
          const events = [...complaint.timeline];
          if (patch.status && patch.status !== complaint.status) {
            events.push({ id: uid('event'), at: now, label: `Status changed to ${patch.status.replaceAll('_', ' ').toLowerCase()}`, detail: patch.resolutionNote || 'Updated by the Nagpur division operations team.', kind: 'STATUS' });
          } else if (patch.assignedTo && patch.assignedTo !== complaint.assignedTo) {
            events.push({ id: uid('event'), at: now, label: 'Assignment updated', detail: patch.assignedTo, kind: 'ASSIGNED' });
          } else if (patch.escalationLevel && patch.escalationLevel > complaint.escalationLevel) {
            events.push({ id: uid('event'), at: now, label: `Escalated to level ${patch.escalationLevel}`, detail: 'SLA escalation recorded for supervisory review.', kind: 'ESCALATED' });
          }
          return { ...next, timeline: events };
        }),
      }));
    },
    rateComplaint: (id, rating, feedback) => {
      setData((previous) => ({
        ...previous,
        complaints: previous.complaints.map((complaint) => complaint.id === id ? {
          ...complaint,
          rating,
          feedback,
          updatedAt: new Date().toISOString(),
          timeline: [...complaint.timeline, { id: uid('event'), at: new Date().toISOString(), label: 'Citizen feedback received', detail: `${rating}/5 · ${feedback || 'Thank you for the feedback.'}`, kind: 'FEEDBACK' }],
        } : complaint),
      }));
    },
    reopenComplaint: (id, reason) => {
      setData((previous) => ({
        ...previous,
        complaints: previous.complaints.map((complaint) => complaint.id === id ? {
          ...complaint,
          status: 'REOPENED',
          escalationLevel: Math.max(1, complaint.escalationLevel),
          updatedAt: new Date().toISOString(),
          timeline: [...complaint.timeline, { id: uid('event'), at: new Date().toISOString(), label: 'Complaint reopened', detail: reason || 'Citizen requested further action.', kind: 'STATUS' }],
        } : complaint),
      }));
    },
    verifyComplaint: (id, method) => {
      setData((previous) => ({
        ...previous,
        complaints: previous.complaints.map((complaint) => complaint.id === id ? {
          ...complaint,
          status: 'VERIFIED',
          qrVerified: method === 'QR' ? true : complaint.qrVerified,
          gpsVerified: method === 'GPS' ? true : complaint.gpsVerified,
          updatedAt: new Date().toISOString(),
          timeline: [...complaint.timeline, { id: uid('event'), at: new Date().toISOString(), label: `${method} verification recorded`, detail: 'Demonstration field verification completed.', kind: 'VERIFIED' }],
        } : complaint),
      }));
    },
    runSlaSweep: () => {
      const now = Date.now();
      const overdue = data.complaints.filter((complaint) => !['RESOLVED', 'CLOSED', 'REJECTED'].includes(complaint.status) && new Date(complaint.slaDueAt).getTime() <= now);
      if (overdue.length) {
        const ids = new Set(overdue.map((complaint) => complaint.id));
        setData((previous) => ({
          ...previous,
          complaints: previous.complaints.map((complaint) => ids.has(complaint.id) ? {
            ...complaint,
            slaBreached: true,
            escalationLevel: Math.max(1, complaint.escalationLevel),
            updatedAt: new Date().toISOString(),
            timeline: [...complaint.timeline, { id: uid('event'), at: new Date().toISOString(), label: 'SLA sweep: escalation recorded', detail: 'The complaint crossed its demonstration SLA deadline.', kind: 'ESCALATED' }],
          } : complaint),
        }));
      }
      return overdue.length;
    },
    addTankerRequest: (input) => {
      const request: NagpurTankerRequest = {
        ...input,
        id: uid('tank'),
        reference: nextReference(data.tankerRequests, 'TNK-NAG'),
        status: 'REQUESTED',
        createdAt: new Date().toISOString(),
      };
      setData((previous) => ({ ...previous, tankerRequests: [request, ...previous.tankerRequests] }));
      return request;
    },
    updateTankerStatus: (id, status) => {
      setData((previous) => ({
        ...previous,
        tankerRequests: previous.tankerRequests.map((request) => request.id === id ? { ...request, status, otp: status === 'DELIVERED' || status === 'DISPATCHED' ? request.otp || String(Math.floor(1000 + Math.random() * 9000)) : request.otp } : request),
      }));
    },
    addAppointment: (input) => {
      const appointment: NagpurAppointment = {
        ...input,
        id: uid('setu'),
        reference: nextReference(data.appointments, 'SETU-NAG'),
        status: 'BOOKED',
        createdAt: new Date().toISOString(),
      };
      setData((previous) => ({ ...previous, appointments: [appointment, ...previous.appointments] }));
      return appointment;
    },
    updateAppointmentStatus: (id, status) => {
      setData((previous) => ({ ...previous, appointments: previous.appointments.map((appointment) => appointment.id === id ? { ...appointment, status } : appointment) }));
    },
    addSchemeInterest: (input) => {
      setData((previous) => ({ ...previous, schemeInterests: [{ ...input, id: uid('scheme'), createdAt: new Date().toISOString() }, ...previous.schemeInterests] }));
    },
    resetDemoData: () => setData(createInitialNagpurData()),
  }), [data]);

  return <NagpurDataContext.Provider value={value}>{children}</NagpurDataContext.Provider>;
}

export function useNagpurData() {
  const context = useContext(NagpurDataContext);
  if (!context) throw new Error('useNagpurData must be used inside NagpurDataProvider');
  return context;
}
