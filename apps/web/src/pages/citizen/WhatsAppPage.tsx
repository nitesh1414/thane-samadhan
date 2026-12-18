import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, ExternalLink, MessageCircle, Send } from 'lucide-react';
import { WHATSAPP_DISPLAY_NUMBER, WHATSAPP_LINK_NUMBER } from '@ts360/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

interface Msg {
  id: number;
  from: 'user' | 'bot';
  text: string;
  time: string;
  ticketNo?: string;
}

const QUICK_PROMPTS = [
  'HI',
  'REPORT Deep pothole near Manpada, Ghodbunder Rd',
  'STATUS TMC-2026-00101',
  'TANKER',
  'मराठी',
  'REPORT वागळे इस्टेट मध्ये कचरा साचला आहे',
];

export function WhatsAppPage() {
  const { user } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '9820111222');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 1,
      from: 'bot',
      text: 'Namaste! Welcome to *Thane Samadhan 360* (TMC WhatsApp Cloud API).\n\nTry sending *HI*, *STATUS TMC-2026-00101*, *TANKER*, or *REPORT Pothole near Manpada*. Messages here call the live backend webhook and create real tickets!',
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const send = async (textOverride?: string) => {
    const body = (textOverride ?? input).trim();
    if (!body) return;
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    setMessages((m) => [...m, { id: Date.now(), from: 'user', text: body, time: now }]);
    setInput('');
    setSending(true);
    try {
      const res = await api<{ reply: string; complaint?: { ticket_no: string }; ticket_no?: string }>('/whatsapp/simulate', {
        method: 'POST',
        body: JSON.stringify({ phone, name: user?.full_name || 'WhatsApp Citizen', text: body }),
      });
      setMessages((m) => [
        ...m,
        {
          id: Date.now() + 1,
          from: 'bot',
          text: res.reply,
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          ticketNo: res.complaint?.ticket_no || res.ticket_no,
        },
      ]);
    } catch (err: any) {
      setMessages((m) => [...m, { id: Date.now() + 1, from: 'bot', text: `Error: ${err.message}`, time: now }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 space-y-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700 mb-2">
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp Cloud API (Graph v21.0)
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">
            Thane Samadhan WhatsApp Bot
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            File grievances, check live ticket status, and monitor water tankers directly from WhatsApp in English,
            Marathi, or Hindi. Test the live backend bot on the right — complaints filed here are triaged by FastAPI,
            auto-routed to the matching Thane ward, and saved to the database.
          </p>
        </div>

        <div className="card p-4 space-y-3">
          <div className="label-field !mb-0">Try a Quick Command</div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={sending}
                onClick={() => send(p)}
                className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-left text-xs font-medium text-emerald-900 hover:bg-emerald-100 transition"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="card p-4 space-y-2 text-xs text-slate-600">
          <div className="font-bold text-civic-900">Simulated Sender Phone</div>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="input-field !py-1.5 text-xs tabular-nums"
          />
          <div className="pt-2 space-y-1 text-[11px] text-slate-500">
            <div>Official Helpline Number: <strong className="text-slate-800">{WHATSAPP_DISPLAY_NUMBER}</strong></div>
            <div>Webhook URL: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono">/api/v1/whatsapp/webhook</code></div>
            <div>Outbound templates: Complaint Created, Assigned, Resolved, SLA Escalation, Tanker Dispatched/Verified, Setu Confirmed.</div>
          </div>
          <a
            href={`https://wa.me/${WHATSAPP_LINK_NUMBER}?text=HI`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-3.5 py-2 text-xs font-bold hover:bg-emerald-700 mt-2"
          >
            Open in WhatsApp <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Phone Chat Simulator */}
      <div className="lg:col-span-7">
        <div className="rounded-2xl overflow-hidden border border-slate-300 shadow-elevated bg-[#ECE5DD] flex flex-col h-[580px]">
          <div className="bg-[#075E54] text-white px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center font-extrabold text-sm">
              TS
            </div>
            <div>
              <div className="text-sm font-bold flex items-center gap-1.5">
                Thane Samadhan 360 (Official)
                <span className="w-2 h-2 rounded-full bg-emerald-300" />
              </div>
              <div className="text-[11px] text-emerald-100">{WHATSAPP_DISPLAY_NUMBER} · Live Bot</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm shadow-sm whitespace-pre-line ${
                    m.from === 'user' ? 'bg-[#DCF8C6] text-slate-900 rounded-tr-none' : 'bg-white text-slate-800 rounded-tl-none'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.ticketNo && (
                    <Link to={`/track/${m.ticketNo}`} className="mt-2 inline-block rounded bg-civic-800 text-white px-2.5 py-1 text-[11px] font-bold hover:bg-civic-700">
                      Open Ticket {m.ticketNo} →
                    </Link>
                  )}
                  <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-400">
                    {m.time}
                    {m.from === 'user' && <CheckCheck className="w-3 h-3 text-sky-500" />}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="bg-[#F0F0F0] p-3 flex items-center gap-2 border-t border-slate-200"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message (e.g. REPORT Streetlight off near Kalwa)..."
              className="flex-1 rounded-full bg-white border border-slate-300 px-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="w-10 h-10 rounded-full bg-[#075E54] text-white flex items-center justify-center hover:bg-emerald-800 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
