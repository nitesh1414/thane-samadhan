import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, QrCode, X } from 'lucide-react';

const SAMPLE_CODES = [
  { label: 'Nagpur asset point', code: 'NAG360:ASSET:NAG-NAG-BIN-101' },
  { label: 'Wardha road point', code: 'NAG360:ASSET:WRD-RD-204' },
  { label: 'Bhandara streetlight', code: 'NAG360:ASSET:BHD-SL-309' },
  { label: 'Gondia water point', code: 'NAG360:ASSET:GON-WP-401' },
];

export function QrScannerModal({
  open,
  onClose,
  onScan,
  title = 'Scan Civic QR Code',
  samples = SAMPLE_CODES,
  description = 'Point your camera at a civic asset QR sticker or complaint receipt.',
  manualPlaceholder = 'Or paste a civic QR code',
}: {
  open: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
  title?: string;
  samples?: Array<{ label: string; code: string }>;
  description?: string;
  manualPlaceholder?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manual, setManual] = useState('');

  useEffect(() => {
    if (!open || !cameraActive) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!videoRef.current || stopped) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        const tick = () => {
          if (stopped || !videoRef.current || !canvasRef.current) return;
          const v = videoRef.current;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            const c = canvasRef.current;
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const img = ctx.getImageData(0, 0, c.width, c.height);
              const decoded = jsQR(img.data, img.width, img.height);
              if (decoded?.data) {
                setCameraActive(false);
                onScan(decoded.data);
                onClose();
                return;
              }
            }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        setCameraError('Camera unavailable or permission denied. Use manual QR code entry below.');
        setCameraActive(false);
      }
    };
    start();

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, cameraActive, onScan, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-civic-950/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated max-w-md w-full overflow-hidden">
        <div className="px-5 py-4 bg-civic-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-saffron-500" />
            <h3 className="font-bold text-sm">{title}</h3>
          </div>
          <button
            onClick={() => {
              setCameraActive(false);
              onClose();
            }}
            className="text-white/70 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {cameraActive ? (
            <div className="relative rounded-xl overflow-hidden bg-black aspect-square">
              <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
              <canvas ref={canvasRef} className="hidden" />
              <div className="absolute inset-8 border-2 border-saffron-500 rounded-xl pointer-events-none" />
              <button
                type="button"
                onClick={() => setCameraActive(false)}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 text-white px-3 py-1 text-xs font-semibold"
              >
                Stop Camera
              </button>
            </div>
          ) : (
            <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <Camera className="w-8 h-8 text-civic-700 mx-auto mb-2" />
              <p className="text-xs text-slate-600 mb-3">{description}</p>
              <button
                type="button"
                onClick={() => {
                  setCameraError(null);
                  setCameraActive(true);
                }}
                className="btn-primary !py-2 !text-xs"
              >
                <Camera className="w-3.5 h-3.5" />
                Enable Camera Scanner
              </button>
              {cameraError && <p className="text-[11px] text-rose-600 mt-2">{cameraError}</p>}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manual.trim()) return;
              onScan(manual.trim());
              setManual('');
              onClose();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder={manualPlaceholder}
              className="input-field !py-2 text-xs font-mono"
            />
            <button type="submit" className="btn-accent !py-2 !text-xs shrink-0">
              Use Code
            </button>
          </form>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1.5">
              Quick Sample QR Stickers
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {samples.map((s) => (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => {
                    onScan(s.code);
                    onClose();
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-left hover:bg-civic-50 hover:border-civic-300 transition"
                >
                  <div className="text-[11px] font-semibold text-slate-800 truncate">{s.label}</div>
                  <div className="text-[9px] font-mono text-slate-400 truncate">{s.code}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
