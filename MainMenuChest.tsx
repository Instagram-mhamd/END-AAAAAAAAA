import { useEffect, useState } from 'react';
import { RANKS, formatMoney } from './pluginData';
import type { PlayerProfile } from './types';
import { MaterialIcon } from './MaterialIcon';

export type GuiTab =
  | 'menu'
  | 'homes'
  | 'trade'
  | 'shop'
  | 'sell'
  | 'auction'
  | 'bounty'
  | 'teams'
  | 'rtp'
  | 'tpa'
  | 'ranks'
  | 'settings'
  | 'spawners'
  | 'admin'
  | 'ownereco'
  | 'secret_ranks';

interface SlotDef {
  tab: GuiTab;
  material: string;
  title: string;
  subtitle: string;
  glow?: boolean;
}

function getPaneBg(slot: number): string {
  const col = slot % 9;
  const row = Math.floor(slot / 9);
  if (col === 0 || col === 8) {
    return row % 2 === 0
      ? 'bg-blue-950/70 border-blue-700/40'
      : 'bg-purple-950/70 border-purple-700/40';
  }
  if (col === 1 || col === 7) return 'bg-blue-950/55 border-blue-600/35';
  if (col === 2 || col === 6) return 'bg-sky-950/50 border-sky-500/30';
  return 'bg-cyan-950/45 border-cyan-500/25';
}

