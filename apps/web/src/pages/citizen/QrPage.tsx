import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, QrCode, ScanLine } from 'lucide-react';
import { parseQrPayload, type QrAsset } from '@ts360/shared';
import { api } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';
import { QrCodeCard } from '../../components/QrCodeCard';
import { QrScannerModal } from '../../components/QrScannerModal';

export function QrPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [assets, setAssets] = useState<QrAsset[]>([]);
  const [scanOpen, setScanOpen] = useState(false);

  useEffect(() => {
    api<{ assets: QrAsset[] }>('/qr/assets').then((r) => setAssets(r.assets)).catch(() => {});
  }, []);

  const handleScanned = (raw: string) => {
    const parsed = parseQrPayload(raw);
    if (parsed.kind === 'COMPLAINT') {
      navigate(`/track/${parsed.code}`);
    } else if (parsed.kind === 'ASSET') {
      navigate(`/report?qr=${encodeURIComponent(parsed.code)}`);
    } else if (parsed.kind === 'TANKER') {
      navigate('/tankers');
      toast(`Tanker QR resolved: ${parsed.code}`, 'info');
    } else if (parsed.kind === 'SETU') {
      navigate('/setu');
      toast(`Setu pass QR resolved: ${parsed.code}`, 'info');
    } else {
      navigate(`/report?qr=${encodeURIComponent(raw)}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">QR-Based Reporting & Asset Directory</h1>
          <p className="text-sm text-slate-600 mt-1">
            Scan any Thane Municipal Corporation QR sticker on bins, streetlights, road junctions, or water tanker points to report in seconds.
          </p>
        </div>
        <button type="button" onClick={() => setScanOpen(true)} className="btn-accent self-start">
          <ScanLine className="w-4 h-4" />
          Open QR Scanner
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {assets.map((a) => (
          <div key={a.id} className="card p-4 flex flex-col items-center text-center justify-between gap-3">
            <div className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-wide">
              <span className="rounded bg-civic-50 text-civic-800 px-2 py-0.5">{a.asset_type.replace('_', ' ')}</span>
              <span className="text-slate-400 tabular-nums">{a.scan_count} scans</span>
            </div>
            <QrCodeCard payload={a.qr_code} size={136} compact />
            <div className="space-y-1">
              <h3 className="text-xs font-extrabold text-civic-900 leading-snug">{a.label}</h3>
              <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                <MapPin className="w-3 h-3 text-saffron-600 shrink-0" />
                <span className="truncate max-w-[190px]">{a.ward_name_en}</span>
              </p>
            </div>
            <Link
              to={`/report?qr=${encodeURIComponent(a.qr_code)}`}
              className="btn-primary w-full !py-2 !text-xs"
            >
              <QrCode className="w-3.5 h-3.5" />
              Report Issue Here
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        ))}
      </div>

      <QrScannerModal open={scanOpen} onClose={() => setScanOpen(false)} onScan={handleScanned} />
    </div>
  );
}
