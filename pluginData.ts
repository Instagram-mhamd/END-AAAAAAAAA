import type { RankConfig, RankId, ShopCategory } from './types.js';

export const SERVER_CONFIG = {
  prefix: 'DEV ABDULRAHMAN » ',
  serverIp: 'play.smp.net',
  economy: {
    startingBalance: 1000,
    currencySymbol: '$',
  },
  homes: {
    teleportDelaySeconds: 3,
  },
  bounty: {
    minAmount: 100,
  },
  auction: {
    maxListingsPerPlayer: 10,
    listingDurationHours: 48,
    minPrice: 10,
  },
  rtp: {
    countdownSeconds: 5,
    minRadius: 500,
    maxRadius: 5000,
    cooldownSeconds: 30,
    worlds: [
      { key: 'world' as const, displayName: 'العالم العادي (Overworld)', material: 'GRASS_BLOCK', color: 'text-emerald-400' },
      { key: 'world_nether' as const, displayName: 'النذر (Nether)', material: 'NETHERRACK', color: 'text-rose-400' },
      { key: 'world_the_end' as const, displayName: 'الإند (The End)', material: 'END_STONE', color: 'text-fuchsia-400' },
    ],
  },
  spawners: {
    maxStackSize: 64,
    virtualTickIntervalSeconds: 5,
    xpPerMob: 12,
    maxStoredItems: 540,
  },
  clearlag: {
    enabled: true,
    intervalSeconds: 300,
    warnAtSeconds: [60, 30, 10, 5, 3, 2, 1],
  },
};

export const RANKS: Record<RankId, RankConfig> = {
  Member: {
    id: 'Member',
    weight: 1,
    displayName: 'Member',
    pillPrefix: '▌ MEMBER ▐',
    colorClass: 'text-slate-300',
    badgeBg: 'bg-slate-700/80 text-slate-200 border-slate-500/50',
    homesLimit: 2,
    tradeSlots: 3,
    upgradeCost: 0,
    permission: '',
    material: 'IRON_INGOT',
  },
  VIP: {
    id: 'VIP',
    weight: 2,
    displayName: 'VIP',
    pillPrefix: '▌ VIP ▐',
    colorClass: 'text-cyan-300',
    badgeBg: 'bg-cyan-950/90 text-cyan-300 border-cyan-500/50',
    homesLimit: 4,
    tradeSlots: 6,
    upgradeCost: 50000,
    permission: 'ultimatesmp.rank.vip',
    material: 'DIAMOND',
  },
  MVP: {
    id: 'MVP',
    weight: 3,
    displayName: 'MVP',
    pillPrefix: '▌ MVP ▐',
    colorClass: 'text-blue-400',
    badgeBg: 'bg-blue-950/90 text-blue-300 border-blue-500/50',
    homesLimit: 6,
    tradeSlots: 9,
    upgradeCost: 250000,
    permission: 'ultimatesmp.rank.mvp',
    material: 'EMERALD',
  },
  Admin: {
    id: 'Admin',
    weight: 4,
    displayName: 'Admin',
    pillPrefix: '▌ ADMIN ▐',
    colorClass: 'text-rose-400',
    badgeBg: 'bg-rose-950/90 text-rose-300 border-rose-500/50',
    homesLimit: 10,
    tradeSlots: 12,
    upgradeCost: -1,
    permission: 'ultimatesmp.rank.admin',
    material: 'REDSTONE_BLOCK',
  },
  Owner: {
    id: 'Owner',
    weight: 5,
    displayName: 'Owner',
    pillPrefix: '▌ OWNER ▐',
    colorClass: 'text-amber-300',
    badgeBg: 'bg-slate-900 text-amber-300 border-amber-500/60',
    homesLimit: 20,
    tradeSlots: 12,
    upgradeCost: -1,
    permission: 'ultimatesmp.rank.owner',
    material: 'NETHER_STAR',
  },
};

