import { useState } from 'react';
import { KeyRound, ShieldCheck, Smartphone, X } from 'lucide-react';
import { DEMO_ACCOUNTS, type User } from '@ts360/shared';
import { useAuth } from '../contexts/AuthContext';
import { useTranslator } from '../contexts/TranslatorContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../lib/api';

export function AuthModal() {
  const { activeLang } = useTranslator();
  const { authModalOpen, closeAuthModal, loginWithSession } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [roleHint, setRoleHint] = useState<string>('CITIZEN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const resetAndClose = () => {
    setStep('PHONE');
    setOtp('');
    setDevOtp(null);
    setError(null);
    closeAuthModal();
  };

  const handleRequestOtp = async (targetPhone?: string) => {
    const p = (targetPhone ?? phone).replace(/\D/g, '');
    if (p.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ devOtp?: string; roleHint?: string; isNewUser?: boolean }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone: p, full_name: fullName }),
      });
      setPhone(p);
      setDevOtp(res.devOtp || null);
      if (res.devOtp) setOtp(res.devOtp);
      setRoleHint(res.roleHint || 'CITIZEN');
      setStep('OTP');
      toast('6-digit OTP generated.', 'info');
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ accessToken: string; refreshToken: string; user: User }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, otp: otp.trim(), full_name: fullName || undefined, preferred_lang: activeLang }),
      });
      loginWithSession(res.accessToken, res.refreshToken, res.user);
      toast(`Welcome, ${res.user.full_name} (${res.user.role.replace('_', ' ')})`);
      setStep('PHONE');
      setOtp('');
      setDevOtp(null);
    } catch (err: any) {
      setError(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-civic-950/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated max-w-md w-full overflow-hidden">
        <div className="bg-civic-900 px-6 py-5 text-white flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Role-Based Access · JWT + OTP
            </div>
            <h2 className="text-lg font-bold">OTP Authentication</h2>
            <p className="text-xs text-white/75 mt-0.5">Sign in with your mobile number to access your personalized workspace.</p>
          </div>
          <button onClick={resetAndClose} className="text-white/70 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {step === 'PHONE' ? (
            <div className="space-y-4">
              <div>
                <label className="label-field">10-Digit Mobile Number</label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9820111222"
                    className="input-field pl-9 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="label-field">Full Name (for new citizens)</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Optional for existing users"
                  className="input-field"
                />
              </div>
              <button
                type="button"
                disabled={loading || phone.length !== 10}
                onClick={() => handleRequestOtp()}
                className="btn-primary w-full"
              >
                <KeyRound className="w-4 h-4" />
                {loading ? 'Sending...' : 'Send 6-Digit OTP'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between">
                <span>
                  Mobile: <strong className="tabular-nums">+91 {phone}</strong> ({roleHint.replace('_', ' ')})
                </span>
                <button type="button" onClick={() => setStep('PHONE')} className="text-civic-700 font-semibold hover:underline">
                  Change
                </button>
              </div>
              {devOtp && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                  <div className="font-bold">Sandbox OTP (DEMO_OTP_MODE)</div>
                  <div className="mt-0.5">
                    Use code <span className="font-mono font-extrabold text-sm tracking-widest bg-white px-2 py-0.5 rounded border border-amber-300">{devOtp}</span> (pre-filled below).
                  </div>
                </div>
              )}
              <div>
                <label className="label-field">Enter 6-Digit OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="input-field text-center text-lg font-mono tracking-[0.4em] tabular-nums"
                  autoFocus
                />
              </div>
              <button type="submit" disabled={loading || otp.length !== 6} className="btn-accent w-full">
                {loading ? 'Verifying...' : 'Verify & Sign In'}
              </button>
            </form>
          )}

          {/* Demo Personas for instant role testing */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Quick Demo Personas (Sandbox)
            </div>
            <p className="text-[11px] text-slate-400 mb-2.5">Click a persona to pre-fill; OTP is displayed in-app when DEMO_OTP_MODE is active.</p>
            <div className="grid grid-cols-1 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.phone}
                  type="button"
                  disabled={loading}
                  onClick={() => handleRequestOtp(acc.phone)}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-civic-500 hover:bg-civic-50/50 transition"
                >
                  <div>
                    <div className="font-semibold text-slate-800">{acc.label}</div>
                    <div className="text-[11px] text-slate-500">{acc.ward}</div>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-civic-700 bg-civic-50 px-2 py-0.5 rounded">
                    {acc.phone}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
