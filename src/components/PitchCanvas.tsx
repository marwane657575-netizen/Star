import { useMemo } from 'react';

interface PitchCanvasProps {
  ballPos: { x: number; y: number };
  homeColor: string;
  awayColor: string;
  homeName?: string;
  homeShort?: string;
  highlightMoment?: boolean;
  banner?: { text: string; tone: 'emerald' | 'amber' | 'rose' | 'slate' } | null;
}

export function PitchCanvas({
  ballPos,
  homeColor,
  awayColor,
  homeName = 'النادي',
  homeShort = 'FC',
  highlightMoment = false,
  banner,
}: PitchCanvasProps) {
  const isGoal = banner?.tone === 'emerald' && (banner.text.includes('هدف') || banner.text.includes('جوو'));
  const bannerClasses =
    banner?.tone === 'emerald'
      ? 'bg-emerald-500 text-slate-950'
      : banner?.tone === 'rose'
      ? 'bg-rose-500 text-white'
      : banner?.tone === 'amber'
      ? 'bg-amber-400 text-slate-950'
      : 'bg-slate-800 text-white';

  const crowdPrimary = homeColor === '#FFFFFF' ? '#10B981' : homeColor;
  const crowdDots = useMemo(() => {
    const arr: { x: number; y: number; color: string }[] = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 42; c++) {
        const seed = (r * 23 + c * 13) % 10;
        arr.push({
          x: c * 2.4 + 0.6,
          y: 22 + r * 42,
          color: seed < 5 ? crowdPrimary : seed < 8 ? '#E2E8F0' : '#FACC15',
        });
      }
    }
    return arr;
  }, [crowdPrimary]);

  // Fixed tactical dots giving authentic broadcast feel
  const homeDots = [
    { x: 8, y: 50 },
    { x: 24, y: 24 },
    { x: 24, y: 50 },
    { x: 24, y: 76 },
    { x: 46, y: 28 },
    { x: 48, y: 66 },
    { x: 64, y: 42 },
  ];
  const awayDots = [
    { x: 92, y: 50 },
    { x: 76, y: 22 },
    { x: 76, y: 48 },
    { x: 76, y: 76 },
    { x: 56, y: 24 },
    { x: 54, y: 74 },
    { x: 38, y: 50 },
  ];

  const flarePositions = [10, 22, 78, 90];

  return (
    <div className={`rounded-xl overflow-hidden border border-white/[0.12] bg-[#0B0F14] select-none ${isGoal ? 'animate-stadium-shake' : ''}`}>
      {/* Stadium North Stand with Crowd + Tifo + Flares */}
      <div className="relative h-12 bg-gradient-to-b from-[#090D12] to-[#121B26] overflow-hidden border-b-2 border-slate-800">
        <div className={`absolute inset-0 ${isGoal ? 'animate-crowd-jump' : 'animate-crowd-sway'}`}>
          {crowdDots.map((d, i) => (
            <span
              key={i}
              className="absolute w-1.5 h-1.5 rounded-full"
              style={{
                left: `${d.x}%`,
                top: `${d.y}%`,
                backgroundColor: d.color,
                opacity: isGoal ? 0.95 : 0.6,
              }}
            />
          ))}
        </div>

        {/* Waving Tifo Banner in the center stand */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 px-4 py-1 rounded border border-white/50 text-[11px] font-bold text-white shadow-lg flex items-center gap-2 ${
            isGoal ? 'animate-tifo-wave' : ''
          }`}
          style={{ background: `linear-gradient(90deg, ${crowdPrimary} 0%, #0F172A 50%, ${crowdPrimary} 100%)` }}
        >
          <span className="font-mono text-amber-300">{homeShort}</span>
          <span className="truncate max-w-[140px]">{homeName}</span>
        </div>

        {/* Goal Flares (شماريخ) */}
        {isGoal &&
          flarePositions.map((lx, idx) => (
            <div key={idx} className="absolute bottom-1 pointer-events-none" style={{ left: `${lx}%` }}>
              <div
                className="absolute -top-10 -left-5 w-12 h-12 rounded-full blur-lg animate-flare-smoke"
                style={{ backgroundColor: idx % 2 === 0 ? '#EF4444' : '#F97316' }}
              />
              <div
                className="w-2.5 h-2.5 rounded-full animate-flare-core"
                style={{
                  backgroundColor: '#FFFFFF',
                  boxShadow: `0 0 10px 4px ${idx % 2 === 0 ? '#EF4444' : '#FACC15'}`,
                }}
              />
            </div>
          ))}
      </div>

      {/* Pitch Canvas */}
      <div className="relative w-full aspect-[16/9] pitch-stripes">
        <svg viewBox="0 0 100 62" className="w-full h-full">
          {/* Outer Boundary */}
          <rect x="3" y="3" width="94" height="56" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="0.45" />
          {/* Halfway Line */}
          <line x1="50" y1="3" x2="50" y2="59" stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" />
          {/* Center Circle */}
          <circle cx="50" cy="31" r="8.5" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" />
          <circle cx="50" cy="31" r="0.8" fill="rgba(255,255,255,0.8)" />
          {/* Left Penalty Box */}
          <rect x="3" y="15" width="14" height="32" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" />
          <rect x="3" y="23" width="5" height="16" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" />
          <circle cx="12.5" cy="31" r="0.6" fill="rgba(255,255,255,0.8)" />
          {/* Right Penalty Box */}
          <rect x="83" y="15" width="14" height="32" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" />
          <rect x="92" y="23" width="5" height="16" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" />
          <circle cx="87.5" cy="31" r="0.6" fill="rgba(255,255,255,0.8)" />
          {/* Goals */}
          <rect x="1.5" y="26.5" width="1.5" height="9" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="0.4" />
          <rect x="97" y="26.5" width="1.5" height="9" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="0.4" />

          {/* Home Team Dots */}
          {homeDots.map((d, i) => (
            <circle
              key={`h_${i}`}
              cx={d.x}
              cy={d.y * 0.62}
              r="1.9"
              fill={homeColor}
              stroke="#FFFFFF"
              strokeWidth="0.45"
              className="transition-all duration-700"
            />
          ))}

          {/* Away Team Dots */}
          {awayDots.map((d, i) => (
            <circle
              key={`a_${i}`}
              cx={d.x}
              cy={d.y * 0.62}
              r="1.9"
              fill={awayColor}
              stroke="#0F172A"
              strokeWidth="0.45"
              className="transition-all duration-700"
            />
          ))}

          {/* Highlight ring on active key moment */}
          {highlightMoment && (
            <circle
              cx={ballPos.x}
              cy={ballPos.y * 0.62}
              r="5.5"
              fill="rgba(250,204,21,0.18)"
              stroke="#FACC15"
              strokeWidth="0.6"
            />
          )}

          {/* Ball */}
          <g
            style={{
              transform: `translate(${ballPos.x}px, ${ballPos.y * 0.62}px)`,
              transition: 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <circle r="1.45" fill="#FFFFFF" stroke="#0B0F14" strokeWidth="0.45" />
            <circle r="0.55" fill="#0B0F14" />
          </g>
        </svg>

        {/* Event Banner */}
        {banner && (
          <div className={`absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-lg text-sm font-bold shadow-lg animate-scale-pop ${bannerClasses}`}>
            {banner.text}
          </div>
        )}
      </div>
    </div>
  );
}