export const SHOP_CATEGORIES: ShopCategory[] = [
  {
    id: 'blocks',
    name: 'البلوكات والبناء',
    icon: 'GRASS_BLOCK',
    slot: 11,
    items: [
      { id: 'grass_block', material: 'GRASS_BLOCK', name: 'عشب', buyPrice: 15, sellPrice: 3 },
      { id: 'stone', material: 'STONE', name: 'حجر', buyPrice: 12, sellPrice: 2 },
      { id: 'oak_log', material: 'OAK_LOG', name: 'خشب البلوط', buyPrice: 20, sellPrice: 5 },
      { id: 'glass', material: 'GLASS', name: 'زجاج', buyPrice: 18, sellPrice: 3 },
      { id: 'obsidian', material: 'OBSIDIAN', name: 'أوبسيديان', buyPrice: 250, sellPrice: 50 },
      { id: 'quartz_block', material: 'QUARTZ_BLOCK', name: 'بلوك كوارتز', buyPrice: 60, sellPrice: 15 },
      { id: 'sea_lantern', material: 'SEA_LANTERN', name: 'فانوس البحر', buyPrice: 140, sellPrice: 30 },
    ],
  },
  {
    id: 'ores',
    name: 'المعادن والأحجار الكريمة',
    icon: 'DIAMOND',
    slot: 13,
    items: [
      { id: 'coal', material: 'COAL', name: 'فحم', buyPrice: 25, sellPrice: 6 },
      { id: 'iron_ingot', material: 'IRON_INGOT', name: 'حديد', buyPrice: 80, sellPrice: 20 },
      { id: 'gold_ingot', material: 'GOLD_INGOT', name: 'ذهب', buyPrice: 150, sellPrice: 35 },
      { id: 'redstone', material: 'REDSTONE', name: 'ريدستون', buyPrice: 40, sellPrice: 10 },
      { id: 'lapis_lazuli', material: 'LAPIS_LAZULI', name: 'لابس', buyPrice: 45, sellPrice: 10 },
      { id: 'emerald', material: 'EMERALD', name: 'إيميرالد', buyPrice: 400, sellPrice: 100 },
      { id: 'diamond', material: 'DIAMOND', name: 'ألماس', buyPrice: 650, sellPrice: 180 },
      { id: 'netherite_ingot', material: 'NETHERITE_INGOT', name: 'نيذرايت', buyPrice: 3500, sellPrice: 900 },
    ],
  },
  {
    id: 'farming',
    name: 'الزراعة والطعام',
    icon: 'WHEAT',
    slot: 15,
    items: [
      { id: 'wheat', material: 'WHEAT', name: 'قمح', buyPrice: 20, sellPrice: 5 },
      { id: 'carrot', material: 'CARROT', name: 'جزر', buyPrice: 18, sellPrice: 4.5 },
      { id: 'potato', material: 'POTATO', name: 'بطاطس', buyPrice: 18, sellPrice: 4.5 },
      { id: 'melon_slice', material: 'MELON_SLICE', name: 'بطيخ', buyPrice: 15, sellPrice: 4 },
      { id: 'sugar_cane', material: 'SUGAR_CANE', name: 'قصب السكر', buyPrice: 25, sellPrice: 6 },
      { id: 'cooked_beef', material: 'COOKED_BEEF', name: 'ستيك مشوي', buyPrice: 40, sellPrice: 8 },
      { id: 'golden_apple', material: 'GOLDEN_APPLE', name: 'تفاحة ذهبية', buyPrice: 1200, sellPrice: 250 },
    ],
  },
  {
    id: 'drops',
    name: 'غنائم الوحوش (Mob Drops)',
    icon: 'BLAZE_ROD',
    slot: 21,
    items: [
      { id: 'rotten_flesh', material: 'ROTTEN_FLESH', name: 'لحم فاسد', buyPrice: 15, sellPrice: 4 },
      { id: 'bone', material: 'BONE', name: 'عظم', buyPrice: 25, sellPrice: 6.5 },
      { id: 'string', material: 'STRING', name: 'خيط', buyPrice: 22, sellPrice: 5.5 },
      { id: 'gunpowder', material: 'GUNPOWDER', name: 'بارود', buyPrice: 55, sellPrice: 14 },
      { id: 'ender_pearl', material: 'ENDER_PEARL', name: 'لؤلؤة الإندر', buyPrice: 180, sellPrice: 45 },
      { id: 'blaze_rod', material: 'BLAZE_ROD', name: 'عصا البليز', buyPrice: 220, sellPrice: 60 },
      { id: 'slime_ball', material: 'SLIME_BALL', name: 'كرة سلايم', buyPrice: 75, sellPrice: 18 },
      { id: 'magma_cream', material: 'MAGMA_CREAM', name: 'كريمة الماغما', buyPrice: 90, sellPrice: 22 },
      { id: 'leather', material: 'LEATHER', name: 'جلد', buyPrice: 35, sellPrice: 9 },
      { id: 'feather', material: 'FEATHER', name: 'ريشة', buyPrice: 20, sellPrice: 5 },
    ],
  },
  {
    id: 'gear',
    name: 'الأدوات والسبونرات',
    icon: 'SPAWNER',
    slot: 23,
    items: [
      { id: 'experience_bottle', material: 'EXPERIENCE_BOTTLE', name: 'زجاجة خبرة', buyPrice: 120, sellPrice: 25 },
      { id: 'totem_of_undying', material: 'TOTEM_OF_UNDYING', name: 'توتيم الخلود', buyPrice: 8500, sellPrice: 1500 },
      { id: 'elytra', material: 'ELYTRA', name: 'أجنحة إليترا', buyPrice: 25000, sellPrice: 4000 },
      { id: 'enchanting_table', material: 'ENCHANTING_TABLE', name: 'طاولة التطوير', buyPrice: 1500, sellPrice: 300 },
      { id: 'beacon', material: 'BEACON', name: 'منارة (Beacon)', buyPrice: 35000, sellPrice: 5000 },
      { id: 'spawner_iron_golem', material: 'SPAWNER', name: 'سبونر Iron Golem', buyPrice: 75000, sellPrice: 0, spawnerType: 'IRON_GOLEM' },
      { id: 'spawner_blaze', material: 'SPAWNER', name: 'سبونر Blaze', buyPrice: 45000, sellPrice: 0, spawnerType: 'BLAZE' },
      { id: 'spawner_zombie', material: 'SPAWNER', name: 'سبونر Zombie', buyPrice: 18000, sellPrice: 0, spawnerType: 'ZOMBIE' },
      { id: 'spawner_skeleton', material: 'SPAWNER', name: 'سبونر Skeleton', buyPrice: 22000, sellPrice: 0, spawnerType: 'SKELETON' },
      { id: 'spawner_creeper', material: 'SPAWNER', name: 'سبونر Creeper', buyPrice: 35000, sellPrice: 0, spawnerType: 'CREEPER' },
    ],
  },
];

