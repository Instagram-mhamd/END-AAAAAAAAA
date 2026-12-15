import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Axe, Coins, Cpu, Gamepad2, Globe, Home, ShieldAlert, Sparkles, Terminal, Users } from 'lucide-react';
import { RANKS, formatMoney } from './pluginData';
import type { ServerStateSnapshot } from './types';
import { MainMenuChest, type GuiTab } from './MainMenuChest';
import { ModulePanels } from './ModulePanels';
import { MaterialIcon } from './MaterialIcon';
import { LiveBridgePanel } from './LiveBridgePanel';

const TAB_LABELS: Record<GuiTab, string> = {
  menu: 'القائمة الرئيسية (/menu)',
  homes: 'المنازل (/homes)',
  trade: 'التحويل والمقايضة (/pay)',
  shop: 'المتجر (/shop)',
  sell: 'البيع السريع (/sell)',
  auction: 'المزاد المفتوح (/ah)',
  bounty: 'المطلوبين (/bounty)',
  teams: 'التيمات (/team)',
  rtp: 'النقل العشوائي (/rtp)',
  tpa: 'طلبات الانتقال (/tpa)',
  ranks: 'الرتب والمميزات (/ranks)',
  settings: 'الإعدادات الشخصية (/settings)',
  spawners: 'السبونرات الذكية (Spawners)',
  admin: 'لوحة الإدارة (/admincore)',
  ownereco: 'إدارة الأموال (/eco)',
  secret_ranks: 'إدارة رتب الشبكة (كل السيرفرات)',
};

