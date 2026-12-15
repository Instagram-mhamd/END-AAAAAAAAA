export type RankId = 'Member' | 'VIP' | 'MVP' | 'Admin' | 'Owner';

export interface RankConfig {
  id: RankId;
  weight: number;
  displayName: string;
  pillPrefix: string;
  colorClass: string;
  badgeBg: string;
  homesLimit: number;
  tradeSlots: number;
  upgradeCost: number;
  permission: string;
  material: string;
}

export interface ShopItem {
  id: string;
  material: string;
  name: string;
  buyPrice: number;
  sellPrice: number;
  spawnerType?: string;
}

export interface ShopCategory {
  id: string;
  name: string;
  icon: string;
  slot: number;
  items: ShopItem[];
}

export interface InventoryItem {
  id: string;
  material: string;
  name: string;
  amount: number;
  spawnerType?: string;
}

export interface HomeLocation {
  name: string;
  world: 'world' | 'world_nether' | 'world_the_end';
  x: number;
  y: number;
  z: number;
}

export interface PlayerSettings {
  acceptTpa: boolean;
  acceptTrade: boolean;
  acceptPrivateMessages: boolean;
  nightVision: boolean;
  showScoreboard: boolean;
}

export interface PlayerProfile {
  uuid: string;
  name: string;
  rankId: RankId;
  isOp: boolean;
  balance: number;
  online: boolean;
  banned: boolean;
  banReason?: string;
  kills: number;
  deaths: number;
  ping: number;
  gamemode: 'SURVIVAL' | 'CREATIVE' | 'SPECTATOR';
  health: number;
  food: number;
  xp: number;
  world: 'world' | 'world_nether' | 'world_the_end';
  x: number;
  y: number;
  z: number;
  ip: string;
  frozen: boolean;
  vanished: boolean;
  homes: HomeLocation[];
  inventory: InventoryItem[];
  enderChest: InventoryItem[];
  settings: PlayerSettings;
}

export interface AuctionListing {
  id: string;
  sellerUuid: string;
  sellerName: string;
  item: InventoryItem;
  price: number;
  expiresAt: number;
}

export interface BountyEntry {
  targetUuid: string;
  targetName: string;
  amount: number;
}

export interface Team {
  id: string;
  name: string;
  leaderUuid: string;
  members: string[];
}

export interface TeamInvite {
  targetUuid: string;
  teamId: string;
  teamName: string;
  fromName: string;
}

export interface TpaRequest {
  id: string;
  fromUuid: string;
  fromName: string;
  toUuid: string;
  toName: string;
  type: 'TPA' | 'TPAHERE';
  createdAt: number;
}

export interface SmartSpawner {
  key: string;
  world: 'world' | 'world_nether' | 'world_the_end';
  x: number;
  y: number;
  z: number;
  entityType: string;
  stackSize: number;
  storedXp: number;
  storedLoot: Record<string, number>;
}

export interface ChatLogEntry {
  id: string;
  timestamp: string;
  channel: 'SYSTEM' | 'TEAM' | 'MSG' | 'BROADCAST';
  message: string;
}

export interface ServerStateSnapshot {
  serverIp: string;
  clearLagEnabled: boolean;
  clearLagSecondsRemaining: number;
  clearLagIntervalSeconds: number;
  ramUsedMb: number;
  ramMaxMb: number;
  shulkerBox: InventoryItem[];
  players: PlayerProfile[];
  auctions: AuctionListing[];
  bounties: BountyEntry[];
  teams: Team[];
  teamInvites: TeamInvite[];
  tpaRequests: TpaRequest[];
  spawners: SmartSpawner[];
  chatLog: ChatLogEntry[];
}
