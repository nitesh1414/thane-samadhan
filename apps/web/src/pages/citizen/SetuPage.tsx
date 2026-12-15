import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, FileText, MapPin, Phone, Search } from 'lucide-react';
import { localized, type SetuAppointment, type SetuCenter, type SetuService } from '@ts360/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import { useToast } from '../../contexts/ToastContext';
import { todayIsoDate } from '../../lib/format';
import { QrCodeCard } from '../../components/QrCodeCard';

interface SlotInfo {
  slot: string;
  booked: number;
  capacity: number;
  available: number;
}

export function SetuPage() {
  const { lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();

  const [centers, setCenters] = useState<SetuCenter[]>([]);
  const [services, setServices] = useState<SetuService[]>([]);
  const [centerId, setCenterId] = useState<string>('');
  const [serviceCode, setServiceCode] = useState<string>('INCOME_CERT');
  const [date, setDate] = useState<string>(todayIsoDate(1));
  const [slots, setSlots] = useState<SlotInfo[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [name, setName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [booking, setBooking] = useState(false);
  const [confirmed, setConfirmed] = useState<SetuAppointment | null>(null);

  const [lookupPhone, setLookupPhone] = useState(user?.phone || '');
  const [myBookings, setMyBookings] = useState<SetuAppointment[]>([]);

  useEffect(() => {
    api<{ centers: SetuCenter[] }>('/setu/centers').then((r) => {
      setCenters(r.centers);
      if (r.centers[0]) setCenterId(String(r.centers[0].id));
    });
    api<{ services: SetuService[] }>('/setu/services').then((r) => setServices(r.services));
  }, []);

  useEffect(() => {
    if (!centerId || !date) return;
    api<{ slots: SlotInfo[] }>(`/setu/slots?center_id=${centerId}&date=${date}`)
      .then((r) => {
        setSlots(r.slots);
        const firstAvail = r.slots.find((s) => s.available > 0);
        setSelectedSlot(firstAvail?.slot || '');
      })
      .catch(() => {});
  }, [centerId, date]);

  const loadBookings = (p?: string) => {
    const target = (p ?? lookupPhone).replace(/\D/g, '');
    if (target.length !== 10) return;
    api<{ appointments: SetuAppointment[] }>(`/setu/appointments?phone=${target}`)
      .then((r) => setMyBookings(r.appointments))
      .catch(() => {});
  };

  useEffect(() => {
    if (user?.phone) {
      setName(user.full_name);
      setPhone(user.phone);
      setLookupPhone(user.phone);
      loadBookings(user.phone);
    }
  }, [user]);

  const activeService = services.find((s) => s.code === serviceCode);
  const activeCenter = centers.find((c) => String(c.id) === centerId);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      toast('Please choose an available time slot.', 'error');
      return;
    }
    setBooking(true);
    try {
      const res = await api<{ appointment: SetuAppointment }>('/setu/appointments', {
        method: 'POST',
        body: JSON.stringify({
          center_id: Number(centerId),
          service_code: serviceCode,
          applicant_name: name,
          applicant_phone: phone,
          appointment_date: date,
          time_slot: selectedSlot,
          language: lang,
        }),
      });
      setConfirmed(res.appointment);
      toast(`Appointment booked! Token ${res.appointment.token_no}`);
      setLookupPhone(phone);
      loadBookings(phone);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBooking(false);
    }
  };

  const handleCancel = async (id: number) => {
    try {
      await api(`/setu/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'CANCELLED' }) });
      toast('Appointment cancelled.', 'info');
      loadBookings();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">Setu Suvidha Appointment Booking</h1>
        <p className="text-sm text-slate-600 mt-1">
          Skip the queue at Thane Setu Kendras. Reserve a counter token with instant QR pass and WhatsApp confirmation.
        </p>
      </div>

      {confirmed && (
        <div className="card overflow-hidden border-emerald-200">
          <div className="bg-emerald-700 text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-5 h-5 text-emerald-200" />
              Setu Token Confirmed — {confirmed.token_no}
            </div>
            <button onClick={() => setConfirmed(null)} className="text-xs underline">Close</button>
          </div>
          <div className="p-6 flex flex-col sm:flex-row items-center gap-6">
            <QrCodeCard payload={confirmed.qr_payload} title={confirmed.token_no} subtitle={`Counter #${confirmed.counter_no}`} size={148} />
            <div className="text-sm space-y-1.5">
              <div className="font-extrabold text-civic-900 text-lg">{confirmed.service_name_en}</div>
              <div className="text-slate-600">{confirmed.center_name_en}</div>
              <div className="text-xs text-slate-500">{confirmed.center_address}</div>
              <div className="pt-2 flex flex-wrap gap-3 text-xs font-semibold text-civic-900">
                <span className="inline-flex items-center gap-1 rounded bg-civic-50 px-2.5 py-1"><Calendar className="w-3.5 h-3.5" /> {confirmed.appointment_date}</span>
                <span className="inline-flex items-center gap-1 rounded bg-civic-50 px-2.5 py-1"><Clock className="w-3.5 h-3.5" /> {confirmed.time_slot}</span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 text-emerald-800 px-2.5 py-1">Counter #{confirmed.counter_no}</span>
              </div>
              <p className="text-xs text-slate-500 pt-1">Carry original documents + 1 photocopy. WhatsApp confirmation sent.</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleBook} className="lg:col-span-8 card p-6 space-y-5">
          <h2 className="text-base font-extrabold text-civic-900">Book a Timed Token</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-field">Select Setu Kendra</label>
              <select value={centerId} onChange={(e) => setCenterId(e.target.value)} className="input-field">
                {centers.map((c) => (
                  <option key={c.id} value={c.id}>{localized(c as any, 'name', lang)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Select Citizen Service</label>
              <select value={serviceCode} onChange={(e) => setServiceCode(e.target.value)} className="input-field">
                {services.map((s) => (
                  <option key={s.code} value={s.code}>
                    {localized(s as any, 'name', lang)} (₹{s.fee_inr})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-field">Appointment Date</label>
              <input
                type="date"
                required
                min={todayIsoDate(0)}
                max={todayIsoDate(30)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Applicant Name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="As on Aadhaar" />
            </div>
            <div>
              <label className="label-field">Mobile Number *</label>
              <input required maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} className="input-field tabular-nums" placeholder="10-digit mobile" />
            </div>
          </div>

          <div>
            <label className="label-field">Available Time Slots ({date})</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {slots.map((s) => {
                const full = s.available === 0;
                const active = selectedSlot === s.slot;
                return (
                  <button
                    key={s.slot}
                    type="button"
                    disabled={full}
                    onClick={() => setSelectedSlot(s.slot)}
                    className={`rounded-lg border p-2.5 text-center transition ${
                      active
                        ? 'border-civic-800 bg-civic-800 text-white'
                        : full
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'border-slate-200 hover:border-civic-500 bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold tabular-nums">{s.slot}</div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'text-amber-200' : 'text-emerald-700'}`}>
                      {full ? 'Full' : `${s.available}/${s.capacity} left`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={booking || !selectedSlot} className="btn-accent !px-6">
            {booking ? 'Booking...' : 'Confirm & Generate QR Token'}
          </button>
        </form>

        {/* Checklist & Center Card */}
        <div className="lg:col-span-4 space-y-4">
          {activeService && (
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2 text-civic-900 font-extrabold text-sm">
                <FileText className="w-4 h-4 text-saffron-600" />
                {localized(activeService as any, 'name', lang)}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Govt. Fee</div>
                  <div className="text-base font-extrabold text-civic-900 tabular-nums">₹{activeService.fee_inr}</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
                  <div className="text-[10px] font-bold uppercase text-slate-500">SLA Processing</div>
                  <div className="text-base font-extrabold text-civic-900 tabular-nums">{activeService.processing_days} days</div>
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-500 mb-1.5">Required Documents</div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {activeService.documents.map((d) => (
                    <li key={d} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeCenter && (
            <div className="card p-5 space-y-2 text-xs text-slate-600">
              <div className="font-extrabold text-civic-900 text-sm">{activeCenter.name_en}</div>
              <div className="flex items-start gap-1.5"><MapPin className="w-3.5 h-3.5 text-saffron-600 shrink-0 mt-0.5" /> {activeCenter.address}</div>
              <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-civic-700" /> {activeCenter.hours}</div>
              <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-civic-700" /> {activeCenter.phone} · {activeCenter.counters_count} counters</div>
            </div>
          )}
        </div>
      </div>

      {/* Lookup My Bookings */}
      <div className="card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-civic-900">Check My Setu Appointments</h2>
          <div className="flex gap-2">
            <input
              type="tel"
              maxLength={10}
              value={lookupPhone}
              onChange={(e) => setLookupPhone(e.target.value.replace(/\D/g, ''))}
              placeholder="10-digit mobile"
              className="input-field !py-1.5 !w-44 text-xs tabular-nums"
            />
            <button type="button" onClick={() => loadBookings()} className="btn-primary !py-1.5 !text-xs">
              <Search className="w-3.5 h-3.5" />
              Lookup
            </button>
          </div>
        </div>
        {myBookings.length ? (
          <div className="divide-y divide-slate-100">
            {myBookings.map((b) => (
              <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-mono font-bold text-civic-900">{b.token_no} · Counter #{b.counter_no}</div>
                  <div className="text-sm font-semibold text-slate-800">{b.service_name_en}</div>
                  <div className="text-slate-500">{b.center_name_en} · {b.appointment_date} ({b.time_slot})</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${b.status === 'BOOKED' ? 'bg-blue-100 text-blue-800' : b.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : b.status === 'CANCELLED' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-800'}`}>
                    {b.status}
                  </span>
                  {b.status === 'BOOKED' && (
                    <button onClick={() => handleCancel(b.id)} className="text-rose-600 font-semibold hover:underline">
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Enter your mobile number (e.g. 9820111222) to view booked Setu tokens.</p>
        )}
      </div>
    </div>
  );
}
