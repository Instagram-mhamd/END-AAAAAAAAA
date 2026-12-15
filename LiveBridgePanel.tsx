import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Backpack,
  Check,
  Copy,
  Crown,
  Eraser,
  Flame,
  Gamepad2,
  Globe,
  Hammer,
  KeyRound,
  MapPin,
  PackagePlus,
  Palette,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import { MaterialIcon } from './MaterialIcon';

interface BridgeRankDef {
  id: string;
  weight: number;
  displayName: string;
  pillPrefix: string;
  tabColor: string;
  material: string;
  homesLimit: number;
  tradeSlots: number;
  upgradeCost: number;
  isStaff: boolean;
  isAdmin: boolean;
}

interface LiveItemSlot {
  slot: number;
  material: string;
  amount: number;
  displayName?: string;
  enchantments?: string[];
}

interface LivePlayerSnapshot {
  uuid: string;
  name: string;
  serverId: string;
  world: string;
  x: number;
  y: number;
  z: number;
  health: number;
  maxHealth: number;
  food: number;
  level: number;
  gameMode: string;
  ping: number;
  isOp: boolean;
  frozen: boolean;
  vanished: boolean;
  rankId: string;
  balance: number;
  teamName: string;
  homesCount: number;
  inventory: LiveItemSlot[];
  enderChest: LiveItemSlot[];
}

interface ConnectedServerInfo {
  serverId: string;
  pluginName: string;
  tps: number;
  ramUsedMb: number;
  ramMaxMb: number;
  onlineCount: number;
  maxPlayers: number;
  clearLagEnabled: boolean;
  clearLagIntervalSeconds: number;
  lastSeenAt: number;
  connected: boolean;
  secondsAgo: number;
  players: LivePlayerSnapshot[];
}

interface BridgeDashboardSnapshot {
  secret: string;
  storageMode?: 'kv' | 'local' | 'ephemeral';
  resetEpoch: number;
  ranks: BridgeRankDef[];
  playerRanksByName: Record<string, string>;
  servers: ConnectedServerInfo[];
  logs: Array<{ id: string; timestamp: string; serverId: string; message: string }>;
}

const COLOR_SWATCHES = [
  { code: '&c', label: 'أحمر فاتح', hex: '#ff5555' },
  { code: '&4', label: 'أحمر داكن', hex: '#aa0000' },
  { code: '&6', label: 'ذهبي', hex: '#ffaa00' },
  { code: '&e', label: 'أصفر', hex: '#ffff55' },
  { code: '&a', label: 'أخضر فاتح', hex: '#55ff55' },
  { code: '&2', label: 'أخضر داكن', hex: '#00aa00' },
  { code: '&b', label: 'سماوي', hex: '#55ffff' },
  { code: '&3', label: 'تركواز', hex: '#00aaaa' },
  { code: '&9', label: 'أزرق', hex: '#5555ff' },
  { code: '&1', label: 'أزرق داكن', hex: '#0000aa' },
  { code: '&d', label: 'وردي', hex: '#ff55ff' },
  { code: '&5', label: 'بنفسجي', hex: '#aa00aa' },
  { code: '&f', label: 'أبيض', hex: '#ffffff' },
  { code: '&7', label: 'رمادي', hex: '#aaaaaa' },
  { code: '&8', label: 'رمادي داكن', hex: '#555555' },
  { code: '&0', label: 'أسود', hex: '#222222' },
];

const QUICK_MATERIALS = [
  'DIAMOND',
  'EMERALD',
  'NETHERITE_INGOT',
  'NETHERITE_SWORD',
  'NETHERITE_PICKAXE',
  'NETHERITE_HELMET',
  'NETHERITE_CHESTPLATE',
  'NETHERITE_LEGGINGS',
  'NETHERITE_BOOTS',
  'TOTEM_OF_UNDYING',
  'ENCHANTED_GOLDEN_APPLE',
  'GOLDEN_APPLE',
  'ELYTRA',
  'FIREWORK_ROCKET',
  'ENDER_PEARL',
  'OBSIDIAN',
  'END_CRYSTAL',
  'EXPERIENCE_BOTTLE',
  'BEACON',
  'SHULKER_BOX',
  'COOKED_BEEF',
  'IRON_INGOT',
  'GOLD_INGOT',
];

const MC_CODE_HEX: Record<string, string> = Object.fromEntries(
  COLOR_SWATCHES.map((c) => [c.code.slice(1).toLowerCase(), c.hex])
);

function renderLegacyPreview(raw: string) {
  const tokens = raw.split(/(&[0-9a-flmnokr])/gi);
  let color = '#e2e8f0';
  let bold = false;
  return tokens.map((tok, i) => {
    if (/^&[0-9a-f]$/i.test(tok)) {
      color = MC_CODE_HEX[tok.slice(1).toLowerCase()] ?? '#e2e8f0';
      return null;
    }
    if (tok.toLowerCase() === '&l') {
      bold = true;
      return null;
    }
    if (tok.toLowerCase() === '&r') {
      color = '#e2e8f0';
      bold = false;
      return null;
    }
    if (/^&[k-o]$/i.test(tok)) return null;
    if (!tok) return null;
    return (
      <span key={i} style={{ color, fontWeight: bold ? 800 : 600 }}>
        {tok}
      </span>
    );
  });
}

