import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer } from 'lucide-react';

export function QrCodeCard({
  payload,
  title,
  subtitle,
  size = 176,
  compact = false,
}: {
  payload: string;
  title?: string;
  subtitle?: string;
  size?: number;
  compact?: boolean;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(payload, {
      width: size * 2,
      margin: 1,
      color: { dark: '#0F2D52', light: '#FFFFFF' },
    })
      .then((url) => mounted && setDataUrl(url))
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [payload, size]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${payload.replace(/[^a-zA-Z0-9-_]/g, '_')}.png`;
    a.click();
  };

  return (
    <div className={`inline-flex flex-col items-center rounded-xl border border-slate-200 bg-white ${compact ? 'p-3' : 'p-4'} text-center`}>
      {dataUrl ? (
        <img src={dataUrl} alt={`QR code for ${payload}`} style={{ width: size, height: size }} className="rounded-md" />
      ) : (
        <div style={{ width: size, height: size }} className="bg-slate-100 animate-pulse rounded-md" />
      )}
      {title && <div className="mt-2 text-xs font-bold text-civic-900 line-clamp-1">{title}</div>}
      {subtitle && <div className="text-[11px] text-slate-500 line-clamp-1">{subtitle}</div>}
      <div className="mt-1 font-mono text-[10px] text-slate-500 break-all max-w-[200px]">{payload}</div>
      {!compact && (
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
            <Printer className="w-3 h-3" />
            Print
          </button>
        </div>
      )}
    </div>
  );
}
