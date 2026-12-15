import {
  BedDouble,
  Blocks,
  Bone,
  BookOpen,
  Boxes,
  Compass,
  Crown,
  Diamond,
  Eye,
  Feather,
  Flame,
  Gem,
  Heart,
  Hexagon,
  Package,
  Pickaxe,
  Shield,
  Sliders,
  Sparkles,
  Star,
  Sword,
  Terminal,
  Wheat,
  Zap,
} from 'lucide-react';

const ICON_MAP: Record<string, { color: string; label: string }> = {
  GRASS_BLOCK: { color: 'text-emerald-400', label: 'Grass' },
  STONE: { color: 'text-slate-400', label: 'Stone' },
  OAK_LOG: { color: 'text-amber-600', label: 'Log' },
  GLASS: { color: 'text-cyan-200', label: 'Glass' },
  OBSIDIAN: { color: 'text-purple-400', label: 'Obsidian' },
  QUARTZ_BLOCK: { color: 'text-slate-100', label: 'Quartz' },
  SEA_LANTERN: { color: 'text-teal-300', label: 'Lantern' },
  COAL: { color: 'text-zinc-400', label: 'Coal' },
  IRON_INGOT: { color: 'text-slate-200', label: 'Iron' },
  GOLD_INGOT: { color: 'text-amber-400', label: 'Gold' },
  GOLD_BLOCK: { color: 'text-amber-300', label: 'Gold Block' },
  REDSTONE: { color: 'text-rose-500', label: 'Redstone' },
  REDSTONE_BLOCK: { color: 'text-rose-500', label: 'Redstone' },
  LAPIS_LAZULI: { color: 'text-blue-400', label: 'Lapis' },
  EMERALD: { color: 'text-emerald-400', label: 'Emerald' },
  DIAMOND: { color: 'text-cyan-300', label: 'Diamond' },
  NETHERITE_INGOT: { color: 'text-amber-700', label: 'Netherite' },
  WHEAT: { color: 'text-yellow-400', label: 'Wheat' },
  CARROT: { color: 'text-orange-400', label: 'Carrot' },
  POTATO: { color: 'text-amber-300', label: 'Potato' },
  MELON_SLICE: { color: 'text-lime-400', label: 'Melon' },
  SUGAR_CANE: { color: 'text-emerald-400', label: 'Cane' },
  COOKED_BEEF: { color: 'text-orange-500', label: 'Steak' },
  GOLDEN_APPLE: { color: 'text-yellow-300', label: 'GApple' },
  ROTTEN_FLESH: { color: 'text-rose-400', label: 'Flesh' },
  BONE: { color: 'text-slate-200', label: 'Bone' },
  STRING: { color: 'text-slate-300', label: 'String' },
  GUNPOWDER: { color: 'text-zinc-400', label: 'Gunpowder' },
  ENDER_PEARL: { color: 'text-teal-400', label: 'Pearl' },
  BLAZE_ROD: { color: 'text-orange-400', label: 'Blaze' },
  SLIME_BALL: { color: 'text-lime-400', label: 'Slime' },
  MAGMA_CREAM: { color: 'text-amber-500', label: 'Magma' },
  LEATHER: { color: 'text-amber-700', label: 'Leather' },
  FEATHER: { color: 'text-slate-100', label: 'Feather' },
  EXPERIENCE_BOTTLE: { color: 'text-lime-300', label: 'XP' },
  TOTEM_OF_UNDYING: { color: 'text-yellow-400', label: 'Totem' },
  ELYTRA: { color: 'text-fuchsia-300', label: 'Elytra' },
  ENCHANTING_TABLE: { color: 'text-violet-400', label: 'Enchant' },
  BEACON: { color: 'text-cyan-300', label: 'Beacon' },
  SPAWNER: { color: 'text-indigo-400', label: 'Spawner' },
  NETHER_STAR: { color: 'text-amber-200', label: 'Star' },
  RED_BED: { color: 'text-rose-400', label: 'Bed' },
  CHEST: { color: 'text-amber-400', label: 'Chest' },
  DIAMOND_SWORD: { color: 'text-cyan-300', label: 'Sword' },
  SHIELD: { color: 'text-blue-400', label: 'Shield' },
  COMPASS: { color: 'text-sky-300', label: 'Compass' },
  NAME_TAG: { color: 'text-indigo-300', label: 'Tag' },
  COMPARATOR: { color: 'text-rose-300', label: 'Settings' },
  COMMAND_BLOCK: { color: 'text-orange-300', label: 'Admin' },
  NETHERRACK: { color: 'text-rose-500', label: 'Nether' },
  END_STONE: { color: 'text-yellow-200', label: 'End' },
};

export function MaterialIcon({
  material,
  className = 'w-5 h-5',
}: {
  material: string;
  className?: string;
}) {
  const color = ICON_MAP[material]?.color ?? 'text-cyan-300';
  const cls = `${className} ${color} shrink-0`;

  switch (material) {
    case 'RED_BED':
      return <BedDouble className={cls} />;
    case 'DIAMOND':
    case 'EMERALD':
    case 'LAPIS_LAZULI':
      return <Gem className={cls} />;
    case 'DIAMOND_SWORD':
      return <Sword className={cls} />;
    case 'SHIELD':
      return <Shield className={cls} />;
    case 'ENDER_PEARL':
    case 'EYE':
      return <Eye className={cls} />;
    case 'COMPASS':
      return <Compass className={cls} />;
    case 'NAME_TAG':
      return <Crown className={cls} />;
    case 'COMPARATOR':
      return <Sliders className={cls} />;
    case 'COMMAND_BLOCK':
      return <Terminal className={cls} />;
    case 'NETHER_STAR':
    case 'BEACON':
      return <Star className={cls} />;
    case 'CHEST':
      return <Package className={cls} />;
    case 'WHEAT':
    case 'CARROT':
    case 'POTATO':
    case 'MELON_SLICE':
    case 'SUGAR_CANE':
      return <Wheat className={cls} />;
    case 'GOLDEN_APPLE':
      return <Heart className={cls} />;
    case 'BLAZE_ROD':
    case 'MAGMA_CREAM':
      return <Flame className={cls} />;
    case 'SPAWNER':
      return <Boxes className={cls} />;
    case 'EXPERIENCE_BOTTLE':
      return <Sparkles className={cls} />;
    case 'ENCHANTING_TABLE':
      return <BookOpen className={cls} />;
    case 'FEATHER':
    case 'ELYTRA':
      return <Feather className={cls} />;
    case 'BONE':
      return <Bone className={cls} />;
    case 'TOTEM_OF_UNDYING':
      return <Zap className={cls} />;
    case 'GOLD_BLOCK':
    case 'GOLD_INGOT':
    case 'IRON_INGOT':
    case 'NETHERITE_INGOT':
      return <Hexagon className={cls} />;
    case 'GRASS_BLOCK':
    case 'STONE':
    case 'OAK_LOG':
    case 'OBSIDIAN':
    case 'QUARTZ_BLOCK':
      return <Blocks className={cls} />;
    default:
      return <Pickaxe className={cls} />;
  }
}

export function DiamondBadge({ className = 'w-4 h-4' }: { className?: string }) {
  return <Diamond className={className} />;
}
