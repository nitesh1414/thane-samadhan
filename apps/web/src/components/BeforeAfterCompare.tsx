import { useState } from 'react';
import type { ComplaintPhoto } from '@ts360/shared';
import { formatDateTime } from '../lib/format';
import { assetUrl } from '../lib/api';

export function BeforeAfterCompare({ photos }: { photos: ComplaintPhoto[] }) {
  const [pos, setPos] = useState(50);
  const before = photos.find((p) => p.stage === 'BEFORE') || photos.find((p) => p.stage === 'CITIZEN');
  const after = photos.find((p) => p.stage === 'AFTER');

  if (!photos.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
        No photo evidence uploaded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {before && after && (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/10] select-none">
          <img src={assetUrl(after.file_url)} alt="After repair" className="absolute inset-0 w-full h-full object-cover" />
          <img
            src={assetUrl(before.file_url)}
            alt="Before repair"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          />
          <div className="absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-white text-civic-900 font-bold text-xs flex items-center justify-center shadow-md">
              ↔
            </div>
          </div>
          <span className="absolute top-2.5 left-2.5 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            Before
          </span>
          <span className="absolute top-2.5 right-2.5 rounded bg-emerald-700/90 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            After
          </span>
          <input
            type="range"
            min={5}
            max={95}
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
            aria-label="Compare before and after"
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
          />
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {photos.map((p) => (
          <a
            key={p.id}
            href={assetUrl(p.file_url)}
            target="_blank"
            rel="noreferrer"
            className="group rounded-lg overflow-hidden border border-slate-200 bg-white block"
          >
            <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
              <img src={assetUrl(p.file_url)} alt={p.caption || p.stage} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
              <span
                className={`absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase text-white ${
                  p.stage === 'AFTER' ? 'bg-emerald-600' : p.stage === 'BEFORE' ? 'bg-amber-600' : 'bg-civic-800'
                }`}
              >
                {p.stage}
              </span>
            </div>
            <div className="p-2 text-[10px] text-slate-600 truncate">
              <div className="font-semibold text-slate-800 truncate">{p.caption || `${p.stage} photo`}</div>
              <div className="text-slate-400">{formatDateTime(p.captured_at)}</div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