export const SPAWNER_DROP_MAP: Record<string, { material: string; name: string }> = {
  ZOMBIE: { material: 'ROTTEN_FLESH', name: 'لحم فاسد' },
  SKELETON: { material: 'BONE', name: 'عظم' },
  SPIDER: { material: 'STRING', name: 'خيط' },
  CREEPER: { material: 'GUNPOWDER', name: 'بارود' },
  ENDERMAN: { material: 'ENDER_PEARL', name: 'لؤلؤة الإندر' },
  BLAZE: { material: 'BLAZE_ROD', name: 'عصا البليز' },
  SLIME: { material: 'SLIME_BALL', name: 'كرة سلايم' },
  MAGMA_CUBE: { material: 'MAGMA_CREAM', name: 'كريمة الماغما' },
  IRON_GOLEM: { material: 'IRON_INGOT', name: 'حديد' },
  COW: { material: 'LEATHER', name: 'جلد' },
  CHICKEN: { material: 'FEATHER', name: 'ريشة' },
  WITHER_SKELETON: { material: 'COAL', name: 'فحم' },
};

export function findShopItemByMaterial(material: string) {
  for (const cat of SHOP_CATEGORIES) {
    const found = cat.items.find((i) => i.material === material);
    if (found) return found;
  }
  return undefined;
}

export function formatMoney(amount: number): string {
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(2).replace(/\.00$/, '')}K`;
  return `$${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export function parseAmount(raw: string): number {
  const clean = raw.trim().toLowerCase().replace(/[$,\s]/g, '');
  if (!clean) return NaN;
  const match = clean.match(/^(\d+(?:\.\d+)?)([kmb])?$/);
  if (!match) return NaN;
  const base = parseFloat(match[1]);
  const suffix = match[2];
  if (suffix === 'k') return base * 1_000;
  if (suffix === 'm') return base * 1_000_000;
  if (suffix === 'b') return base * 1_000_000_000;
  return base;
}

export function parseDurationSeconds(raw: string): number {
  const clean = raw.trim().toLowerCase();
  const match = clean.match(/^(\d+)([smh]?)$/);
  if (!match) return NaN;
  const value = parseInt(match[1], 10);
  if (value <= 0) return NaN;
  const unit = match[2] || 's';
  if (unit === 'h') return value * 3600;
  if (unit === 'm') return value * 60;
  return value;
}