export default function App() {
  const [state, setState] = useState<ServerStateSnapshot | null>(null);
  const [activePlayerUuid, setActivePlayerUuid] = useState('11111111-1111-1111-1111-111111111111');
  const [activeTab, setActiveTab] = useState<GuiTab>('menu');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [cmdInput, setCmdInput] = useState('');
  const [sellFixUnlocked, setSellFixUnlocked] = useState(false);
  const [sellFixTargetUuid, setSellFixTargetUuid] = useState('33333333-3333-3333-3333-333333333333');
  const [secretAnvilOpen, setSecretAnvilOpen] = useState(false);
  const [secretPasswordInput, setSecretPasswordInput] = useState('');
  const [secretRanksUnlocked, setSecretRanksUnlocked] = useState(false);
  const [viewMode, setViewMode] = useState<'live' | 'sim'>('live');

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      const data = await res.json();
      if (data.state) setState(data.state);
    } catch {
      // ignore transient poll failure
    }
  }, []);

  useEffect(() => {
    fetchState();
    const timer = setInterval(fetchState, 2000);
    return () => clearInterval(timer);
  }, [fetchState]);

  const handleAction = async (path: string, body: Record<string, unknown>) => {
    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.state) setState(data.state);
      if (data.ok) {
        setFeedback({ ok: true, text: data.result?.message ?? 'تم بنجاح' });
      } else {
        setFeedback({ ok: false, text: data.error ?? 'حدث خطأ' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بالخادم.' });
    }
  };

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-cyan-300">
        جاري تشغيل لوحة تحكم UltimateSMPCore...
      </div>
    );
  }

  const player = state.players.find((p) => p.uuid === activePlayerUuid) ?? state.players[0];
  const rank = RANKS[player.rankId];
  const isStaff = player.isOp || player.rankId === 'Admin' || player.rankId === 'Owner';
  const isOwnerOrOp = player.isOp || player.rankId === 'Owner';
  const playerTeam = state.teams.find((t) => t.members.includes(player.uuid));
  const incomingTpa = state.tpaRequests.filter((r) => r.toUuid === player.uuid).length;

  const handleSecretCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = cmdInput.trim().toLowerCase();
    setCmdInput('');
    if (cmd === '/sellfix') {
      if (!isOwnerOrOp) {
        setFeedback({ ok: false, text: 'أمر غير معروف.' });
        return;
      }
      setSellFixUnlocked(true);
      setFeedback({ ok: true, text: 'تم إعطاؤك الفأس الذهبي السري (/sellfix)!' });
    } else if (cmd === '/menu') {
      setActiveTab('menu');
    } else {
      setFeedback({ ok: false, text: `أمر غير مدعوم في المحاكي: ${cmd}` });
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-cyan-500/20 bg-slate-900/90 px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-950 text-cyan-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-wide text-cyan-300">
                UltimateSMPCore — DEV ABDULRAHMAN
              </h1>
              <p className="text-xs text-slate-400">
                {state.serverIp} • ClearLag:{' '}
                {state.clearLagEnabled ? `خلال ${state.clearLagSecondsRemaining}ث` : 'معطل (OFF)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-slate-700 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setViewMode('live')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  viewMode === 'live' ? 'bg-cyan-600 text-white shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>الإدارة المباشرة للسيرفرات</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('sim')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  viewMode === 'sim' ? 'bg-emerald-600 text-white shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>محاكي القوائم</span>
              </button>
            </div>

            {viewMode === 'sim' && (
              <>
                <span className="text-xs text-slate-400">اللاعب:</span>
                <select
                  value={player.uuid}
                  onChange={(e) => {
                    setActivePlayerUuid(e.target.value);
                    setActiveTab('menu');
                    setSellFixUnlocked(false);
                    setSecretAnvilOpen(false);
                    setSecretPasswordInput('');
                    setSecretRanksUnlocked(false);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-cyan-200"
                >
                  {state.players.map((p) => (
                    <option key={p.uuid} value={p.uuid}>
                      {p.name} ({p.rankId}) — {formatMoney(p.balance)}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
      </header>

      {viewMode === 'live' && (
        <main className="mx-auto max-w-7xl p-4">
          <LiveBridgePanel />
        </main>
      )}

      {viewMode === 'sim' && (
        <main className="mx-auto grid max-w-7xl gap-5 p-4 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2">
              <div className="flex items-center gap-2">
                {activeTab !== 'menu' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('menu');
                      setSecretRanksUnlocked(false);
                    }}
                    className="flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-2.5 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>القائمة الرئيسية</span>
                  </button>
                )}
                <span className="text-sm font-bold text-slate-100">{TAB_LABELS[activeTab]}</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1 font-bold text-emerald-400">
                  <Coins className="h-3.5 w-3.5" />
                  {formatMoney(player.balance)}
                </span>
                <span className={`rounded border px-2 py-0.5 text-[11px] font-extrabold ${rank.badgeBg}`}>
                  {rank.pillPrefix}
                </span>
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  feedback.ok
                    ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {activeTab === 'menu' ? (
              <MainMenuChest
                player={player}
                incomingTpaCount={incomingTpa}
                onSelectTab={(tab) => {
                  if (tab === 'secret_ranks') return;
                  setSecretRanksUnlocked(false);
                  setActiveTab(tab);
                }}
                onHiddenSecretTrigger={() => {
                  if (!isOwnerOrOp) return;
                  setSecretPasswordInput('');
                  setSecretAnvilOpen(true);
                }}
              />
            ) : (
              <div className="rounded-xl border border-cyan-500/25 bg-slate-900/90 p-4">
                <ModulePanels
                  tab={activeTab === 'secret_ranks' && (!secretRanksUnlocked || !isOwnerOrOp) ? 'ranks' : activeTab}
                  state={state}
                  player={player}
                  onAction={handleAction}
                />
              </div>
            )}

            {secretAnvilOpen && isOwnerOrOp && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const val = secretPasswordInput.trim();
                    setSecretAnvilOpen(false);
                    setSecretPasswordInput('');
                    if (val === '20102014') {
                      setSecretRanksUnlocked(true);
                      setActiveTab('secret_ranks');
                      setFeedback({ ok: true, text: 'تم فتح لوحة إدارة رتب الشبكة السرية.' });
                    } else {
                      setSecretRanksUnlocked(false);
                      setFeedback({ ok: false, text: 'كلمة السر غير صحيحة.' });
                    }
                  }}
                  className="w-full max-w-sm space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-2xl"
                >
                  <div className="text-sm font-bold text-slate-200">واجهة السندان — أدخل كلمة السر</div>
                  <input
                    type="password"
                    autoFocus
                    value={secretPasswordInput}
                    onChange={(e) => setSecretPasswordInput(e.target.value)}
                    placeholder="أدخل كلمة السر..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSecretAnvilOpen(false);
                        setSecretPasswordInput('');
                      }}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      تأكيد
                    </button>
                  </div>
                </form>
              </div>
            )}

            {sellFixUnlocked && isOwnerOrOp && (
              <div className="space-y-3 rounded-xl border border-amber-400/50 bg-amber-950/20 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                    <Axe className="h-5 w-5" />
                    <span>أداة /sellfix السرية (Golden Axe Multi-Tool)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAction('/api/sellfix/refill', { playerUuid: player.uuid })}
                    className="rounded bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300"
                  >
                    إعادة تعبئة الشلكر
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-3 space-y-2">
                    <div className="text-xs font-bold text-cyan-300">
                      النقر على Shulker Box ({state.shulkerBox.length} خانات)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {state.shulkerBox.map((i) => `${i.name} x${i.amount}`).join(' • ') || 'فارغ'}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAction('/api/sellfix/shulker', { playerUuid: player.uuid })}
                      className="w-full rounded bg-amber-500 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      بيع محتويات الشلكر بدون كسره
                    </button>
                  </div>

                  <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-3 space-y-2">
                    <div className="text-xs font-bold text-rose-300">النقر على لاعب → Bounty GUI</div>
                    <select
                      value={sellFixTargetUuid}
                      onChange={(e) => setSellFixTargetUuid(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100"
                    >
                      {state.players
                        .filter((p) => p.uuid !== player.uuid)
                        .map((p) => (
                          <option key={p.uuid} value={p.uuid}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                    <div className="flex gap-1.5">
                      {['1k', '5k', '10k', '50k'].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() =>
                            handleAction('/api/bounty/place', {
                              placerUuid: player.uuid,
                              targetUuid: sellFixTargetUuid,
                              amount: amt,
                            })
                          }
                          className="flex-1 rounded bg-rose-600/80 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                        >
                          +${amt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">
                  حقيبة {player.name} ({player.inventory.length} خانات)
                </span>
                <span className="text-slate-400">XP: {player.xp}</span>
              </div>
              {player.inventory.length === 0 ? (
                <div className="text-xs text-slate-500">الحقيبة فارغة</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {player.inventory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs"
                    >
                      <MaterialIcon material={item.material} className="h-4 w-4" />
                      <span className="text-slate-200">{item.name}</span>
                      <span className="font-bold text-cyan-300">x{item.amount}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <aside className="space-y-4 lg:col-span-4">
            {player.settings.showScoreboard && (
              <div className="rounded-xl border border-cyan-400/40 bg-gradient-to-b from-slate-900 to-slate-950 p-4 shadow-lg">
                <div className="mb-3 border-b border-slate-800 pb-2 text-center text-sm font-black tracking-wider bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
                  DEV ABDULRAHMAN SMP
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">اللاعب:</span>
                    <span className="font-bold text-slate-100">{player.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">الرتبة:</span>
                    <span className={`font-black tracking-wider ${rank.colorClass}`}>
                      {rank.id.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">الرصيد:</span>
                    <span className="font-bold text-emerald-400">{formatMoney(player.balance)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">القتل / الموت:</span>
                    <span className="font-bold text-rose-300">
                      {player.kills} / {player.deaths}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> التيم:
                    </span>
                    <span className="font-bold text-blue-300">{playerTeam?.name ?? 'لا يوجد'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Home className="h-3.5 w-3.5" /> المنازل:
                    </span>
                    <span className="font-bold text-amber-300">
                      {player.homes.length}/{rank.homesLimit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <ShieldAlert className="h-3.5 w-3.5" /> المتصلون:
                    </span>
                    <span className="font-bold text-cyan-200">
                      {state.players.filter((p) => p.online && !p.vanished).length}
                    </span>
                  </div>
                  {isStaff && (
                    <div className="mt-2 flex justify-between border-t border-slate-800 pt-2">
                      <span className="flex items-center gap-1 text-amber-300 font-semibold">
                        <Cpu className="h-3.5 w-3.5" /> RAM:
                      </span>
                      <span className="font-bold text-amber-200">
                        {state.ramUsedMb}MB / {state.ramMaxMb}MB
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSecretCommand} className="flex gap-2">
              <input
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder="أدخل أمر (مثل /menu)..."
                className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
              />
              <button
                type="submit"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-cyan-300"
              >
                تنفيذ
              </button>
            </form>

            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <div className="mb-2 flex items-center gap-2 border-b border-slate-800 pb-2 text-xs font-bold text-slate-300">
                <Terminal className="h-4 w-4 text-cyan-300" />
                <span>سجل السيرفر والمحادثات</span>
              </div>
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1 text-xs">
                {state.chatLog.map((log) => (
                  <div
                    key={log.id}
                    className="rounded border border-slate-800/80 bg-slate-950/80 px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span
                        className={
                          log.channel === 'BROADCAST'
                            ? 'font-bold text-amber-400'
                            : log.channel === 'TEAM'
                              ? 'font-bold text-blue-400'
                              : 'font-bold text-cyan-400'
                        }
                      >
                        {log.channel}
                      </span>
                      <span>{log.timestamp}</span>
                    </div>
                    <div className="mt-0.5 text-slate-200">{log.message}</div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </main>
      )}
    </div>
  );
}
