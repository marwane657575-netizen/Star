import { useEffect, useMemo, useState } from 'react';
import { Flame, Crosshair } from 'lucide-react';
import { playBallKick, playGoalCheer, playMiss, playNetSwish, startCrowdAmbience } from '../utils/audio';

interface PenaltyShootoutViewProps {
  title: string;
  playerName: string;
  jerseyNumber: number;
  teamName: string;
  teamShort: string;
  teamColors: [string, string];
  oppColors: [string, string];
  baseSuccessChance: number;
  isPenalty?: boolean;
  onResult: (scored: boolean, zoneBonus: number) => void;
}

type ShotPower = 'calm' | 'normal' | 'rocket';
type ShotPhase = 'aim' | 'runup' | 'flight' | 'celebrate' | 'saved';

interface Point {
  x: number; // % inside goal (0..100)
  y: number; // % inside goal (0..100)
}

export function PenaltyShootoutView({
  title,
  playerName,
  jerseyNumber,
  teamName,
  teamShort,
  teamColors,
  oppColors,
  baseSuccessChance,
  isPenalty = false,
  onResult,
}: PenaltyShootoutViewProps) {
  const [phase, setPhase] = useState<ShotPhase>('aim');
  const [aim, setAim] = useState<Point>({ x: 78, y: 28 });
  const [power, setPower] = useState<ShotPower>('normal');
  const [keeperTarget, setKeeperTarget] = useState<Point>({ x: 50, y: 65 });
  const [finalBall, setFinalBall] = useState<Point>({ x: 50, y: 120 });
  const [scored, setScored] = useState<boolean>(false);
  const [netRipple, setNetRipple] = useState(false);

  const primary = teamColors[0] === '#FFFFFF' ? '#10B981' : teamColors[0];
  const secondary = teamColors[1] === primary ? '#FACC15' : teamColors[1];

  useEffect(() => {
    startCrowdAmbience('tense');
  }, []);

  // Generate deterministic crowd fan dots in stands behind goal
  const crowdDots = useMemo(() => {
    const arr: { x: number; y: number; color: string; delay: number; size: number }[] = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 38; col++) {
        const seed = (row * 41 + col * 17) % 100;
        const c =
          seed < 46 ? primary : seed < 74 ? secondary : seed < 90 ? '#1E293B' : '#FFFFFF';
        arr.push({
          x: col * 2.68 + (row % 2 === 0 ? 0.5 : 1.5),
          y: 12 + row * 16 + (seed % 5),
          color: c,
          delay: (seed % 10) * 0.08,
          size: 3.5 + (seed % 3),
        });
      }
    }
    return arr;
  }, [primary, secondary]);

  const flares = useMemo(
    () => [
      { x: 9, y: 58, color: '#EF4444' },
      { x: 16, y: 42, color: '#F97316' },
      { x: 24, y: 66, color: '#10B981' },
      { x: 76, y: 64, color: '#F97316' },
      { x: 84, y: 44, color: '#EF4444' },
      { x: 91, y: 56, color: '#FACC15' },
      { x: 50, y: 24, color: '#EF4444' },
    ],
    []
  );

  const computeZoneBonus = (pt: Point, pw: ShotPower): number => {
    const distFromCenterX = Math.abs(pt.x - 50); // 0..50
    const highBonus = pt.y < 38 ? 8 : pt.y < 65 ? 2 : 0;
    const cornerBonus = distFromCenterX > 30 ? 9 : distFromCenterX > 18 ? 4 : -6;
    const powerMod = pw === 'rocket' ? 4 : pw === 'calm' ? 2 : 0;
    return highBonus + cornerBonus + powerMod;
  };

  const handleGoalMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== 'aim') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    setAim({ x, y });
  };

  const fireShot = (targetPt?: Point) => {
    if (phase !== 'aim') return;
    const shotPt = targetPt ?? aim;
    setAim(shotPt);
    setPhase('runup');

    const zoneBonus = computeZoneBonus(shotPt, power);
    const chance = Math.max(22, Math.min(96, baseSuccessChance + zoneBonus + (isPenalty ? 10 : 0)));
    const willScore = Math.random() * 100 <= chance;

    // Slight natural dispersion based on power
    const scatter = power === 'rocket' ? 6 : power === 'calm' ? 2 : 3.5;
    const landPt = {
      x: Math.max(5, Math.min(95, shotPt.x + (Math.random() * scatter * 2 - scatter))),
      y: Math.max(8, Math.min(92, shotPt.y + (Math.random() * scatter * 2 - scatter))),
    };

    // Keeper dive logic: dives wrong side on goal, dives onto ball on save!
    const kPt = willScore
      ? {
          x: landPt.x > 50 ? 22 + Math.random() * 18 : 60 + Math.random() * 18,
          y: 52 + Math.random() * 24,
        }
      : { x: landPt.x, y: Math.min(82, Math.max(24, landPt.y)) };

    window.setTimeout(() => {
      playBallKick();
      setKeeperTarget(kPt);
      setFinalBall(landPt);
      setPhase('flight');

      window.setTimeout(() => {
        setScored(willScore);
        if (willScore) {
          playNetSwish();
          playGoalCheer();
          setNetRipple(true);
          setPhase('celebrate');
        } else {
          playMiss();
          setPhase('saved');
        }

        window.setTimeout(() => {
          onResult(willScore, zoneBonus);
        }, willScore ? 2350 : 1650);
      }, 480);
    }, 340);
  };

  const handleGoalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== 'aim') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    fireShot({ x, y });
  };

  const isCelebrating = phase === 'celebrate';

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border border-white/[0.15] bg-[#06090D] select-none ${
        isCelebrating ? 'animate-stadium-shake' : ''
      }`}
    >
      {/* Top Broadcast Title Strip */}
      <div className="relative z-30 px-4 py-2.5 bg-gradient-to-b from-black/90 to-transparent flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-amber-400">{title}</span>
          <span className="text-slate-400">· انقر داخل المرمى للتسديد!</span>
        </div>
        <span className="font-mono text-emerald-400 font-bold tabular-nums">
          {Math.max(22, Math.min(96, baseSuccessChance + computeZoneBonus(aim, power) + (isPenalty ? 10 : 0)))}%
        </span>
      </div>

      {/* Main Behind-The-Ball Stadium Viewport */}
      <div className="relative h-[370px] sm:h-[420px] w-full overflow-hidden">
        {/* Sky + Floodlights */}
        <div className="absolute inset-x-0 top-0 h-[56%] bg-gradient-to-b from-[#070B12] via-[#111A27] to-[#1A2535]" />
        <div className="absolute top-0 left-10 w-36 h-44 bg-white/[0.06] blur-2xl rotate-12 pointer-events-none" />
        <div className="absolute top-0 right-10 w-36 h-44 bg-white/[0.06] blur-2xl -rotate-12 pointer-events-none" />

        {/* Massive Stadium Stands + Crowd + TIFOS behind goal */}
        <div className="absolute inset-x-0 top-[5%] h-[50%] overflow-hidden border-b-4 border-slate-900">
          {/* Upper Tier Backdrop */}
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background: `linear-gradient(180deg, #0b111a 0%, ${primary} 100%)`,
            }}
          />

          {/* Crowd Dots jumping when celebrating */}
          <div className={`absolute inset-0 ${isCelebrating ? 'animate-crowd-jump' : 'animate-crowd-sway'}`}>
            {crowdDots.map((dot, idx) => (
              <div
                key={idx}
                className="absolute rounded-full"
                style={{
                  left: `${dot.x}%`,
                  top: `${dot.y}%`,
                  width: `${dot.size}px`,
                  height: `${dot.size + 2}px`,
                  backgroundColor: dot.color,
                  opacity: isCelebrating ? 0.95 : 0.72,
                  transition: 'opacity 0.2s',
                }}
              />
            ))}
          </div>

          {/* GIANT ULTRAS TIFO BANNERS */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 top-[18%] px-6 py-2.5 rounded-md border-2 border-white/70 shadow-2xl flex items-center gap-3 z-10 ${
              isCelebrating ? 'animate-tifo-wave' : ''
            }`}
            style={{
              background: `linear-gradient(135deg, ${primary} 0%, #0B0F14 50%, ${secondary} 100%)`,
            }}
          >
            <span className="font-mono text-xs sm:text-sm font-black text-white tracking-widest drop-shadow">
              {teamShort}
            </span>
            <span className="font-display text-sm sm:text-lg font-extrabold text-white drop-shadow whitespace-nowrap">
              {teamName}
            </span>
            <span className="font-mono text-xs sm:text-sm font-black text-amber-300 tracking-widest drop-shadow">
              #{jerseyNumber}
            </span>
          </div>

          {/* Side Banner Flags */}
          <div
            className={`hidden sm:block absolute left-[6%] top-[24%] px-3 py-1 rounded border border-white/40 text-[10px] font-bold text-white shadow ${
              isCelebrating ? 'animate-tifo-wave' : ''
            }`}
            style={{ backgroundColor: primary }}
          >
            ALÉ {teamShort}
          </div>
          <div
            className={`hidden sm:block absolute right-[6%] top-[24%] px-3 py-1 rounded border border-white/40 text-[10px] font-bold text-slate-950 shadow ${
              isCelebrating ? 'animate-tifo-wave' : ''
            }`}
            style={{ backgroundColor: secondary }}
          >
            ULTRAS
          </div>

          {/* Ad Board Strip along the pitch edge */}
          <div className="absolute bottom-0 inset-x-0 h-5 bg-[#090D12] border-t border-white/20 flex items-center justify-around text-[9px] font-mono text-slate-300 tracking-widest">
            <span>{teamName}</span>
            <span className="text-emerald-400">مسيرة نجم</span>
            <span className="text-amber-400">MATCHDAY</span>
            <span>{teamShort}</span>
          </div>

          {/* PYROTECHNIC ULTRAS FLARES (شماريخ) ON GOAL CELEBRATION */}
          {isCelebrating &&
            flares.map((fl, i) => (
              <div
                key={i}
                className="absolute pointer-events-none z-20"
                style={{ left: `${fl.x}%`, top: `${fl.y}%` }}
              >
                {/* Smoke Plume */}
                <div
                  className="absolute -top-20 -left-10 w-24 h-24 rounded-full blur-xl animate-flare-smoke"
                  style={{ backgroundColor: fl.color, opacity: 0.65, animationDelay: `${i * 0.08}s` }}
                />
                {/* Intense glowing core */}
                <div
                  className="w-5 h-5 rounded-full blur-[2px] animate-flare-core"
                  style={{
                    backgroundColor: '#FFFFFF',
                    boxShadow: `0 0 18px 8px ${fl.color}, 0 0 36px 14px ${fl.color}`,
                  }}
                />
              </div>
            ))}
        </div>

        {/* Lush Emerald Pitch Floor Perspective */}
        <div
          className="absolute inset-x-0 bottom-0 h-[48%]"
          style={{
            background:
              'repeating-linear-gradient(180deg, #0d5434 0px, #0d5434 26px, #126942 26px, #126942 52px)',
          }}
        >
          {/* Penalty box perspective lines */}
          <div className="absolute inset-x-[12%] top-0 h-[62%] border-b-2 border-x-2 border-white/55 pointer-events-none" />
          {/* Penalty spot */}
          <div className="absolute left-1/2 bottom-[28%] -translate-x-1/2 w-3 h-1.5 rounded-full bg-white/85" />
        </div>

        {/* INTERACTIVE GOAL TARGET FRAME */}
        <div
          onMouseMove={handleGoalMove}
          onClick={handleGoalClick}
          className={`absolute left-1/2 -translate-x-1/2 top-[29%] w-[78%] sm:w-[62%] h-[34%] z-20 border-t-[6px] border-x-[6px] border-white rounded-t-sm shadow-[0_8px_30px_rgba(0,0,0,0.65)] ${
            phase === 'aim' ? 'cursor-crosshair' : 'cursor-default'
          } ${netRipple ? 'animate-net-ripple' : ''}`}
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
            backgroundColor: 'rgba(10, 18, 25, 0.25)',
          }}
        >
          {/* Subtle Corner Sweet Spots */}
          {phase === 'aim' && (
            <>
              <div className="absolute top-1 left-1 w-8 h-8 border-t-2 border-l-2 border-emerald-400/50 rounded-tl pointer-events-none" />
              <div className="absolute top-1 right-1 w-8 h-8 border-t-2 border-r-2 border-emerald-400/50 rounded-tr pointer-events-none" />
            </>
          )}

          {/* Goalkeeper Sprite (Animated Dive!) */}
          <div
            className="absolute pointer-events-none transition-all duration-500 ease-out"
            style={{
              left: `${phase === 'aim' || phase === 'runup' ? 50 : keeperTarget.x}%`,
              top: `${phase === 'aim' || phase === 'runup' ? 68 : keeperTarget.y}%`,
              transform:
                phase === 'flight' || phase === 'celebrate' || phase === 'saved'
                  ? `translate(-50%, -50%) rotate(${keeperTarget.x > 52 ? 58 : keeperTarget.x < 48 ? -58 : 0}deg)`
                  : 'translate(-50%, -50%)',
            }}
          >
            <div className="flex flex-col items-center">
              {/* Head */}
              <div className="w-5 h-5 rounded-full bg-amber-200 border border-black/30" />
              {/* Arms + Jersey */}
              <div className="relative flex items-center">
                <div className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-black/40 -ml-1" />
                <div
                  className="w-8 h-10 rounded-md border border-white/40 shadow"
                  style={{ backgroundColor: oppColors[0] === '#FFFFFF' ? '#F59E0B' : oppColors[0] }}
                />
                <div className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-black/40 -mr-1" />
              </div>
              {/* Legs */}
              <div className="flex gap-1.5 -mt-0.5">
                <div className="w-2.5 h-6 bg-slate-900 rounded-b" />
                <div className="w-2.5 h-6 bg-slate-900 rounded-b" />
              </div>
            </div>
          </div>

          {/* Aim Crosshair */}
          {phase === 'aim' && (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-all duration-75"
              style={{ left: `${aim.x}%`, top: `${aim.y}%` }}
            >
              <div className="w-10 h-10 rounded-full border-2 border-emerald-400 bg-emerald-400/15 flex items-center justify-center shadow-[0_0_16px_rgba(16,185,129,0.7)]">
                <Crosshair className="w-5 h-5 text-white" />
              </div>
            </div>
          )}

          {/* Ball Flying Into Goal */}
          {(phase === 'flight' || phase === 'celebrate' || phase === 'saved') && (
            <div
              className="absolute w-5 h-5 rounded-full bg-white border-2 border-slate-900 shadow-lg transition-all duration-[460ms] ease-out -translate-x-1/2 -translate-y-1/2 z-30"
              style={{
                left: `${finalBall.x}%`,
                top: `${finalBall.y}%`,
              }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-slate-900 m-auto mt-1" />
            </div>
          )}
        </div>

        {/* Ball at the Spot before kicking */}
        {(phase === 'aim' || phase === 'runup') && (
          <div className="absolute left-1/2 bottom-[14%] -translate-x-1/2 z-20 w-7 h-7 rounded-full bg-white border-2 border-slate-900 shadow-xl flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-900" />
          </div>
        )}

        {/* Striker Back-View Player Running Up to Shoot! */}
        <div
          className={`absolute left-1/2 z-30 pointer-events-none transition-all duration-300 ease-out ${
            phase === 'runup'
              ? 'bottom-[15%] -translate-x-[68%] scale-105'
              : phase === 'flight' || phase === 'celebrate'
              ? 'bottom-[20%] -translate-x-[95%] scale-95'
              : 'bottom-[3%] -translate-x-[125%]'
          }`}
        >
          <div className="flex flex-col items-center">
            <div className="w-7 h-7 rounded-full bg-[#3b2820] border border-black/40" />
            <div
              className="w-12 h-14 rounded-t-lg border border-white/30 flex items-center justify-center font-mono text-sm font-black text-white shadow-lg"
              style={{ backgroundColor: primary }}
            >
              {jerseyNumber}
            </div>
            <div className="w-11 h-5 rounded-b bg-slate-950" />
          </div>
          {phase === 'celebrate' && (
            <div className="text-[11px] font-bold text-white bg-emerald-500/90 px-2 py-0.5 rounded mt-1 whitespace-nowrap">
              {playerName}
            </div>
          )}
        </div>

        {/* CELEBRATION OVERLAY BANNER */}
        {isCelebrating && (
          <div className="absolute inset-0 z-40 pointer-events-none flex flex-col items-center justify-center animate-scale-pop">
            <div className="px-8 py-4 rounded-2xl bg-black/75 border-2 border-emerald-400 shadow-[0_0_50px_rgba(16,185,129,0.55)] text-center">
              <div className="flex items-center justify-center gap-2 text-amber-400 text-xs font-bold mb-1">
                <Flame className="w-4 h-4" />
                <span>المدرجات تشتعل بالشماريخ!</span>
                <Flame className="w-4 h-4" />
              </div>
              <div className="font-display text-4xl sm:text-5xl font-extrabold text-emerald-400 tracking-tight">
                جوووووول!
              </div>
              <div className="text-sm font-semibold text-white mt-1">
                {playerName} · #{jerseyNumber}
              </div>
            </div>
          </div>
        )}

        {/* SAVED / MISS OVERLAY */}
        {phase === 'saved' && !scored && (
          <div className="absolute inset-0 z-40 pointer-events-none flex items-center justify-center animate-scale-pop">
            <div className="px-7 py-3.5 rounded-2xl bg-black/80 border border-rose-500 text-center">
              <div className="font-display text-3xl font-extrabold text-rose-400">تصدٍ رائع من الحارس!</div>
              <div className="text-xs text-slate-300 mt-1">حسرة في المدرجات… كرة ضائعة</div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Power Selector & Shoot Button */}
      <div className="px-4 py-3 bg-[#0E141B] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-400 ml-1">قوة التسديدة:</span>
          {[
            { id: 'calm', label: 'دقيقة' },
            { id: 'normal', label: 'متوازنة' },
            { id: 'rocket', label: 'صاروخية' },
          ].map((pw) => (
            <button
              key={pw.id}
              type="button"
              disabled={phase !== 'aim'}
              onClick={() => setPower(pw.id as ShotPower)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                power === pw.id
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
              }`}
            >
              {pw.label}
            </button>
          ))}
        </div>

        <button
          disabled={phase !== 'aim'}
          onClick={() => fireShot()}
          className={`px-6 py-2 rounded-lg text-xs font-bold transition-colors ${
            phase === 'aim'
              ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer'
              : 'bg-white/[0.08] text-slate-400 cursor-not-allowed'
          }`}
        >
          {phase === 'aim' ? 'سدّد الآن!' : phase === 'celebrate' ? 'جوووول!' : 'جارٍ التنفيذ...'}
        </button>
      </div>
    </div>
  );
}