export function MainMenuChest({
  player,
  incomingTpaCount,
  onSelectTab,
  onHiddenSecretTrigger,
}: {
  player: PlayerProfile;
  incomingTpaCount: number;
  onSelectTab: (tab: GuiTab) => void;
  onHiddenSecretTrigger?: () => void;
}) {
  const [secretClicks, setSecretClicks] = useState(0);

  useEffect(() => {
    setSecretClicks(0);
  }, [player.uuid]);

  const rank = RANKS[player.rankId];
  const isAdminOrOwner = player.isOp || player.rankId === 'Admin' || player.rankId === 'Owner';
  const isOwnerOrOp = player.isOp || player.rankId === 'Owner';

  const slots: Record<number, SlotDef> = {
    19: { tab: 'homes', material: 'RED_BED', title: 'المنازل (Homes)', subtitle: 'حفظ والانتقال إلى منازلك' },
    20: {
      tab: 'trade',
      material: 'EMERALD',
      title: 'المقايضة والتحويل (Pay / Trade)',
      subtitle: 'تحويل الأموال بأمان للاعبين',
    },
    21: { tab: 'shop', material: 'CHEST', title: 'المتجر (Shop)', subtitle: 'شراء البلوكات والمعادن والأدوات' },
    22: { tab: 'sell', material: 'GOLD_INGOT', title: 'البيع السريع (Sell)', subtitle: 'بع أغراض حقيبتك فوراً' },
    23: { tab: 'auction', material: 'DIAMOND', title: 'المزاد المفتوح (Auction)', subtitle: 'بيع وشراء أغراض اللاعبين' },
    24: { tab: 'bounty', material: 'DIAMOND_SWORD', title: 'المطلوبين (Bounties)', subtitle: 'ضع مكافأة على رأس خصومك' },
    25: { tab: 'teams', material: 'SHIELD', title: 'التيمات (Teams)', subtitle: 'أنشئ تيمك وادعُ أصدقاءك' },
    29: { tab: 'rtp', material: 'ENDER_PEARL', title: 'النقل العشوائي (RTP)', subtitle: 'انتقل لمكان عشوائي في أي عالم' },
    30: {
      tab: 'tpa',
      material: 'COMPASS',
      title: 'طلبات الانتقال (TPA)',
      subtitle: `طلبات واردة: ${incomingTpaCount}`,
    },
    31: { tab: 'ranks', material: 'NAME_TAG', title: 'الرتب والمميزات (Ranks)', subtitle: 'استعراض الرتب والترقية' },
    32: { tab: 'settings', material: 'COMPARATOR', title: 'الإعدادات (Settings)', subtitle: 'التحكم في TPA, Night Vision' },
    37: { tab: 'spawners', material: 'SPAWNER', title: 'السبونرات الذكية (Spawners)', subtitle: 'جمع الخبرة والغنائم المدمجة', glow: true },
  };

  if (isAdminOrOwner) {
    slots[33] = {
      tab: 'admin',
      material: 'COMMAND_BLOCK',
      title: 'لوحة الإدارة (/admincore)',
      subtitle: 'التفتيش، التجميد، الاختفاء، ClearLag',
      glow: true,
    };
  }

  if (isOwnerOrOp) {
    slots[34] = {
      tab: 'ownereco',
      material: 'GOLD_BLOCK',
      title: 'إدارة الأموال (Owner Eco)',
      subtitle: 'Give / Take / Set حصراً للأونر',
      glow: true,
    };
  }

  return (
    <div className="rounded-xl border border-cyan-500/30 bg-slate-900/95 p-4 shadow-2xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2 text-sm font-bold text-cyan-300">
          <span className="rounded bg-slate-950 px-2 py-0.5 text-xs text-slate-200 border border-slate-700">
            DEV ABDULRAHMAN
          </span>
          <span className="text-slate-500">|</span>
          <span>القائمة الرئيسية (/menu)</span>
        </div>
        <span className="text-xs text-slate-400">54-Slot Chest GUI Layout</span>
      </div>

      <div className="grid grid-cols-9 gap-1.5">
        {Array.from({ length: 54 }, (_, slot) => {
          if (slot === 4) {
            return (
              <div
                key={slot}
                title={`${player.name} | ${rank.displayName} | ${formatMoney(player.balance)}`}
                className="group relative flex aspect-square flex-col items-center justify-center rounded-md border border-cyan-400/60 bg-slate-950/90 p-1 text-center shadow-inner"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded bg-cyan-500/20 text-xs font-extrabold text-cyan-200 border border-cyan-400/40">
                  {player.name.slice(0, 2).toUpperCase()}
                </div>
                <span className="mt-1 truncate w-full text-[10px] font-bold text-cyan-300">
                  {player.name}
                </span>
                <div className="pointer-events-none absolute left-1/2 top-full z-30 mt-1.5 hidden w-48 -translate-x-1/2 rounded-lg border border-cyan-500/40 bg-slate-950/95 p-2 text-right text-[11px] shadow-xl group-hover:block">
                  <div className="font-bold text-cyan-300">{player.name}</div>
                  <div className="text-slate-300">الرتبة: {rank.pillPrefix}</div>
                  <div className="text-emerald-400">الرصيد: {formatMoney(player.balance)}</div>
                  <div className="text-amber-300">
                    المنازل: {player.homes.length}/{rank.homesLimit}
                  </div>
                </div>
              </div>
            );
          }

          const def = slots[slot];
          if (def) {
            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setSecretClicks(0);
                  onSelectTab(def.tab);
                }}
                className={`group relative flex aspect-square flex-col items-center justify-center rounded-md border p-1 transition hover:scale-105 hover:border-cyan-300 ${
                  def.glow
                    ? 'border-amber-400/60 bg-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                    : 'border-slate-600/80 bg-slate-800/90 hover:bg-slate-800'
                }`}
              >
                <MaterialIcon material={def.material} className="h-6 w-6" />
                <span className="mt-1 line-clamp-1 w-full text-center text-[9px] font-semibold text-slate-200">
                  {def.tab.toUpperCase()}
                </span>
                <div className="pointer-events-none absolute left-1/2 top-full z-30 mt-1.5 hidden w-52 -translate-x-1/2 rounded-lg border border-cyan-500/40 bg-slate-950/95 p-2.5 text-right text-[11px] shadow-xl group-hover:block">
                  <div className="font-bold text-cyan-300">{def.title}</div>
                  <div className="mt-0.5 text-slate-300">{def.subtitle}</div>
                  <div className="mt-1 text-amber-300">اضغط للفتح</div>
                </div>
              </button>
            );
          }

          if (slot === 53 && isOwnerOrOp) {
            return (
              <button
                key={slot}
                type="button"
                aria-label=" "
                onClick={() => {
                  const next = secretClicks + 1;
                  if (next >= 5) {
                    setSecretClicks(0);
                    onHiddenSecretTrigger?.();
                  } else {
                    setSecretClicks(next);
                  }
                }}
                className="aspect-square rounded-md border border-neutral-900 bg-black cursor-default focus:outline-none"
              />
            );
          }

          return (
            <button
              key={slot}
              type="button"
              onClick={() => setSecretClicks(0)}
              className={`aspect-square rounded-md border ${getPaneBg(slot)} opacity-75 cursor-default`}
            />
          );
        })}
      </div>
    </div>
  );
}
