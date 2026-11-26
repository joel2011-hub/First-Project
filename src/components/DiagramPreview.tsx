import { useState } from 'react';
import { Microscope } from 'lucide-react';

interface DiagramPreviewProps {
  diagramKey?: 'eukaryotic-cell' | 'earth-layers' | 'water-cycle' | 'none';
  caption?: string;
}

const IMAGE_MAP: Record<string, { src: string; alt: string; title: string }> = {
  'eukaryotic-cell': {
    src: '/src/assets/images/biology_cell_diagram_1795721496956.jpg',
    alt: 'Scientific cross-section illustration of a eukaryotic cell showing the nucleus, mitochondria, rough endoplasmic reticulum, Golgi apparatus, and cell membrane.',
    title: 'Eukaryotic Cell Cross-Section',
  },
  'earth-layers': {
    src: '/src/assets/images/earth_space_diagram_1795721496781.jpg',
    alt: 'Scientific cross-section illustration of Earth showing the crust, mantle convection currents, outer core, inner core, and atmosphere.',
    title: 'Earth Interior Layers',
  },
};

export function DiagramPreview({ diagramKey, caption }: DiagramPreviewProps) {
  const [imgError, setImgError] = useState(false);

  if (!diagramKey || diagramKey === 'none') {
    return null;
  }

  if (diagramKey === 'water-cycle') {
    return (
      <figure className="my-4 rounded-2xl border border-slate-200/80 bg-white/90 p-4">
        <svg
          viewBox="0 0 640 240"
          role="img"
          aria-label="Water cycle diagram showing evaporation from ocean, condensation into clouds, precipitation as rain, and runoff back to water."
          className="w-full h-auto max-h-[240px]"
        >
          <rect width="640" height="240" rx="14" fill="#F0F7FF" />
          <circle cx="95" cy="60" r="28" fill="#F9AB00" />
          <path d="M0 190 Q180 175 340 190 T640 185 L640 240 L0 240 Z" fill="#1A73E8" opacity="0.22" />
          <path d="M360 186 L460 120 L585 155 L640 186 Z" fill="#1E8E3E" opacity="0.28" />
          <ellipse cx="260" cy="68" rx="56" ry="24" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
          <ellipse cx="470" cy="64" rx="64" ry="26" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
          {/* Evaporation arrows */}
          <path d="M165 170 C165 135 200 125 210 98" fill="none" stroke="#1A73E8" strokeWidth="3" strokeDasharray="5 5" />
          <text x="120" y="138" fontSize="13" fontWeight="600" fill="#1E3A8A">A. Evaporation</text>
          {/* Condensation */}
          <text x="315" y="42" fontSize="13" fontWeight="600" fill="#334155">B. Condensation</text>
          <path d="M320 68 L395 66" fill="none" stroke="#64748B" strokeWidth="2.5" />
          {/* Precipitation */}
          <path d="M450 96 L450 132 M475 96 L475 134 M500 96 L500 130" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
          <text x="515" y="114" fontSize="13" fontWeight="600" fill="#0369A1">C. Precipitation</text>
          {/* Runoff */}
          <path d="M425 156 L320 185" fill="none" stroke="#1E8E3E" strokeWidth="3" />
          <text x="275" y="216" fontSize="13" fontWeight="600" fill="#166534">D. Collection &amp; Runoff</text>
        </svg>
        {caption && (
          <figcaption className="mt-2.5 text-xs text-slate-600">{caption}</figcaption>
        )}
      </figure>
    );
  }

  const asset = IMAGE_MAP[diagramKey];
  if (!asset) return null;

  return (
    <figure className="my-4 rounded-2xl border border-slate-200/80 bg-white/90 p-4">
      {!imgError ? (
        <img
          src={asset.src}
          alt={asset.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="mx-auto max-h-[320px] w-auto rounded-xl object-contain"
        />
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 py-12 px-6 text-center border border-slate-200">
          <Microscope className="h-8 w-8 text-blue-600 mb-2" />
          <p className="font-display font-semibold text-slate-900">{asset.title}</p>
          <p className="text-xs text-slate-600 mt-1 max-w-md">{asset.alt}</p>
        </div>
      )}
      {caption && (
        <figcaption className="mt-3 text-xs leading-relaxed text-slate-600 border-t border-slate-100 pt-2.5">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
