import { useState } from 'react';
import { Heart, Repeat2, BadgeCheck, Send, TrendingUp } from 'lucide-react';
import { CLUB_MAP } from '../data/worldData';
import { CareerState, SocialReplyOption } from '../types/game';
import { formatFollowers } from '../utils/storage';

interface SocialViewProps {
  state: CareerState;
  onToggleLike: (postId: string) => void;
  onToggleRepost: (postId: string) => void;
  onReplyPost: (postId: string, option: SocialReplyOption) => void;
  onCreatePost: (text: string, category: 'training' | 'hype' | 'fans' | 'hint') => void;
}

export function SocialView({ state, onToggleLike, onToggleRepost, onReplyPost, onCreatePost }: SocialViewProps) {
  const { player } = state;
  const club = CLUB_MAP[player.contract.clubId];
  const [draft, setDraft] = useState('');
  const [category, setCategory] = useState<'training' | 'hype' | 'fans' | 'hint'>('training');
  const canPostThisWeek = state.lastPostedWeek < state.week;

  const handlePublish = () => {
    if (!canPostThisWeek) return;
    const text =
      draft.trim() ||
      (category === 'training'
        ? `عمل يومي شاق في تدريبات ${club.name}. التركيز 100% على المواجهة القادمة!`
        : category === 'hype'
        ? 'أيام قليلة على القمة المنتظرة… جاهزون لإسعاد المدرجات!'
        : category === 'fans'
        ? 'شكراً لكل الجماهير على الدعم المستمر في كل لحظة.'
        : 'أحياناً تأتي خطوات جديدة في المسيرة عندما يحين الوقت المناسب.');
    onCreatePost(text, category);
    setDraft('');
  };

  // Next milestone
  const milestones = [10_000, 50_000, 100_000, 500_000, 1_000_000, 5_000_000, 15_000_000, 50_000_000];
  const nextMilestone = milestones.find((m) => m > player.followers) || 100_000_000;
  const progressPct = Math.min(100, Math.round((player.followers / nextMilestone) * 100));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-in-up">
      {/* Main Feed (8 cols) */}
      <div className="lg:col-span-8 space-y-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">نبض الكرة — السوشيال ميديا</h1>
          <p className="text-sm text-slate-400 mt-1">تفاعل مع الصحفيين والجماهير وانشر يومياتك لزيادة المتابعين وعروض الرعاية.</p>
        </div>

        {/* Compose Post */}
        <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-800 shrink-0 border border-white/[0.12]">
              <img
                src={player.avatarUrl}
                alt={player.name}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${player.avatarClass}`}
              />
            </div>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={2}
              maxLength={200}
              placeholder={canPostThisWeek ? 'اكتب منشورك للجماهير هذا الأسبوع...' : 'نشرت بالفعل هذا الأسبوع — عد الأسبوع القادم!'}
              disabled={!canPostThisWeek}
              className="flex-1 bg-[#0B0F14] border border-white/[0.1] rounded-xl p-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none resize-none disabled:opacity-60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'training', label: 'تدريب' },
                { id: 'hype', label: 'حماس قبل المباراة' },
                { id: 'fans', label: 'شكر للجماهير' },
                { id: 'hint', label: 'تلميح للميركاتو' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCategory(t.id as 'training' | 'hype' | 'fans' | 'hint')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    category === t.id ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/[0.04] text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              onClick={handlePublish}
              disabled={!canPostThisWeek}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                canPostThisWeek
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer'
                  : 'bg-white/[0.06] text-slate-500 cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              نشر
            </button>
          </div>
        </div>

        {/* Feed Stream */}
        <div className="space-y-4">
          {state.socialPosts.map((post) => (
            <article key={post.id} className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-mono text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: post.avatarColor }}
                >
                  {post.avatarInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-sm text-white">{post.authorName}</span>
                    {post.verified && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
                    <span className="text-xs text-slate-500 font-mono">{post.handle}</span>
                    <span className="text-xs text-slate-600">·</span>
                    <span className="text-xs text-slate-500">{post.timestampLabel}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">{post.roleLabel}</div>
                </div>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">{post.content}</p>
              <div className="text-xs text-emerald-400 font-medium">{post.hashtag}</div>

              {/* Actions */}
              <div className="flex items-center gap-6 pt-2 border-t border-white/[0.06] text-xs">
                <button
                  onClick={() => onToggleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    post.likedByMe ? 'text-rose-400 font-semibold' : 'text-slate-400 hover:text-rose-400'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-current' : ''}`} />
                  <span className="font-mono tabular-nums">{formatFollowers(post.likes + (post.likedByMe ? 1 : 0))}</span>
                </button>
                <button
                  onClick={() => onToggleRepost(post.id)}
                  className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    post.repostedByMe ? 'text-emerald-400 font-semibold' : 'text-slate-400 hover:text-emerald-400'
                  }`}
                >
                  <Repeat2 className="w-4 h-4" />
                  <span className="font-mono tabular-nums">{formatFollowers(post.reposts + (post.repostedByMe ? 1 : 0))}</span>
                </button>
              </div>

              {/* Interactive Replies */}
              {post.replyOptions && !post.selectedReply && (
                <div className="pt-3 border-t border-white/[0.06] space-y-2">
                  <div className="text-xs text-slate-400">اختر ردّك الرسمي على المنشور:</div>
                  <div className="grid grid-cols-1 gap-2">
                    {post.replyOptions.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => onReplyPost(post.id, opt)}
                        className="p-2.5 rounded-lg bg-[#0B0F14] border border-white/[0.08] hover:border-emerald-500/60 text-right text-xs transition-colors cursor-pointer"
                      >
                        <span className="text-emerald-400 font-semibold ml-1.5">[{opt.tone}]</span>
                        <span className="text-slate-200">{opt.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {post.selectedReply && (
                <div className="mt-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <div className="text-emerald-400 font-semibold mb-1">ردّك ({post.selectedReply.tone}):</div>
                  <div className="text-slate-200">{post.selectedReply.text}</div>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>

      {/* Right Sidebar: Profile Stats & Trending */}
      <div className="lg:col-span-4 space-y-5">
        <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-800 border border-white/[0.12]">
              <img
                src={player.avatarUrl}
                alt={player.name}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${player.avatarClass}`}
              />
            </div>
            <div>
              <div className="font-display font-bold text-white flex items-center gap-1">
                {player.name}
                <BadgeCheck className="w-4 h-4 text-sky-400" />
              </div>
              <div className="text-xs text-slate-400">{club.name}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.07] text-center">
            <div>
              <div className="font-mono text-xl font-bold tabular-nums text-white">{formatFollowers(player.followers)}</div>
              <div className="text-xs text-slate-400">متابع</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold tabular-nums text-emerald-400">{player.fanLove}%</div>
              <div className="text-xs text-slate-400">محبة الجمهور</div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1.5">
              <span>الهدف القادم</span>
              <span className="font-mono tabular-nums">{formatFollowers(nextMilestone)}</span>
            </div>
            <div className="h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>

        <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            الأكثر تداولاً الآن
          </div>
          <div className="space-y-3 text-xs">
            {[
              { tag: '#مسيرة_نجم', posts: '184K منشور' },
              { tag: '#هير_وي_غو', posts: '92K منشور' },
              { tag: `#${club.shortCode}`, posts: '61K منشور' },
              { tag: '#الكرة_الذهبية', posts: '310K منشور' },
              { tag: '#الميركاتو_العالمي', posts: '142K منشور' },
            ].map((t) => (
              <div key={t.tag} className="flex items-center justify-between border-b border-white/[0.05] pb-2 last:border-0 last:pb-0">
                <span className="text-emerald-400 font-medium">{t.tag}</span>
                <span className="text-slate-500 font-mono tabular-nums">{t.posts}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
