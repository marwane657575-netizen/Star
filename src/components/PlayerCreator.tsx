import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Search } from 'lucide-react';
import { ARCHETYPES, POSITION_GROUPS } from '../data/gameContent';
import { AVATAR_OPTIONS, CLUBS, LEAGUES, NATIONS } from '../data/worldData';
import { ArchetypeId, Position } from '../types/game';
import { ClubCrest } from './ClubCrest';

interface PlayerCreatorProps {
  onCancel: () => void;
  onCreate: (data: {
    name: string;
    jerseyNumber: number;
    age: number;
    nationId: string;
    position: Position;
    preferredFoot: 'يمين' | 'يسار' | 'كلتا القدمين';
    archetype: ArchetypeId;
    avatarId: string;
    startingClubId: string;
  }) => void;
}

export function PlayerCreator({ onCancel, onCreate }: PlayerCreatorProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState(10);
  const [age, setAge] = useState(18);
  const [nationId, setNationId] = useState('DZA');
  const [position, setPosition] = useState<Position>('ST');
  const [preferredFoot, setPreferredFoot] = useState<'يمين' | 'يسار' | 'كلتا القدمين'>('يمين');
  const [archetype, setArchetype] = useState<ArchetypeId>('finisher');
  const [avatarId, setAvatarId] = useState('striker');
  const [selectedLeagueId, setSelectedLeagueId] = useState('dz_l1');
  const [startingClubId, setStartingClubId] = useState('mca');
  const [clubSearch, setClubSearch] = useState('');

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    if (q) {
      return CLUBS.filter((c) => c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q) || c.country.toLowerCase().includes(q));
    }
    return CLUBS.filter((c) => c.leagueId === selectedLeagueId);
  }, [selectedLeagueId, clubSearch]);

  const handleSelectLeague = (id: string) => {
    setSelectedLeagueId(id);
    setClubSearch('');
    const first = CLUBS.find((c) => c.leagueId === id);
    if (first) setStartingClubId(first.id);
  };

  const handleSubmit = () => {
    onCreate({
      name: name.trim() || 'رياض النجم',
      jerseyNumber,
      age,
      nationId,
      position,
      preferredFoot,
      archetype,
      avatarId,
      startingClubId,
    });
  };

  const selectedClub = CLUBS.find((c) => c.id === startingClubId) || CLUBS[0];

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="px-6 md:px-10 py-5 border-b border-white/[0.06] flex items-center justify-between gap-6">
        <span className="font-display text-xl font-bold text-white whitespace-nowrap shrink-0">مسيرة نجم</span>
        <div className="flex items-center gap-4 text-xs sm:text-sm text-slate-400">
          <span className={step === 1 ? 'text-emerald-400 font-semibold' : ''}>1. الهوية</span>
          <span aria-hidden="true">/</span>
          <span className={step === 2 ? 'text-emerald-400 font-semibold' : ''}>2. المركز والأسلوب</span>
          <span aria-hidden="true">/</span>
          <span className={step === 3 ? 'text-emerald-400 font-semibold' : ''}>3. النادي والدوري</span>
        </div>
        <button onClick={onCancel} className="text-sm text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
          رجوع
        </button>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 md:px-10 py-10">
        {step === 1 && (
          <div className="animate-fade-in-up space-y-8">
            <div>
              <h1 className="font-display text-3xl font-bold text-white">صمّم بطاقة نجمك</h1>
              <p className="text-slate-400 text-sm mt-1">اختر الاسم، الجنسية، العمر، والصورة الشخصية لمسيرتك.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-6 bg-[#131A22] border border-white/[0.08] rounded-2xl p-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">اسم اللاعب</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: مروان بن علي، ياسين، رياض..."
                    maxLength={28}
                    className="w-full px-4 py-3 rounded-lg bg-[#0B0F14] border border-white/[0.12] text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">رقم القميص</label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={jerseyNumber}
                      onChange={(e) => setJerseyNumber(Math.min(99, Math.max(1, Number(e.target.value) || 10)))}
                      className="w-full px-4 py-3 rounded-lg bg-[#0B0F14] border border-white/[0.12] text-white font-mono tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">العمر</label>
                    <select
                      value={age}
                      onChange={(e) => setAge(Number(e.target.value))}
                      className="w-full px-4 py-3 rounded-lg bg-[#0B0F14] border border-white/[0.12] text-white font-mono focus:border-emerald-500 focus:outline-none"
                    >
                      {[17, 18, 19, 20, 21].map((a) => (
                        <option key={a} value={a}>
                          {a} عاماً
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-sm font-medium text-slate-300 mb-2">القدم المفضلة</label>
                    <select
                      value={preferredFoot}
                      onChange={(e) => setPreferredFoot(e.target.value as 'يمين' | 'يسار' | 'كلتا القدمين')}
                      className="w-full px-4 py-3 rounded-lg bg-[#0B0F14] border border-white/[0.12] text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="يمين">يمين</option>
                      <option value="يسار">يسار</option>
                      <option value="كلتا القدمين">كلتا القدمين</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">الجنسية (المنتخب الوطني)</label>
                  <select
                    value={nationId}
                    onChange={(e) => setNationId(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-[#0B0F14] border border-white/[0.12] text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {NATIONS.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name} — ({n.tournamentName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Avatar Picker */}
              <div className="lg:col-span-5 bg-[#131A22] border border-white/[0.08] rounded-2xl p-6 space-y-4">
                <div className="text-sm font-semibold text-white">اختر صورة اللاعب</div>
                <div className="grid grid-cols-2 gap-3">
                  {AVATAR_OPTIONS.map((av) => {
                    const active = avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatarId(av.id)}
                        className={`relative rounded-xl overflow-hidden border transition-all cursor-pointer group ${
                          active ? 'border-emerald-500 ring-2 ring-emerald-500/30' : 'border-white/[0.08] hover:border-white/[0.25]'
                        }`}
                      >
                        <div className="aspect-square overflow-hidden bg-slate-900">
                          <img
                            src={av.url}
                            alt={av.label}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover ${av.cropClass}`}
                          />
                        </div>
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2.5 flex items-center justify-between">
                          <span className="text-xs font-medium text-white">{av.label}</span>
                          {active && <Check className="w-4 h-4 text-emerald-400" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in-up space-y-8">
            <div>
              <h1 className="font-display text-3xl font-bold text-white">المركز وأسلوب اللعب</h1>
              <p className="text-slate-400 text-sm mt-1">مركزك يحدد نوع اللحظات التفاعلية التي تلعبها داخل المباريات.</p>
            </div>

            <div className="space-y-4">
              <div className="text-sm font-semibold text-slate-300">اختر مركزك في الملعب</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {POSITION_GROUPS.map((pg) => {
                  const active = position === pg.id;
                  return (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => {
                        setPosition(pg.id);
                        if (pg.id === 'GK') {
                          setArchetype('wall');
                          setAvatarId('keeper');
                        } else if (['CB', 'LB', 'RB', 'CDM'].includes(pg.id)) {
                          setArchetype('enforcer');
                        }
                      }}
                      className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500 text-white'
                          : 'bg-[#131A22] border-white/[0.08] text-slate-300 hover:border-white/[0.22]'
                      }`}
                    >
                      <div className="font-mono text-base font-bold text-emerald-400">{pg.id}</div>
                      <div className="text-xs mt-1">{pg.label.split('·')[1]?.trim()}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-sm font-semibold text-slate-300">اختر نمطك الكروي</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ARCHETYPES.map((arch) => {
                  const active = archetype === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => setArchetype(arch.id)}
                      className={`p-5 rounded-xl border text-right transition-colors cursor-pointer flex flex-col gap-2 ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500'
                          : 'bg-[#131A22] border-white/[0.08] hover:border-white/[0.22]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-lg font-bold text-white">{arch.name}</span>
                        {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{arch.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="animate-fade-in-up space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold text-white">اختر ناديك الأول</h1>
                <p className="text-slate-400 text-sm mt-1">
                  يمكنك الانطلاق من دوري بلدك (الجزائر، المغرب، تونس، مصر، السعودية...) أو مباشرة من أوروبا والعالم!
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={clubSearch}
                  onChange={(e) => setClubSearch(e.target.value)}
                  placeholder="ابحث عن أي نادٍ في العالم..."
                  className="w-full pr-10 pl-3 py-2.5 rounded-lg bg-[#131A22] border border-white/[0.12] text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* League Selector */}
            {!clubSearch && (
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {LEAGUES.map((lg) => {
                  const active = selectedLeagueId === lg.id;
                  return (
                    <button
                      key={lg.id}
                      type="button"
                      onClick={() => handleSelectLeague(lg.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'bg-[#131A22] border border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
                      }`}
                    >
                      {lg.country}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Club Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pl-1">
              {filteredClubs.map((club) => {
                const active = startingClubId === club.id;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => setStartingClubId(club.id)}
                    className={`flex items-center gap-3.5 p-3.5 rounded-xl border text-right transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500'
                        : 'bg-[#131A22] border-white/[0.08] hover:border-white/[0.22]'
                    }`}
                  >
                    <ClubCrest colors={club.colors} shortCode={club.shortCode} pattern={club.crestPattern} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-white truncate">{club.name}</div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        {club.city} · تقييم <span className="font-mono tabular-nums text-slate-200">{club.rating}</span>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
              {filteredClubs.length === 0 && (
                <div className="col-span-full py-10 text-center text-sm text-slate-400">
                  لم يُعثر على نادٍ بهذا الاسم. جرّب كلمة أخرى.
                </div>
              )}
            </div>

            {/* Selected summary */}
            <div className="bg-[#131A22] border border-white/[0.1] rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ClubCrest colors={selectedClub.colors} shortCode={selectedClub.shortCode} pattern={selectedClub.crestPattern} size={36} />
                <div>
                  <div className="text-xs text-slate-400">الانطلاقة المختارة</div>
                  <div className="font-semibold text-white">{selectedClub.name} · {selectedClub.country}</div>
                </div>
              </div>
              <div className="text-left">
                <div className="text-xs text-slate-400">التقييم / الميزانية</div>
                <div className="font-mono text-sm font-bold tabular-nums text-emerald-400">
                  {selectedClub.rating} · €{selectedClub.budget}M
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-10 pt-6 border-t border-white/[0.08] flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((step - 1) as 1 | 2 | 3) : onCancel())}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/[0.05] border border-white/[0.1] text-sm font-medium text-slate-200 hover:bg-white/[0.1] transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            {step > 1 ? 'السابق' : 'إلغاء'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 1 | 2 | 3)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-500 text-slate-950 text-sm font-bold hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              التالي
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-emerald-500 text-slate-950 text-sm font-bold hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              وقّع العقد وابدأ المسيرة
              <Check className="w-4 h-4" />
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