export function LiveBridgePanel() {
  const [dashboard, setDashboard] = useState<BridgeDashboardSnapshot | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [serverFilter, setServerFilter] = useState<string>('ALL');
  const [selectedUuid, setSelectedUuid] = useState<string>('');
  const [showSetup, setShowSetup] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string>('');

  // Player editor inputs
  const [containerTab, setContainerTab] = useState<'inventory' | 'enderchest'>('inventory');
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [slotMaterial, setSlotMaterial] = useState('DIAMOND');
  const [slotAmount, setSlotAmount] = useState(1);
  const [slotCustomName, setSlotCustomName] = useState('');
  const [tpCoords, setTpCoords] = useState({ world: 'world', x: '0', y: '80', z: '0' });
  const [tpTargetPlayer, setTpTargetPlayer] = useState('');
  const [destServer, setDestServer] = useState('lobby');
  const [ecoAmount, setEcoAmount] = useState('1000');
  const [modReason, setModReason] = useState('مخالفة القوانين');

  // Rank Creator state
  const [rankId, setRankId] = useState('Developer');
  const [rankColor, setRankColor] = useState('&b');
  const [rankWeight, setRankWeight] = useState(4);
  const [rankHomes, setRankHomes] = useState(10);
  const [rankTradeSlots, setRankTradeSlots] = useState(12);
  const [rankCost, setRankCost] = useState(-1);
  const [rankMaterial, setRankMaterial] = useState('AMETHYST_SHARD');
  const [rankStaffTier, setRankStaffTier] = useState<'player' | 'staff' | 'admin'>('staff');
  const [grantName, setGrantName] = useState('');
  const [grantRankId, setGrantRankId] = useState('Developer');

  // Server action inputs
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [targetActionServer, setTargetActionServer] = useState('smp');

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/bridge/dashboard');
      const data = await res.json();
      if (data.dashboard) setDashboard(data.dashboard);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const timer = setInterval(fetchDashboard, 2000);
    return () => clearInterval(timer);
  }, [fetchDashboard]);

  const allPlayers = useMemo(() => {
    if (!dashboard) return [];
    const list: LivePlayerSnapshot[] = [];
    for (const srv of dashboard.servers) {
      if (serverFilter !== 'ALL' && srv.serverId !== serverFilter) continue;
      for (const p of srv.players) list.push(p);
    }
    return list;
  }, [dashboard, serverFilter]);

  const activePlayer = useMemo(() => {
    if (!allPlayers.length) return null;
    return allPlayers.find((p) => p.uuid === selectedUuid) ?? allPlayers[0];
  }, [allPlayers, selectedUuid]);

  useEffect(() => {
    if (activePlayer && !selectedUuid) {
      setSelectedUuid(activePlayer.uuid);
      setTpCoords({
        world: activePlayer.world,
        x: String(activePlayer.x),
        y: String(activePlayer.y),
        z: String(activePlayer.z),
      });
    }
  }, [activePlayer, selectedUuid]);

  const syncEndpoint =
    typeof window !== 'undefined' ? `${window.location.origin}/api/bridge/sync` : '/api/bridge/sync';

  const copyText = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setNotice({ ok: false, text: 'تعذر النسخ التلقائي — انسخ النص يدوياً.' });
    }
  };

  const sendCommand = async (
    targetServer: string,
    type: string,
    payload: Record<string, string | number | boolean>,
    okMsg: string
  ) => {
    try {
      const res = await fetch('/api/bridge/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetServer, type, payload }),
      });
      const data = await res.json();
      if (data.dashboard) setDashboard(data.dashboard);
      if (data.ok) {
        setNotice({ ok: true, text: okMsg });
      } else {
        setNotice({ ok: false, text: data.error ?? 'فشل إرسال الأمر' });
      }
    } catch {
      setNotice({ ok: false, text: 'تعذر التواصل مع الخادم.' });
    }
  };

  const handleSetRank = async (name: string, uuid: string | undefined, rId: string) => {
    try {
      const res = await fetch('/api/bridge/ranks/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, uuid, rankId: rId }),
      });
      const data = await res.json();
      if (data.dashboard) setDashboard(data.dashboard);
      setNotice(
        data.ok
          ? { ok: true, text: `تم تعيين رتبة ${rId} للاعب ${name} ومزامنتها عبر كل السيرفرات!` }
          : { ok: false, text: data.error ?? 'خطأ' }
      );
    } catch {
      setNotice({ ok: false, text: 'فشل تحديث الرتبة.' });
    }
  };

  const handleCreateRank = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = rankId.trim().replace(/[^A-Za-z0-9_-]/g, '');
    if (clean.length < 2) {
      setNotice({ ok: false, text: 'اكتب اسم رتبة إنجليزي من حرفين على الأقل.' });
      return;
    }
    try {
      const res = await fetch('/api/bridge/ranks/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: clean,
          weight: rankWeight,
          displayName: `${rankColor}${clean}`,
          pillPrefix: `${rankColor}▌&l ${clean.toUpperCase()} ${rankColor}▐ `,
          tabColor: rankColor,
          material: rankMaterial,
          homesLimit: rankHomes,
          tradeSlots: rankTradeSlots,
          upgradeCost: rankCost,
          isStaff: rankStaffTier !== 'player',
          isAdmin: rankStaffTier === 'admin',
        }),
      });
      const data = await res.json();
      if (data.dashboard) setDashboard(data.dashboard);
      setNotice(
        data.ok
          ? { ok: true, text: `تم إنشاء/تحديث رتبة ${clean} ومزامنتها مع SMP واللوبي!` }
          : { ok: false, text: data.error ?? 'تعذر إنشاء الرتبة' }
      );
    } catch {
      setNotice({ ok: false, text: 'تعذر إنشاء الرتبة.' });
    }
  };

  if (!dashboard) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-cyan-300">
        جاري تحميل لوحة التحكم المباشرة للسيرفرات...
      </div>
    );
  }

  const slotMap = new Map<number, LiveItemSlot>();
  if (activePlayer) {
    const src = containerTab === 'inventory' ? activePlayer.inventory : activePlayer.enderChest;
    for (const item of src) slotMap.set(item.slot, item);
  }

  return (
    <div className="space-y-5">
      {/* Top Bar: Connected Servers & Setup */}
      <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-l from-slate-900 via-slate-900 to-cyan-950/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black text-cyan-300">
              <Globe className="h-5 w-5" />
              <span>لوحة إدارة السيرفرات الحقيقية المباشرة (Live Web Bridge)</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              تحكم كامل باللاعبين، نقلهم بين السيرفرات، تعديل حقائبهم و EnderChest، وتعديل الرتب لحظياً من الموقع.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSetup((v) => !v)}
            className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
          >
            <KeyRound className="h-4 w-4" />
            <span>{showSetup ? 'إخفاء إعدادات ربط السيرفر' : 'كيفية ربط سيرفر SMP واللوبي بالموقع'}</span>
          </button>
        </div>

        {/* Ephemeral Serverless Warning (Vercel without KV) */}
        {dashboard.storageMode === 'ephemeral' && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/35 p-3 text-xs leading-relaxed text-rose-200">
            <span className="font-black text-rose-300">تنبيه مهم لحفظ بيانات السيرفرات على Vercel:</span>{' '}
            افتح مشروعك في Vercel ← تبويب <span className="font-bold text-white">Storage</span> ← اضغط{' '}
            <span className="font-bold text-white">Create Database</span> ← اختر{' '}
            <span className="font-bold text-white">Redis (Upstash)</span> المجاني واربطه بالمشروع، ثم اضغط{' '}
            <span className="font-bold text-white">Redeploy</span> حتى تظهر السيرفرات المتصلة بشكل دائم.
          </div>
        )}

        {/* Server Status Strip */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {dashboard.servers.length === 0 ? (
            <div className="col-span-full rounded-xl border border-dashed border-slate-700 bg-slate-950/70 p-4 text-center text-xs text-slate-400">
              لا يوجد سيرفر ماينكرافت متصل حالياً. اضغط على <span className="font-bold text-amber-300">كيفية ربط سيرفر SMP واللوبي بالموقع</span> وانسخ كود الربط إلى <span className="font-mono text-cyan-300">config.yml</span> لتبدأ الإدارة المباشرة فوراً.
            </div>
          ) : (
            dashboard.servers.map((srv) => (
              <div
                key={srv.serverId}
                className={`rounded-xl border p-3 ${
                  srv.connected
                    ? 'border-emerald-500/40 bg-emerald-950/20'
                    : 'border-rose-500/30 bg-rose-950/15 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-black text-white uppercase">{srv.serverId}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      srv.connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {srv.connected ? 'متصل الآن' : `منقطع (${srv.secondsAgo}ث)`}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] text-slate-300">
                  <div>
                    اللاعبون: <span className="font-bold text-cyan-300">{srv.onlineCount}</span>
                  </div>
                  <div>
                    TPS: <span className="font-bold text-emerald-300">{srv.tps}</span>
                  </div>
                  <div>
                    RAM: <span className="font-bold text-amber-300">{srv.ramUsedMb}MB</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Setup Connection Drawer */}
        {showSetup && (
          <div className="mt-4 space-y-3 rounded-xl border border-amber-400/30 bg-slate-950/90 p-4 text-xs">
            <div className="font-bold text-amber-300">
              خطوات ربط سيرفر ماينكرافت بالموقع (بدون فتح بورتات — والموقع مفتوح لأي شخص يملك الرابط بدون تسجيل دخول):
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="mb-1 text-[11px] text-slate-400">رابط الجسر (Bridge URL)</div>
                <div className="flex items-center gap-2">
                  <code dir="ltr" className="flex-1 truncate text-left font-mono text-[11px] text-cyan-300">{syncEndpoint}</code>
                  <button
                    type="button"
                    onClick={() => copyText('url', syncEndpoint)}
                    className="rounded bg-slate-800 px-2 py-1 text-[11px] font-bold text-white hover:bg-slate-700"
                  >
                    {copiedKey === 'url' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="mb-1 text-[11px] text-slate-400">رمز الربط (Bridge Token)</div>
                <div className="flex items-center gap-2">
                  <code dir="ltr" className="flex-1 truncate text-left font-mono text-[11px] text-amber-300">{dashboard.secret}</code>
                  <button
                    type="button"
                    onClick={() => copyText('secret', dashboard.secret)}
                    className="rounded bg-slate-800 px-2 py-1 text-[11px] font-bold text-white hover:bg-slate-700"
                  >
                    {copiedKey === 'secret' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/bridge/token/regenerate', { method: 'POST' });
                      const d = await res.json();
                      if (d.dashboard) setDashboard(d.dashboard);
                      setNotice({ ok: true, text: 'تم تغيير رمز الربط بنجاح. حدّثه في config.yml السيرفرات.' });
                    }}
                    title="توليد رمز جديد"
                    className="rounded bg-rose-900/50 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-800/70"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5 rounded-lg border border-emerald-500/30 bg-slate-900/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300">1) لسيرفر SMP — ضعه في:</span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'smp-yaml',
                        `web-bridge:\n  enabled: true\n  url: "${syncEndpoint}"\n  server-id: "smp"\n  secret: "${dashboard.secret}"\n  sync-interval-ticks: 40`
                      )
                    }
                    className="flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-600"
                  >
                    {copiedKey === 'smp-yaml' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey === 'smp-yaml' ? 'تم النسخ' : 'نسخ كود SMP'}</span>
                  </button>
                </div>
                <div dir="ltr" className="text-left font-mono text-[11px] text-slate-300">
                  plugins/UltimateSMPCore/config.yml
                </div>
                <pre
                  dir="ltr"
                  className="overflow-x-auto rounded border border-slate-800 bg-slate-950 p-2.5 text-left font-mono text-[11px] text-emerald-300"
                >{`web-bridge:
  enabled: true
  url: "${syncEndpoint}"
  server-id: "smp"
  secret: "${dashboard.secret}"
  sync-interval-ticks: 40`}</pre>
              </div>

              <div className="space-y-1.5 rounded-lg border border-cyan-500/30 bg-slate-900/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cyan-300">2) لسيرفر اللوبي — ضعه في:</span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'lobby-yaml',
                        `web-bridge:\n  enabled: true\n  url: "${syncEndpoint}"\n  server-id: "lobby"\n  secret: "${dashboard.secret}"\n  sync-interval-ticks: 40`
                      )
                    }
                    className="flex items-center gap-1 rounded bg-cyan-700 px-2 py-1 text-[11px] font-bold text-white hover:bg-cyan-600"
                  >
                    {copiedKey === 'lobby-yaml' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey === 'lobby-yaml' ? 'تم النسخ' : 'نسخ كود اللوبي'}</span>
                  </button>
                </div>
                <div dir="ltr" className="text-left font-mono text-[11px] text-slate-300">
                  plugins/NetworkRanks/config.yml
                </div>
                <pre
                  dir="ltr"
                  className="overflow-x-auto rounded border border-slate-800 bg-slate-950 p-2.5 text-left font-mono text-[11px] text-cyan-300"
                >{`web-bridge:
  enabled: true
  url: "${syncEndpoint}"
  server-id: "lobby"
  secret: "${dashboard.secret}"
  sync-interval-ticks: 40`}</pre>
              </div>
            </div>
          </div>
        )}
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${
            notice.ok
              ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300'
              : 'border-rose-500/40 bg-rose-950/50 text-rose-300'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Main Split: Live Players Inspector + Rank Creator & Global Controls */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left/Right Main Column: Players + Inventory + Teleport */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <Users className="h-4 w-4 text-cyan-400" />
                <span>اللاعبون المتصلون ({allPlayers.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', ...dashboard.servers.map((s) => s.serverId)].map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setServerFilter(sid)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      serverFilter === sid
                        ? 'bg-cyan-600 text-white'
                        : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {sid === 'ALL' ? 'الكل' : sid.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {allPlayers.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center text-xs text-slate-400">
                لا يوجد لاعبون متصلون في السيرفرات المربوطة حالياً. بمجرد دخول أي لاعب سيظهر هنا مع حقيبته وإحداثياته ورتبته لحظياً.
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {allPlayers.map((p) => {
                  const selected = activePlayer?.uuid === p.uuid && activePlayer?.serverId === p.serverId;
                  return (
                    <button
                      key={`${p.serverId}:${p.uuid}`}
                      type="button"
                      onClick={() => {
                        setSelectedUuid(p.uuid);
                        setTpCoords({
                          world: p.world,
                          x: String(p.x),
                          y: String(p.y),
                          z: String(p.z),
                        });
                        setEditingSlot(null);
                      }}
                      className={`flex items-center justify-between rounded-xl border p-3 text-right transition ${
                        selected
                          ? 'border-cyan-400 bg-cyan-950/40'
                          : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                          <span>{p.name}</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                            {p.serverId}
                          </span>
                          {p.isOp && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                              OP
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          الرتبة: <span className="font-bold text-emerald-300">{p.rankId}</span> •{' '}
                          {p.world} ({p.x}, {p.y}, {p.z})
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">{p.ping}ms</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Player Deep Control */}
            {activePlayer && (
              <div className="space-y-4 border-t border-slate-800 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-cyan-200">
                      التحكم الكامل بـ {activePlayer.name} ({activePlayer.serverId.toUpperCase()})
                    </div>
                    <div className="text-[11px] text-slate-400">
                      HP: {activePlayer.health} • Food: {activePlayer.food} • GM: {activePlayer.gameMode} • الرصيد: ${activePlayer.balance.toLocaleString()}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={activePlayer.rankId}
                      onChange={(e) => handleSetRank(activePlayer.name, activePlayer.uuid, e.target.value)}
                      className="rounded-lg border border-cyan-500/40 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-cyan-200"
                    >
                      {dashboard.ranks.map((r) => (
                        <option key={r.id} value={r.id}>
                          رتبة: {r.id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* GameMode & Quick Actions */}
                <div className="flex flex-wrap gap-1.5">
                  {(['SURVIVAL', 'CREATIVE', 'ADVENTURE', 'SPECTATOR'] as const).map((gm) => (
                    <button
                      key={gm}
                      type="button"
                      onClick={() =>
                        sendCommand(
                          activePlayer.serverId,
                          'GAMEMODE',
                          { player: activePlayer.name, playerUuid: activePlayer.uuid, gameMode: gm },
                          `تم تغيير وضع ${activePlayer.name} إلى ${gm}`
                        )
                      }
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        activePlayer.gameMode === gm
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Gamepad2 className="h-3 w-3" />
                      <span>{gm}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        activePlayer.serverId,
                        'MODERATE',
                        { player: activePlayer.name, action: 'heal' },
                        `تم شفاء ${activePlayer.name}`
                      )
                    }
                    className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300"
                  >
                    شفاء (Heal)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        activePlayer.serverId,
                        'MODERATE',
                        { player: activePlayer.name, action: 'feed' },
                        `تم إشباع ${activePlayer.name}`
                      )
                    }
                    className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-2.5 py-1 text-[11px] font-bold text-amber-300"
                  >
                    إشباع (Feed)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        activePlayer.serverId,
                        'MODERATE',
                        { player: activePlayer.name, action: activePlayer.frozen ? 'unfreeze' : 'freeze' },
                        activePlayer.frozen ? `تم فك تجميد ${activePlayer.name}` : `تم تجميد ${activePlayer.name}`
                      )
                    }
                    className="flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-950/40 px-2.5 py-1 text-[11px] font-bold text-sky-300"
                  >
                    <Snowflake className="h-3 w-3" />
                    <span>{activePlayer.frozen ? 'فك التجميد' : 'تجميد'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        activePlayer.serverId,
                        'MODERATE',
                        { player: activePlayer.name, action: activePlayer.vanished ? 'unvanish' : 'vanish' },
                        activePlayer.vanished ? `تم إظهار ${activePlayer.name}` : `تم إخفاء ${activePlayer.name}`
                      )
                    }
                    className="rounded-lg border border-purple-500/40 bg-purple-950/40 px-2.5 py-1 text-[11px] font-bold text-purple-300"
                  >
                    {activePlayer.vanished ? 'إلغاء الاختفاء' : 'اختفاء (Vanish)'}
                  </button>
                </div>

                {/* Teleport & Server Transfer */}
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                      <Send className="h-3.5 w-3.5" />
                      <span>نقل اللاعب بين السيرفرات أو للاعب آخر</span>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={destServer}
                        onChange={(e) => setDestServer(e.target.value)}
                        placeholder="اسم السيرفر (smp أو lobby)"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          sendCommand(
                            activePlayer.serverId,
                            'SEND_SERVER',
                            { player: activePlayer.name, server: destServer.trim() },
                            `جاري نقل ${activePlayer.name} إلى سيرفر ${destServer}`
                          )
                        }
                        className="rounded-lg bg-cyan-600 px-3 py-1 text-xs font-bold text-white hover:bg-cyan-500"
                      >
                        نقل للسيرفر
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <select
                        value={tpTargetPlayer}
                        onChange={(e) => setTpTargetPlayer(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                      >
                        <option value="">اختر لاعب للنقل إليه...</option>
                        {allPlayers
                          .filter((other) => other.name !== activePlayer.name && other.serverId === activePlayer.serverId)
                          .map((other) => (
                            <option key={other.uuid} value={other.name}>
                              {other.name} ({other.world})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!tpTargetPlayer}
                        onClick={() =>
                          sendCommand(
                            activePlayer.serverId,
                            'TELEPORT_PLAYER',
                            { player: activePlayer.name, target: tpTargetPlayer },
                            `تم نقل ${activePlayer.name} إلى ${tpTargetPlayer}`
                          )
                        }
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-40"
                      >
                        TP للاعب
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>نقل إلى إحداثيات محددة</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      <input
                        type="text"
                        value={tpCoords.world}
                        onChange={(e) => setTpCoords((c) => ({ ...c, world: e.target.value }))}
                        placeholder="world"
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white"
                      />
                      <input
                        type="number"
                        value={tpCoords.x}
                        onChange={(e) => setTpCoords((c) => ({ ...c, x: e.target.value }))}
                        placeholder="X"
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white"
                      />
                      <input
                        type="number"
                        value={tpCoords.y}
                        onChange={(e) => setTpCoords((c) => ({ ...c, y: e.target.value }))}
                        placeholder="Y"
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white"
                      />
                      <input
                        type="number"
                        value={tpCoords.z}
                        onChange={(e) => setTpCoords((c) => ({ ...c, z: e.target.value }))}
                        placeholder="Z"
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        sendCommand(
                          activePlayer.serverId,
                          'TELEPORT_COORDS',
                          {
                            player: activePlayer.name,
                            world: tpCoords.world,
                            x: Number(tpCoords.x) || 0,
                            y: Number(tpCoords.y) || 80,
                            z: Number(tpCoords.z) || 0,
                          },
                          `تم نقل ${activePlayer.name} إلى الإحداثيات`
                        )
                      }
                      className="w-full rounded-lg bg-amber-600 py-1 text-xs font-bold text-white hover:bg-amber-500"
                    >
                      نقل إلى الإحداثيات
                    </button>
                  </div>
                </div>

                {/* Economy & Kick/Ban */}
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2">
                    <div className="text-xs font-bold text-emerald-300">تعديل الرصيد (Economy)</div>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={ecoAmount}
                        onChange={(e) => setEcoAmount(e.target.value)}
                        className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                      />
                      {(['give', 'take', 'set'] as const).map((act) => (
                        <button
                          key={act}
                          type="button"
                          onClick={() =>
                            sendCommand(
                              activePlayer.serverId,
                              'ECONOMY',
                              { player: activePlayer.name, action: act, amount: Number(ecoAmount) || 0 },
                              `تم تنفيذ (${act}) بمبلغ ${ecoAmount} على ${activePlayer.name}`
                            )
                          }
                          className="flex-1 rounded bg-slate-800 py-1 text-[11px] font-bold text-emerald-300 hover:bg-slate-700"
                        >
                          {act === 'give' ? 'إضافة' : act === 'take' ? 'خصم' : 'تعيين'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2">
                    <div className="text-xs font-bold text-rose-300">طرد / حظر مباشر</div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={modReason}
                        onChange={(e) => setModReason(e.target.value)}
                        placeholder="السبب..."
                        className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          sendCommand(
                            activePlayer.serverId,
                            'MODERATE',
                            { player: activePlayer.name, action: 'kick', reason: modReason },
                            `تم طرد ${activePlayer.name}`
                          )
                        }
                        className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Kick
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          sendCommand(
                            activePlayer.serverId,
                            'MODERATE',
                            { player: activePlayer.name, action: 'ban', reason: modReason },
                            `تم حظر ${activePlayer.name}`
                          )
                        }
                        className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Ban
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Inventory & EnderChest Viewer + Editor */}
                <div className="rounded-xl border border-cyan-500/25 bg-slate-950/90 p-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Backpack className="h-4 w-4 text-cyan-400" />
                      <span className="text-xs font-black text-white">عرض وتعديل الحقيبة و EnderChest</span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setContainerTab('inventory');
                          setEditingSlot(null);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          containerTab === 'inventory' ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        الحقيبة (41 خانة)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setContainerTab('enderchest');
                          setEditingSlot(null);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          containerTab === 'enderchest' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        EnderChest (27 خانة)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          sendCommand(
                            activePlayer.serverId,
                            'INV_CLEAR_ALL',
                            { player: activePlayer.name, container: containerTab },
                            `تم تفريغ ${containerTab === 'inventory' ? 'الحقيبة' : 'الإندر شيست'} لـ ${activePlayer.name}`
                          )
                        }
                        className="flex items-center gap-1 rounded-lg bg-rose-700/80 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-600"
                      >
                        <Eraser className="h-3 w-3" />
                        <span>تفريغ الكل</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Grid */}
                  <div className="grid grid-cols-9 gap-1.5">
                    {Array.from({ length: containerTab === 'inventory' ? 41 : 27 }).map((_, idx) => {
                      const item = slotMap.get(idx);
                      const isSel = editingSlot === idx;
                      const slotLabel =
                        containerTab === 'inventory' && idx >= 36 && idx <= 39
                          ? ['حذاء', 'بنطال', 'درع', 'خوذة'][idx - 36]
                          : containerTab === 'inventory' && idx === 40
                            ? 'يد 2'
                            : String(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setEditingSlot(idx);
                            setSlotMaterial(item?.material ?? 'DIAMOND');
                            setSlotAmount(item?.amount ?? 1);
                            setSlotCustomName(item?.displayName ?? '');
                          }}
                          title={item ? `${item.material} x${item.amount}` : `خانة فارغة #${idx}`}
                          className={`relative flex h-11 flex-col items-center justify-center rounded-lg border text-[10px] transition ${
                            isSel
                              ? 'border-amber-400 bg-amber-950/50'
                              : item
                                ? 'border-slate-700 bg-slate-900 hover:border-cyan-400'
                                : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-600'
                          }`}
                        >
                          <span className="absolute top-0.5 right-1 text-[8px] text-slate-500">{slotLabel}</span>
                          {item ? (
                            <>
                              <MaterialIcon material={item.material} className="h-5 w-5" />
                              <span className="font-mono text-[9px] font-bold text-cyan-300">x{item.amount}</span>
                            </>
                          ) : (
                            <span className="text-[9px] text-slate-700">—</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Slot Editor */}
                  {editingSlot !== null && (
                    <div className="rounded-lg border border-amber-500/40 bg-slate-900 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                        <span>تعديل الخانة #{editingSlot}</span>
                        <button
                          type="button"
                          onClick={() => setEditingSlot(null)}
                          className="text-slate-400 hover:text-white"
                        >
                          إغلاق
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-4">
                        <select
                          value={slotMaterial}
                          onChange={(e) => setSlotMaterial(e.target.value)}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                        >
                          {QUICK_MATERIALS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={slotMaterial}
                          onChange={(e) => setSlotMaterial(e.target.value.toUpperCase())}
                          placeholder="اسم أي مادة (Material)"
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-cyan-200"
                        />
                        <input
                          type="number"
                          min={1}
                          max={64}
                          value={slotAmount}
                          onChange={(e) => setSlotAmount(Math.max(1, Math.min(64, Number(e.target.value) || 1)))}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={slotCustomName}
                          onChange={(e) => setSlotCustomName(e.target.value)}
                          placeholder="اسم مخصص (اختياري)"
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            sendCommand(
                              activePlayer.serverId,
                              'INV_SET_SLOT',
                              {
                                player: activePlayer.name,
                                container: containerTab,
                                slot: editingSlot,
                                material: slotMaterial,
                                amount: slotAmount,
                                displayName: slotCustomName,
                              },
                              `تم وضع ${slotMaterial} x${slotAmount} في الخانة #${editingSlot}`
                            )
                          }
                          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                          <span>حفظ الغرض في الخانة</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            sendCommand(
                              activePlayer.serverId,
                              'INV_CLEAR_SLOT',
                              { player: activePlayer.name, container: containerTab, slot: editingSlot },
                              `تم مسح الخانة #${editingSlot}`
                            )
                          }
                          className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                        >
                          حذف الخانة
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Second Column: Rank Creator + Cross-Server Ranks + Server Controls */}
        <div className="space-y-4 lg:col-span-5">
          {/* Custom Rank Creator (Web + Syncs Everywhere) */}
          <form onSubmit={handleCreateRank} className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-emerald-300">
                <Wand2 className="h-4 w-4" />
                <span>إنشاء رتبة جديدة (تُزامَن مع SMP واللوبي)</span>
              </div>
            </div>

            {/* Live Colored Preview */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-center text-xs">
              <div className="mb-1 text-[10px] text-slate-500">معاينة شكل الرتبة في الشات والتاب:</div>
              <div className="font-mono">
                {renderLegacyPreview(`${rankColor}▌&l ${(rankId || 'RANK').toUpperCase()} ${rankColor}▐ ${rankColor}Abdulrahman`)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">اسم الرتبة (بالإنجليزي)</label>
                <input
                  type="text"
                  value={rankId}
                  onChange={(e) => setRankId(e.target.value)}
                  placeholder="Developer"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">أيقونة الرتبة</label>
                <select
                  value={rankMaterial}
                  onChange={(e) => setRankMaterial(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-white"
                >
                  {['AMETHYST_SHARD', 'DIAMOND', 'EMERALD', 'NETHERITE_INGOT', 'COMMAND_BLOCK', 'NETHER_STAR', 'GOLD_INGOT', 'REDSTONE_BLOCK'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bottom Clickable Colors */}
            <div>
              <div className="mb-1.5 flex items-center gap-1 text-[11px] text-slate-400">
                <Palette className="h-3.5 w-3.5 text-cyan-400" />
                <span>اختر لون النص والرتبة:</span>
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.code}
                    type="button"
                    title={`${sw.label} (${sw.code})`}
                    onClick={() => setRankColor(sw.code)}
                    style={{ backgroundColor: sw.hex }}
                    className={`h-7 rounded-md border-2 transition ${
                      rankColor === sw.code ? 'scale-105 border-white shadow-lg' : 'border-slate-900 opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">الأولوية</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={rankWeight}
                  onChange={(e) => setRankWeight(Number(e.target.value) || 2)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">حد المنازل</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={rankHomes}
                  onChange={(e) => setRankHomes(Number(e.target.value) || 5)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">خانات المقايضة</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={rankTradeSlots}
                  onChange={(e) => setRankTradeSlots(Number(e.target.value) || 6)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">مستوى الصلاحيات</label>
                <select
                  value={rankStaffTier}
                  onChange={(e) => setRankStaffTier(e.target.value as 'player' | 'staff' | 'admin')}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-white"
                >
                  <option value="player">لاعب عادي</option>
                  <option value="staff">إداري (Admin/Staff)</option>
                  <option value="admin">أونر / مطور (Owner)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">سعر الشراء (-1 = خاصة)</label>
                <input
                  type="number"
                  value={rankCost}
                  onChange={(e) => setRankCost(Number(e.target.value))}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              <span>حفظ ونشر الرتبة في كل السيرفرات</span>
            </button>
          </form>

          {/* Network Ranks & Quick Grant */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-amber-300">
                <Crown className="h-4 w-4" />
                <span>الرتب النشطة بالشبكة ({dashboard.ranks.length})</span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/bridge/ranks/reset-all', { method: 'POST' });
                  const d = await res.json();
                  if (d.dashboard) setDashboard(d.dashboard);
                  setNotice({ ok: true, text: 'تم تصفير رتب جميع اللاعبين عبر اللوبي و SMP!' });
                }}
                className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-900/60"
              >
                تصفير كل الرتب
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {dashboard.ranks.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs"
                >
                  <span>{renderLegacyPreview(r.pillPrefix || r.displayName)}</span>
                  <span className="text-[10px] text-slate-400">({r.weight})</span>
                  {r.id.toLowerCase() !== 'member' && (
                    <button
                      type="button"
                      title="حذف الرتبة"
                      onClick={async () => {
                        const res = await fetch('/api/bridge/ranks/delete', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ id: r.id }),
                        });
                        const d = await res.json();
                        if (d.dashboard) setDashboard(d.dashboard);
                        setNotice({ ok: true, text: `تم حذف رتبة ${r.id} من كل السيرفرات.` });
                      }}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Grant Rank by Name */}
            <div className="flex gap-1.5 border-t border-slate-800 pt-2.5">
              <input
                type="text"
                value={grantName}
                onChange={(e) => setGrantName(e.target.value)}
                placeholder="اسم اللاعب (حتى لو أوفلاين)"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white"
              />
              <select
                value={grantRankId}
                onChange={(e) => setGrantRankId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-cyan-200"
              >
                {dashboard.ranks.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleSetRank(grantName, undefined, grantRankId)}
                className="rounded-lg bg-cyan-600 px-3 py-1 text-xs font-bold text-white hover:bg-cyan-500"
              >
                منح
              </button>
            </div>
          </div>

          {/* Global Server Controls */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-cyan-300">
                <Shield className="h-4 w-4" />
                <span>أوامر السيرفر الفورية</span>
              </div>
              <select
                value={targetActionServer}
                onChange={(e) => setTargetActionServer(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-cyan-200"
              >
                <option value="smp">SMP</option>
                <option value="lobby">Lobby</option>
                <option value="ALL">كل السيرفرات</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  sendCommand(targetActionServer, 'SERVER_ACTION', { action: 'clearlag_now' }, 'تم تنظيف الأرض (ClearLag)')
                }
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 py-1.5 font-bold text-amber-300 hover:bg-slate-800"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>ClearLag الآن</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  sendCommand(targetActionServer, 'SERVER_ACTION', { action: 'weather_clear' }, 'تم تصفية الطقس')
                }
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 py-1.5 font-bold text-sky-300 hover:bg-slate-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>تصفية الطقس</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  sendCommand(targetActionServer, 'SERVER_ACTION', { action: 'time_day' }, 'تم تحويل الوقت للنهار')
                }
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 py-1.5 font-bold text-yellow-300 hover:bg-slate-800"
              >
                <Sun className="h-3.5 w-3.5" />
                <span>تعيين النهار</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  sendCommand(targetActionServer, 'SERVER_ACTION', { action: 'reload' }, 'تم إعادة تحميل ملفات الإضافة')
                }
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 py-1.5 font-bold text-emerald-300 hover:bg-slate-800"
              >
                <Hammer className="h-3.5 w-3.5" />
                <span>Reload الإضافة</span>
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="إعلان عام في شات السيرفر..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!broadcastMsg.trim()) return;
                  sendCommand(
                    targetActionServer,
                    'SERVER_ACTION',
                    { action: 'broadcast', message: broadcastMsg.trim() },
                    'تم إرسال الإعلان للجميع'
                  );
                  setBroadcastMsg('');
                }}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
              >
                إعلان
              </button>
            </div>
          </div>

          {/* Live Bridge Logs */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-300">
              <Activity className="h-4 w-4 text-cyan-400" />
              <span>سجل عمليات الجسر المباشر</span>
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto text-[11px]">
              {dashboard.logs.length === 0 ? (
                <div className="text-slate-500">لا توجد عمليات مسجلة بعد.</div>
              ) : (
                dashboard.logs.map((l) => (
                  <div key={l.id} className="rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                    <span className="font-mono text-[10px] text-cyan-400">[{l.serverId}]</span>{' '}
                    <span className="text-slate-200">{l.message}</span>
                    <span className="float-left text-[10px] text-slate-500">{l.timestamp}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
