import { useState } from 'react';
import {
  RANKS,
  SERVER_CONFIG,
  SHOP_CATEGORIES,
  SPAWNER_DROP_MAP,
  findShopItemByMaterial,
  formatMoney,
} from './pluginData';
import type { PlayerProfile, RankId, ServerStateSnapshot } from './types';
import { MaterialIcon } from './MaterialIcon';
import type { GuiTab } from './MainMenuChest';

interface ModulePanelsProps {
  tab: GuiTab;
  state: ServerStateSnapshot;
  player: PlayerProfile;
  onAction: (path: string, body: Record<string, unknown>) => Promise<void>;
}

export function ModulePanels({ tab, state, player, onAction }: ModulePanelsProps) {
  const [shopCatId, setShopCatId] = useState(SHOP_CATEGORIES[0].id);
  const [ahSearch, setAhSearch] = useState('');
  const [ahItemId, setAhItemId] = useState('');
  const [ahPrice, setAhPrice] = useState('500');
  const [bountyTarget, setBountyTarget] = useState(
    state.players.find((p) => p.uuid !== player.uuid)?.uuid ?? player.uuid,
  );
  const [bountyAmount, setBountyAmount] = useState('1000');
  const [teamName, setTeamName] = useState('');
  const [teamInviteTarget, setTeamInviteTarget] = useState(
    state.players.find((p) => p.uuid !== player.uuid)?.uuid ?? '',
  );
  const [teamChatMsg, setTeamChatMsg] = useState('');
  const [homeName, setHomeName] = useState('');
  const [payTarget, setPayTarget] = useState(
    state.players.find((p) => p.uuid !== player.uuid)?.uuid ?? '',
  );
  const [payAmount, setPayAmount] = useState('500');
  const [tpaTarget, setTpaTarget] = useState(
    state.players.find((p) => p.uuid !== player.uuid)?.uuid ?? '',
  );
  const [ecoTarget, setEcoTarget] = useState(player.uuid);
  const [ecoAmount, setEcoAmount] = useState('10k');
  const [inspectUuid, setInspectUuid] = useState(
    state.players.find((p) => p.uuid !== player.uuid)?.uuid ?? player.uuid,
  );
  const [clearLagDuration, setClearLagDuration] = useState('15m');
  const [anvilModal, setAnvilModal] = useState<null | 'kick' | 'ban' | 'clearlag'>(null);
  const [anvilTargetName, setAnvilTargetName] = useState('');
  const [anvilReason, setAnvilReason] = useState('مخالفة القوانين');
  const [inspectContainer, setInspectContainer] = useState<'inv' | 'ec'>('inv');

  if (tab === 'shop') {
    const activeCat = SHOP_CATEGORIES.find((c) => c.id === shopCatId) ?? SHOP_CATEGORIES[0];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {SHOP_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setShopCatId(cat.id)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                cat.id === activeCat.id
                  ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <MaterialIcon material={cat.icon} className="h-4 w-4" />
              <span>{cat.name}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {activeCat.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-lg border border-slate-700/80 bg-slate-950/70 p-3"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900">
                  <MaterialIcon material={item.material} className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-100">{item.name}</div>
                  <div className="text-[11px] text-slate-400">
                    شراء: <span className="text-emerald-400">{formatMoney(item.buyPrice)}</span>
                    {item.sellPrice > 0 && (
                      <>
                        {' '}
                        | بيع: <span className="text-amber-300">{formatMoney(item.sellPrice)}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex gap-1.5">
                {[1, 16, 64].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() =>
                      onAction('/api/shop/buy', {
                        playerUuid: player.uuid,
                        material: item.id,
                        quantity: qty,
                      })
                    }
                    className="flex-1 rounded border border-cyan-600/40 bg-cyan-950/50 py-1 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/70"
                  >
                    شراء {qty}x
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'sell') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-950/20 p-3">
          <div>
            <div className="text-sm font-bold text-amber-300">البيع السريع (/sell)</div>
            <div className="text-xs text-slate-400">
              بع جميع الأغراض القابلة للبيع من حقيبتك دفعة واحدة أو غرضاً بغرض
            </div>
          </div>
          <button
            type="button"
            onClick={() => onAction('/api/sell/all', { playerUuid: player.uuid })}
            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            بيع الكل فوراً
          </button>
        </div>

        {player.inventory.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
            حقيبتك فارغة حالياً. يمكنك الشراء من المتجر أو جمع غنائم السبونرات.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {player.inventory.map((slot) => {
              const priceInfo = findShopItemByMaterial(slot.material);
              const canSell = slot.material !== 'SPAWNER' && priceInfo && priceInfo.sellPrice > 0;
              const totalVal = canSell ? priceInfo.sellPrice * slot.amount : 0;
              return (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/70 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <MaterialIcon material={slot.material} className="h-6 w-6" />
                    <div>
                      <div className="text-sm font-bold text-slate-100">
                        {slot.name} <span className="text-cyan-300">x{slot.amount}</span>
                      </div>
                      <div className="text-xs text-slate-400">
                        {canSell ? `القيمة: ${formatMoney(totalVal)}` : 'غير قابل للبيع في المتجر'}
                      </div>
                    </div>
                  </div>
                  {canSell && (
                    <button
                      type="button"
                      onClick={() =>
                        onAction('/api/sell/slot', {
                          playerUuid: player.uuid,
                          itemId: slot.id,
                          sellAll: false,
                        })
                      }
                      className="rounded border border-emerald-500/40 bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/70"
                    >
                      بيع
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (tab === 'auction') {
    const filtered = state.auctions.filter((l) => {
      if (!ahSearch.trim()) return true;
      const q = ahSearch.toLowerCase();
      return (
        l.item.name.toLowerCase().includes(q) ||
        l.item.material.toLowerCase().includes(q) ||
        l.sellerName.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-4">
        <div className="grid gap-3 rounded-lg border border-slate-700 bg-slate-950/70 p-3 sm:grid-cols-3">
          <select
            value={ahItemId || player.inventory[0]?.id || ''}
            onChange={(e) => setAhItemId(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            {player.inventory.length === 0 && <option value="">لا توجد أغراض بالحقيبة</option>}
            {player.inventory.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} (x{i.amount})
              </option>
            ))}
          </select>
          <input
            type="text"
            value={ahPrice}
            onChange={(e) => setAhPrice(e.target.value)}
            placeholder="السعر (مثال: 5k)"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          />
          <button
            type="button"
            onClick={() =>
              onAction('/api/auction/list', {
                playerUuid: player.uuid,
                itemId: ahItemId || player.inventory[0]?.id,
                price: ahPrice,
              })
            }
            className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500"
          >
            عرض في المزاد (/ah sell)
          </button>
        </div>

        <input
          type="text"
          value={ahSearch}
          onChange={(e) => setAhSearch(e.target.value)}
          placeholder="ابحث عن غرض أو اسم البائع..."
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
        />

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filtered.map((listing) => {
            const isOwn = listing.sellerUuid === player.uuid;
            return (
              <div
                key={listing.id}
                className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/80 p-3"
              >
                <div className="flex items-center gap-2.5">
                  <MaterialIcon material={listing.item.material} className="h-6 w-6" />
                  <div>
                    <div className="text-sm font-bold text-slate-100">
                      {listing.item.name} <span className="text-cyan-300">x{listing.item.amount}</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      البائع: <span className="text-slate-200">{listing.sellerName}</span> | السعر:{' '}
                      <span className="text-emerald-400">{formatMoney(listing.price)}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAction('/api/auction/action', {
                      playerUuid: player.uuid,
                      listingId: listing.id,
                    })
                  }
                  className={`rounded px-3 py-1.5 text-xs font-bold ${
                    isOwn
                      ? 'bg-amber-600/80 text-white hover:bg-amber-500'
                      : 'bg-emerald-600 text-white hover:bg-emerald-500'
                  }`}
                >
                  {isOwn ? 'سحب العرض' : 'شراء'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tab === 'bounty') {
    return (
      <div className="space-y-4">
        <div className="grid gap-3 rounded-lg border border-rose-500/30 bg-rose-950/20 p-3 sm:grid-cols-3">
          <select
            value={bountyTarget}
            onChange={(e) => setBountyTarget(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            {state.players.map((p) => (
              <option key={p.uuid} value={p.uuid}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={bountyAmount}
            onChange={(e) => setBountyAmount(e.target.value)}
            placeholder="المكافأة (أقل شيء $100)"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          />
          <button
            type="button"
            onClick={() =>
              onAction('/api/bounty/place', {
                placerUuid: player.uuid,
                targetUuid: bountyTarget,
                amount: bountyAmount,
              })
            }
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
          >
            وضع مكافأة (/bounty)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {state.bounties.map((b) => (
            <div
              key={b.targetUuid}
              className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/80 p-3"
            >
              <div>
                <div className="text-sm font-bold text-rose-300">{b.targetName}</div>
                <div className="text-xs text-amber-300">المكافأة: {formatMoney(b.amount)}</div>
              </div>
              {b.targetUuid !== player.uuid && (
                <button
                  type="button"
                  onClick={() =>
                    onAction('/api/bounty/claim', {
                      killerUuid: player.uuid,
                      victimUuid: b.targetUuid,
                    })
                  }
                  className="rounded border border-amber-500/40 bg-amber-950/60 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900"
                >
                  محاكاة القتل والمطالبة
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'teams') {
    const myTeam = state.teams.find((t) => t.members.includes(player.uuid));
    const myInvite = state.teamInvites.find((inv) => inv.targetUuid === player.uuid);

    return (
      <div className="space-y-4">
        {myInvite && !myTeam && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3">
            <div className="text-xs text-emerald-200">
              دعاك <span className="font-bold">{myInvite.fromName}</span> للانضمام إلى تيم{' '}
              <span className="font-bold">{myInvite.teamName}</span>
            </div>
            <button
              type="button"
              onClick={() => onAction('/api/team/accept', { playerUuid: player.uuid })}
              className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              قبول الدعوة
            </button>
          </div>
        )}

        {!myTeam ? (
          <div className="flex gap-2 rounded-lg border border-slate-700 bg-slate-950/70 p-3">
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="اسم التيم الجديد (2-16 حرف)"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
            />
            <button
              type="button"
              onClick={() => {
                onAction('/api/team/create', { playerUuid: player.uuid, name: teamName });
                setTeamName('');
              }}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
            >
              إنشاء تيم
            </button>
          </div>
        ) : (
          <div className="space-y-3 rounded-lg border border-blue-500/30 bg-blue-950/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-bold text-blue-300">تيم {myTeam.name}</div>
                <div className="text-xs text-slate-400">
                  الأعضاء:{' '}
                  {myTeam.members
                    .map((id) => state.players.find((p) => p.uuid === id)?.name ?? id)
                    .join('، ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAction('/api/team/leave', { playerUuid: player.uuid })}
                className="rounded bg-rose-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
              >
                {myTeam.leaderUuid === player.uuid ? 'حل التيم' : 'مغادرة'}
              </button>
            </div>

            {myTeam.leaderUuid === player.uuid && (
              <div className="flex gap-2">
                <select
                  value={teamInviteTarget}
                  onChange={(e) => setTeamInviteTarget(e.target.value)}
                  className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
                >
                  {state.players
                    .filter((p) => p.uuid !== player.uuid)
                    .map((p) => (
                      <option key={p.uuid} value={p.uuid}>
                        {p.name}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    onAction('/api/team/invite', {
                      senderUuid: player.uuid,
                      targetUuid: teamInviteTarget,
                    })
                  }
                  className="rounded bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white"
                >
                  دعوة لاعب
                </button>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={teamChatMsg}
                onChange={(e) => setTeamChatMsg(e.target.value)}
                placeholder="اكتب رسالة لشات التيم (/tc)..."
                className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  onAction('/api/team/chat', { playerUuid: player.uuid, message: teamChatMsg });
                  setTeamChatMsg('');
                }}
                className="rounded bg-blue-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                إرسال /tc
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400">التيمات النشطة في السيرفر:</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {state.teams.map((t) => (
              <div key={t.id} className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs">
                <div className="font-bold text-cyan-300">{t.name}</div>
                <div className="text-slate-400">عدد الأعضاء: {t.members.length}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'homes') {
    const rank = RANKS[player.rankId];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>
            حد المنازل لرتبة {rank.displayName}: {player.homes.length}/{rank.homesLimit}
          </span>
          <span>
            موقعك الحالي: {player.world} ({player.x}, {player.y}, {player.z})
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={homeName}
            onChange={(e) => setHomeName(e.target.value)}
            placeholder="اسم المنزل الجديد (مثال: farm)"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          />
          <button
            type="button"
            onClick={() => {
              onAction('/api/homes/set', { playerUuid: player.uuid, name: homeName });
              setHomeName('');
            }}
            className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-bold text-white"
          >
            حفظ (/sethome)
          </button>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {player.homes.map((h) => (
            <div
              key={h.name}
              className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/80 p-3"
            >
              <div>
                <div className="text-sm font-bold text-cyan-300">{h.name}</div>
                <div className="text-xs text-slate-400">
                  {h.world} ({h.x}, {h.y}, {h.z})
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onAction('/api/homes/tp', { playerUuid: player.uuid, name: h.name })}
                  className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white"
                >
                  انتقال
                </button>
                <button
                  type="button"
                  onClick={() => onAction('/api/homes/del', { playerUuid: player.uuid, name: h.name })}
                  className="rounded bg-rose-600/80 px-2.5 py-1 text-xs font-bold text-white"
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'rtp') {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {SERVER_CONFIG.rtp.worlds.map((w) => (
          <button
            key={w.key}
            type="button"
            onClick={() => onAction('/api/rtp', { playerUuid: player.uuid, world: w.key })}
            className="flex flex-col items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 p-5 text-center transition hover:border-cyan-400 hover:bg-slate-900"
          >
            <MaterialIcon material={w.material} className="h-9 w-9" />
            <div className={`text-sm font-bold ${w.color}`}>{w.displayName}</div>
            <div className="text-xs text-slate-400">
              نطاق {SERVER_CONFIG.rtp.minRadius} - {SERVER_CONFIG.rtp.maxRadius} بلوك
            </div>
          </button>
        ))}
      </div>
    );
  }

  if (tab === 'tpa') {
    const incoming = state.tpaRequests.filter((r) => r.toUuid === player.uuid);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 rounded-lg border border-slate-700 bg-slate-950/70 p-3">
          <select
            value={tpaTarget}
            onChange={(e) => setTpaTarget(e.target.value)}
            className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            {state.players
              .filter((p) => p.uuid !== player.uuid)
              .map((p) => (
                <option key={p.uuid} value={p.uuid}>
                  {p.name}
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={() =>
              onAction('/api/tpa/send', { fromUuid: player.uuid, toUuid: tpaTarget, type: 'TPA' })
            }
            className="rounded bg-cyan-600 px-3 py-2 text-xs font-bold text-white"
          >
            /tpa (الانتقال إليه)
          </button>
          <button
            type="button"
            onClick={() =>
              onAction('/api/tpa/send', { fromUuid: player.uuid, toUuid: tpaTarget, type: 'TPAHERE' })
            }
            className="rounded bg-blue-600 px-3 py-2 text-xs font-bold text-white"
          >
            /tpahere (سحبه إليك)
          </button>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400">الطلبات الواردة ({incoming.length}):</div>
          {incoming.map((req) => (
            <div
              key={req.id}
              className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/80 p-3"
            >
              <div className="text-xs">
                <span className="font-bold text-cyan-300">{req.fromName}</span> أرسل طلب{' '}
                <span className="font-bold text-amber-300">{req.type}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onAction('/api/tpa/respond', {
                      playerUuid: player.uuid,
                      requestId: req.id,
                      accept: true,
                    })
                  }
                  className="rounded bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
                >
                  قبول
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAction('/api/tpa/respond', {
                      playerUuid: player.uuid,
                      requestId: req.id,
                      accept: false,
                    })
                  }
                  className="rounded bg-rose-600 px-3 py-1 text-xs font-bold text-white"
                >
                  رفض
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'trade') {
    return (
      <div className="space-y-4 rounded-lg border border-emerald-500/30 bg-emerald-950/15 p-4">
        <div className="text-sm font-bold text-emerald-300">تحويل الأموال (/pay)</div>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={payTarget}
            onChange={(e) => setPayTarget(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            {state.players
              .filter((p) => p.uuid !== player.uuid)
              .map((p) => (
                <option key={p.uuid} value={p.uuid}>
                  {p.name} ({formatMoney(p.balance)})
                </option>
              ))}
          </select>
          <input
            type="text"
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
            placeholder="المبلغ (مثال: 5k)"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          />
          <button
            type="button"
            onClick={() =>
              onAction('/api/economy/pay', {
                fromUuid: player.uuid,
                toUuid: payTarget,
                amount: payAmount,
              })
            }
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            إرسال المبلغ
          </button>
        </div>
      </div>
    );
  }

  if (tab === 'ranks') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-indigo-500/30 bg-indigo-950/20 p-3">
          <div className="text-xs text-slate-300">
            رتبتك الحالية: <span className="font-bold text-cyan-300">{RANKS[player.rankId].pillPrefix}</span>
          </div>
          {(player.rankId === 'Member' || player.rankId === 'VIP') && (
            <button
              type="button"
              onClick={() => onAction('/api/ranks/upgrade', { playerUuid: player.uuid })}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              ترقية للرتبة التالية
            </button>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.values(RANKS) as Array<(typeof RANKS)[RankId]>).map((r) => (
            <div
              key={r.id}
              className={`rounded-lg border p-3 ${
                player.rankId === r.id
                  ? 'border-cyan-400 bg-cyan-950/30'
                  : 'border-slate-700 bg-slate-950/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <MaterialIcon material={r.material} className="h-5 w-5" />
                <span className={`text-sm font-bold ${r.colorClass}`}>{r.pillPrefix}</span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-400">
                <div>حد المنازل: {r.homesLimit}</div>
                <div>خانات المقايضة: {r.tradeSlots}</div>
                <div>
                  تكلفة الترقية: {r.upgradeCost > 0 ? formatMoney(r.upgradeCost) : r.upgradeCost === 0 ? 'مجانية' : 'إدارية'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'secret_ranks') {
    const rankList = Object.values(RANKS) as Array<(typeof RANKS)[RankId]>;
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-200">
          جلسة إدارة رتب الشبكة السرية مفعلة — أي تعديل هنا تتم مزامنته فوراً عبر البروكسي للوبي وجميع السيرفرات.
        </div>

        <div className="space-y-2">
          {state.players.map((p) => (
            <div
              key={p.uuid}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-950/80 p-3"
            >
              <div>
                <div className="text-sm font-bold text-slate-100">
                  {p.name}{' '}
                  <span className="text-xs font-normal text-cyan-300">
                    ({RANKS[p.rankId].pillPrefix})
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {p.online ? 'متصل الآن' : 'غير متصل'}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {rankList.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      onAction('/api/ranks/set', {
                        adminUuid: player.uuid,
                        targetUuid: p.uuid,
                        rankId: r.id,
                      })
                    }
                    className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                      p.rankId === r.id
                        ? 'border border-cyan-400 bg-cyan-600 text-white'
                        : 'border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {r.id}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'settings') {
    const items: Array<{ key: keyof PlayerProfile['settings']; label: string }> = [
      { key: 'acceptTpa', label: 'استقبال طلبات الانتقال (TPA)' },
      { key: 'acceptTrade', label: 'استقبال طلبات المقايضة (Trade)' },
      { key: 'acceptPrivateMessages', label: 'استقبال الرسائل الخاصة (/msg)' },
      { key: 'nightVision', label: 'الرؤية الليلية الدائمة (Night Vision)' },
      { key: 'showScoreboard', label: 'إظهار لوحة المعلومات الجانبية (Scoreboard)' },
    ];
    return (
      <div className="space-y-2.5">
        {items.map((item) => {
          const enabled = player.settings[item.key];
          return (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/70 p-3"
            >
              <span className="text-sm text-slate-200">{item.label}</span>
              <button
                type="button"
                onClick={() =>
                  onAction('/api/settings/toggle', { playerUuid: player.uuid, key: item.key })
                }
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  enabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {enabled ? 'مفعل (ON)' : 'معطل (OFF)'}
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  if (tab === 'spawners') {
    const heldSpawners = player.inventory.filter((i) => i.material === 'SPAWNER');
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3">
          <div className="text-xs font-bold text-cyan-300">
            وضع كامل الستاك فوراً (Left-Click Instant Full-Stack Placement)
          </div>
          {heldSpawners.length === 0 ? (
            <div className="mt-1 text-xs text-slate-400">
              لا توجد سبونرات في حقيبتك — اشترِ Iron Golem أو Blaze Spawner من المتجر أولاً.
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {heldSpawners.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() =>
                    onAction('/api/spawners/place', { playerUuid: player.uuid, itemId: sp.id })
                  }
                  className="rounded-lg border border-cyan-400/50 bg-slate-900 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-900"
                >
                  وضع {sp.amount}x {sp.spawnerType || 'ZOMBIE'} Spawner دفعة واحدة
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {state.spawners.map((sp) => {
            const totalLoot = Object.values(sp.storedLoot).reduce((a, b) => a + b, 0);
            const drop = SPAWNER_DROP_MAP[sp.entityType] ?? { material: 'BONE', name: 'عظم' };
            return (
              <div
                key={sp.key}
                className="space-y-3 rounded-xl border border-indigo-500/40 bg-slate-950/80 p-4"
              >
                <div className="flex items-center gap-2">
                  <MaterialIcon material="SPAWNER" className="h-6 w-6" />
                  <div>
                    <div className="text-sm font-bold text-indigo-300">
                      {sp.stackSize}x {sp.entityType} Spawner
                    </div>
                    <div className="text-[11px] text-slate-400">
                      ({sp.x}, {sp.y}, {sp.z}) | {sp.world}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-900/90 p-2.5 text-xs">
                  <div>
                    الغنائم ({drop.name}): <span className="font-bold text-cyan-300">{totalLoot}</span>/
                    {SERVER_CONFIG.spawners.maxStoredItems}
                  </div>
                  <div>
                    الخبرة المتجمعة: <span className="font-bold text-lime-400">{sp.storedXp} XP</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAction('/api/spawners/action', {
                        playerUuid: player.uuid,
                        spawnerKey: sp.key,
                        action: 'xp',
                      })
                    }
                    className="flex-1 rounded bg-lime-600/80 py-1.5 text-xs font-bold text-white hover:bg-lime-500"
                  >
                    جمع الخبرة
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction('/api/spawners/action', {
                        playerUuid: player.uuid,
                        spawnerKey: sp.key,
                        action: 'collect',
                      })
                    }
                    className="flex-1 rounded bg-cyan-600 py-1.5 text-xs font-bold text-white hover:bg-cyan-500"
                  >
                    جمع للحقيبة
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction('/api/spawners/action', {
                        playerUuid: player.uuid,
                        spawnerKey: sp.key,
                        action: 'sell',
                      })
                    }
                    className="flex-1 rounded bg-amber-500 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    بيع الكل
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tab === 'admin') {
    const target = state.players.find((p) => p.uuid === inspectUuid) ?? state.players[0];
    const isOwnerOrOp = player.isOp || player.rankId === 'Owner';

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onAction('/api/admin/action', { adminUuid: player.uuid, targetUuid: target.uuid, action: 'vanish' })
            }
            className="rounded-lg border border-cyan-500/40 bg-slate-900 px-3 py-1.5 text-xs font-bold text-cyan-300"
          >
            الاختفاء: {player.vanished ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() =>
              onAction('/api/admin/action', { adminUuid: player.uuid, targetUuid: target.uuid, action: 'gamemode' })
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200"
          >
            وضع اللعب: {player.gamemode}
          </button>
          <button
            type="button"
            onClick={() =>
              onAction('/api/admin/action', { adminUuid: player.uuid, targetUuid: target.uuid, action: 'clearlag' })
            }
            className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-1.5 text-xs font-bold text-amber-300"
          >
            Instant Clear Items
          </button>
          <button
            type="button"
            onClick={() => setAnvilModal('clearlag')}
            className="rounded-lg border border-cyan-500/40 bg-cyan-950/40 px-3 py-1.5 text-xs font-bold text-cyan-200"
          >
            Set Clear Interval ({state.clearLagIntervalSeconds}s)
          </button>
          <button
            type="button"
            onClick={() => onAction('/api/admin/clearlag', { adminUuid: player.uuid, toggle: true })}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
              state.clearLagEnabled
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            Auto-Clear: {state.clearLagEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Anvil Kick / Ban Actions */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setAnvilTargetName(target.name);
              setAnvilModal('kick');
            }}
            className="rounded-lg border border-orange-500/40 bg-orange-950/40 px-3 py-1.5 text-xs font-bold text-orange-300"
          >
            Anvil: Kick Player
          </button>
          <button
            type="button"
            onClick={() => {
              setAnvilTargetName(target.name);
              setAnvilModal('ban');
            }}
            className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-300"
          >
            Anvil: Ban Player
          </button>
        </div>

        {anvilModal && (
          <div className="space-y-2 rounded-xl border border-amber-400/50 bg-slate-950 p-3">
            <div className="text-xs font-bold text-amber-300">
              {anvilModal === 'clearlag'
                ? 'Anvil GUI — Set Clear Interval (60s, 15m, 1h)'
                : anvilModal === 'kick'
                  ? 'Anvil GUI — Kick Player'
                  : 'Anvil GUI — Ban Player'}
            </div>
            {anvilModal === 'clearlag' ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={clearLagDuration}
                  onChange={(e) => setClearLagDuration(e.target.value)}
                  placeholder="مثال: 60s أو 15m أو 1h"
                  className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    onAction('/api/admin/clearlag', {
                      adminUuid: player.uuid,
                      duration: clearLagDuration,
                    });
                    setAnvilModal(null);
                  }}
                  className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                >
                  حفظ وتشغيل
                </button>
                <button
                  type="button"
                  onClick={() => setAnvilModal(null)}
                  className="rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={anvilTargetName}
                  onChange={(e) => setAnvilTargetName(e.target.value)}
                  placeholder="اسم اللاعب"
                  className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={anvilReason}
                  onChange={(e) => setAnvilReason(e.target.value)}
                  placeholder="السبب"
                  className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onAction('/api/admin/action', {
                        adminUuid: player.uuid,
                        targetUuid: anvilTargetName,
                        action: anvilModal,
                        reason: anvilReason,
                      });
                      setAnvilModal(null);
                    }}
                    className="flex-1 rounded bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    تنفيذ
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnvilModal(null)}
                    className="rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-300"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {state.players.map((p) => (
            <button
              key={p.uuid}
              type="button"
              onClick={() => setInspectUuid(p.uuid)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                target.uuid === p.uuid
                  ? 'border-rose-400 bg-rose-950/50 text-rose-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              {p.banned ? '[محظور] ' : p.frozen ? '[مجمد] ' : ''}
              {p.name} ({p.rankId})
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-slate-950/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <div className="text-sm font-bold text-cyan-300">
                ملف التفتيش: {target.name} ({RANKS[target.rankId].displayName})
              </div>
              <div className="text-xs text-slate-400">
                الرصيد: {formatMoney(target.balance)} | الصحة: {target.health}/20 | الجوع: {target.food}/20 | IP:{' '}
                {target.ip}
              </div>
            </div>
            {isOwnerOrOp && (
              <select
                value={target.rankId}
                onChange={(e) =>
                  onAction('/api/ranks/set', {
                    adminUuid: player.uuid,
                    targetUuid: target.uuid,
                    rankId: e.target.value,
                  })
                }
                className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-100"
              >
                {(Object.keys(RANKS) as RankId[]).map((r) => (
                  <option key={r} value={r}>
                    رتبة: {r}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['freeze', target.frozen ? 'فك التجميد' : 'تجميد (Freeze)'],
                ['heal', 'شفاء وإطعام'],
                ['tpto', 'الانتقال إليه (/tp)'],
                ['tphere', 'سحب اللاعب إليك'],
                ['clearinv', 'مسح الحقيبة'],
                [target.banned ? 'unban' : 'kick', target.banned ? 'فك الحظر (Unban)' : 'طرد (Kick)'],
              ] as const
            ).map(([act, label]) => (
              <button
                key={act}
                type="button"
                onClick={() =>
                  onAction('/api/admin/action', {
                    adminUuid: player.uuid,
                    targetUuid: target.uuid,
                    action: act,
                  })
                }
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-rose-400"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setInspectContainer('inv')}
              className={`rounded px-2.5 py-1 text-xs font-bold ${
                inspectContainer === 'inv' ? 'bg-cyan-700 text-white' : 'bg-slate-900 text-slate-400'
              }`}
            >
              الحقيبة ({target.inventory.length})
            </button>
            <button
              type="button"
              onClick={() => setInspectContainer('ec')}
              className={`rounded px-2.5 py-1 text-xs font-bold ${
                inspectContainer === 'ec' ? 'bg-purple-700 text-white' : 'bg-slate-900 text-slate-400'
              }`}
            >
              الإندر تشيست ({target.enderChest.length})
            </button>
          </div>
          <div className="text-xs text-slate-400">
            {(inspectContainer === 'inv' ? target.inventory : target.enderChest).length === 0
              ? 'فارغة'
              : (inspectContainer === 'inv' ? target.inventory : target.enderChest)
                  .map((i) => `${i.name} x${i.amount}`)
                  .join(' • ')}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'ownereco') {
    return (
      <div className="space-y-4 rounded-xl border border-amber-500/40 bg-slate-950/80 p-4">
        <div className="text-sm font-bold text-amber-300">
          إدارة أموال اللاعبين (Owner / OP Only) — يدعم 10k, 5m, 1b
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            value={ecoTarget}
            onChange={(e) => setEcoTarget(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            {state.players.map((p) => (
              <option key={p.uuid} value={p.uuid}>
                {p.name} — {formatMoney(p.balance)}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={ecoAmount}
            onChange={(e) => setEcoAmount(e.target.value)}
            placeholder="المبلغ (مثال: 10k, 5m, 1b)"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              onAction('/api/economy/owner', {
                adminUuid: player.uuid,
                targetUuid: ecoTarget,
                action: 'give',
                amount: ecoAmount,
              })
            }
            className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white"
          >
            Give (إعطاء)
          </button>
          <button
            type="button"
            onClick={() =>
              onAction('/api/economy/owner', {
                adminUuid: player.uuid,
                targetUuid: ecoTarget,
                action: 'take',
                amount: ecoAmount,
              })
            }
            className="flex-1 rounded-lg bg-rose-600 py-2 text-xs font-bold text-white"
          >
            Take (سحب)
          </button>
          <button
            type="button"
            onClick={() =>
              onAction('/api/economy/owner', {
                adminUuid: player.uuid,
                targetUuid: ecoTarget,
                action: 'set',
                amount: ecoAmount,
              })
            }
            className="flex-1 rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950"
          >
            Set (تحديد)
          </button>
        </div>
      </div>
    );
  }

  return null;
}
