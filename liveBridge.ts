import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface BridgeRankDef {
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

export interface LiveItemSlot {
  slot: number;
  material: string;
  amount: number;
  displayName?: string;
  enchantments?: string[];
}

export interface LivePlayerSnapshot {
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

export interface ConnectedServerInfo {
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
  players: LivePlayerSnapshot[];
}

export interface BridgeCommand {
  id: string;
  targetServer: string; // 'ALL' or specific serverId e.g. 'smp' | 'lobby'
  type:
    | 'SET_RANK'
    | 'RESET_RANK'
    | 'RESET_ALL_RANKS'
    | 'CREATE_RANK'
    | 'DELETE_RANK'
    | 'TELEPORT_PLAYER'
    | 'TELEPORT_COORDS'
    | 'SEND_SERVER'
    | 'INV_SET_SLOT'
    | 'INV_CLEAR_SLOT'
    | 'INV_CLEAR_ALL'
    | 'GIVE_ITEM'
    | 'GAMEMODE'
    | 'ECONOMY'
    | 'MODERATE'
    | 'SERVER_ACTION';
  payload: Record<string, string | number | boolean>;
  createdAt: number;
}

export interface BridgeLogEntry {
  id: string;
  timestamp: string;
  serverId: string;
  message: string;
}

interface PersistedBridgeData {
  secret: string;
  resetEpoch: number;
  ranks: Record<string, BridgeRankDef>;
  playerRanksByName: Record<string, string>;
  playerRanksByUuid: Record<string, string>;
}

interface FullRemoteState {
  persisted: PersistedBridgeData;
  servers: Array<[string, ConnectedServerInfo]>;
  commandQueues: Array<[string, BridgeCommand[]]>;
  logs: BridgeLogEntry[];
}

export type BridgeStorageMode = 'kv' | 'local' | 'ephemeral';

const DEFAULT_RANKS: Record<string, BridgeRankDef> = {
  Member: {
    id: 'Member',
    weight: 1,
    displayName: '&7Member',
    pillPrefix: '&7▌&8&l MEMBER &7▐ ',
    tabColor: '&7',
    material: 'IRON_INGOT',
    homesLimit: 2,
    tradeSlots: 3,
    upgradeCost: 0,
    isStaff: false,
    isAdmin: false,
  },
  VIP: {
    id: 'VIP',
    weight: 2,
    displayName: '&bVIP',
    pillPrefix: '&b▌&3&l VIP &b▐ ',
    tabColor: '&b',
    material: 'DIAMOND',
    homesLimit: 4,
    tradeSlots: 6,
    upgradeCost: 50000,
    isStaff: false,
    isAdmin: false,
  },
  MVP: {
    id: 'MVP',
    weight: 3,
    displayName: '&9MVP',
    pillPrefix: '&9▌&1&l MVP &9▐ ',
    tabColor: '&9',
    material: 'EMERALD',
    homesLimit: 6,
    tradeSlots: 9,
    upgradeCost: 250000,
    isStaff: false,
    isAdmin: false,
  },
  Admin: {
    id: 'Admin',
    weight: 4,
    displayName: '&cAdmin',
    pillPrefix: '&c▌&4&l ADMIN &c▐ ',
    tabColor: '&c',
    material: 'REDSTONE_BLOCK',
    homesLimit: 10,
    tradeSlots: 12,
    upgradeCost: -1,
    isStaff: true,
    isAdmin: false,
  },
  Owner: {
    id: 'Owner',
    weight: 5,
    displayName: '&4Owner',
    pillPrefix: '&8▌&4&l OWNER &8▐ ',
    tabColor: '&4',
    material: 'NETHER_STAR',
    homesLimit: 20,
    tradeSlots: 12,
    upgradeCost: -1,
    isStaff: true,
    isAdmin: true,
  },
};

export class LiveMinecraftBridge {
  private readonly dataFile: string;
  private persisted: PersistedBridgeData;
  private readonly servers = new Map<string, ConnectedServerInfo>();
  private readonly commandQueue = new Map<string, BridgeCommand[]>();
  private readonly logs: BridgeLogEntry[] = [];
  private readonly kvUrl: string | null;
  private readonly kvToken: string | null;
  private static readonly KV_KEY = 'ultimatesmp:bridge:state:v1';

  constructor() {
    this.kvUrl =
      process.env.KV_REST_API_URL?.trim() ||
      process.env.UPSTASH_REDIS_REST_URL?.trim() ||
      null;
    this.kvToken =
      process.env.KV_REST_API_TOKEN?.trim() ||
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
      null;

    const baseDir = process.env.VERCEL ? '/tmp/.data' : path.join(process.cwd(), '.data');
    try {
      if (!fs.existsSync(baseDir)) {
        fs.mkdirSync(baseDir, { recursive: true });
      }
    } catch {
      // ignore readonly fs
    }
    this.dataFile = path.join(baseDir, 'bridge-state.json');
    this.persisted = this.load();
  }

  private getEnvSecret(): string | null {
    const raw = process.env.BRIDGE_SECRET?.trim() || process.env.MC_BRIDGE_SECRET?.trim();
    return raw ? raw : null;
  }

  public getStorageMode(): BridgeStorageMode {
    if (this.kvUrl && this.kvToken) return 'kv';
    if (process.env.VERCEL) return 'ephemeral';
    return 'local';
  }

  private load(): PersistedBridgeData {
    const envSecret = this.getEnvSecret();
    const fallbackSecret = process.env.VERCEL
      ? 'smp-open-bridge-2026'
      : crypto.randomBytes(18).toString('hex');
    try {
      if (fs.existsSync(this.dataFile)) {
        const parsed = JSON.parse(fs.readFileSync(this.dataFile, 'utf8')) as Partial<PersistedBridgeData>;
        return {
          secret: envSecret || parsed.secret || fallbackSecret,
          resetEpoch: typeof parsed.resetEpoch === 'number' ? parsed.resetEpoch : 0,
          ranks: { ...DEFAULT_RANKS, ...(parsed.ranks ?? {}) },
          playerRanksByName: parsed.playerRanksByName ?? {},
          playerRanksByUuid: parsed.playerRanksByUuid ?? {},
        };
      }
    } catch {
      // ignore corrupt file and reinitialize
    }
    const fresh: PersistedBridgeData = {
      secret: envSecret || fallbackSecret,
      resetEpoch: 0,
      ranks: { ...DEFAULT_RANKS },
      playerRanksByName: {},
      playerRanksByUuid: {},
    };
    this.saveData(fresh);
    return fresh;
  }

  private saveData(data: PersistedBridgeData = this.persisted) {
    try {
      fs.writeFileSync(this.dataFile, JSON.stringify(data, null, 2), 'utf8');
    } catch {
      // ignore disk write issues
    }
  }

  public async hydrate(): Promise<void> {
    const envSecret = this.getEnvSecret();
    if (envSecret) {
      this.persisted.secret = envSecret;
    }
    if (!this.kvUrl || !this.kvToken) return;
    try {
      const res = await fetch(`${this.kvUrl.replace(/\/+$/, '')}/get/${encodeURIComponent(LiveMinecraftBridge.KV_KEY)}`, {
        headers: { Authorization: `Bearer ${this.kvToken}` },
      });
      if (!res.ok) return;
      const body = (await res.json()) as { result?: string | null };
      if (!body.result) return;
      const parsed = JSON.parse(body.result) as Partial<FullRemoteState>;
      if (parsed.persisted) {
        this.persisted = {
          secret: envSecret || parsed.persisted.secret || this.persisted.secret,
          resetEpoch: typeof parsed.persisted.resetEpoch === 'number' ? parsed.persisted.resetEpoch : 0,
          ranks: { ...DEFAULT_RANKS, ...(parsed.persisted.ranks ?? {}) },
          playerRanksByName: parsed.persisted.playerRanksByName ?? {},
          playerRanksByUuid: parsed.persisted.playerRanksByUuid ?? {},
        };
      }
      if (Array.isArray(parsed.servers)) {
        this.servers.clear();
        for (const [k, v] of parsed.servers) {
          this.servers.set(k, v);
        }
      }
      if (Array.isArray(parsed.commandQueues)) {
        this.commandQueue.clear();
        for (const [k, v] of parsed.commandQueues) {
          this.commandQueue.set(k, v);
        }
      }
      if (Array.isArray(parsed.logs)) {
        this.logs.length = 0;
        this.logs.push(...parsed.logs.slice(0, 50));
      }
    } catch {
      // ignore transient KV read failure
    }
  }

  public async flush(): Promise<void> {
    this.saveData();
    if (!this.kvUrl || !this.kvToken) return;
    try {
      const payload: FullRemoteState = {
        persisted: this.persisted,
        servers: Array.from(this.servers.entries()),
        commandQueues: Array.from(this.commandQueue.entries()),
        logs: this.logs.slice(0, 50),
      };
      await fetch(this.kvUrl.replace(/\/+$/, ''), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.kvToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['SET', LiveMinecraftBridge.KV_KEY, JSON.stringify(payload)]),
      });
    } catch {
      // ignore transient KV write failure
    }
  }

  public verifyToken(provided: string | undefined): boolean {
    const activeSecret = this.getEnvSecret() || this.persisted.secret;
    if (!provided || !activeSecret) return false;
    const a = Buffer.from(provided.trim(), 'utf8');
    const b = Buffer.from(activeSecret, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  public regenerateSecret(): string {
    const envSecret = this.getEnvSecret();
    if (envSecret) {
      this.persisted.secret = envSecret;
      this.addLog('WEB', 'الرمز ثابت عبر متغير البيئة BRIDGE_SECRET في الاستضافة.');
      return envSecret;
    }
    this.persisted.secret = crypto.randomBytes(18).toString('hex');
    this.saveData();
    this.addLog('WEB', 'تم توليد رمز ربط جديد (Bridge Token).');
    return this.persisted.secret;
  }

  private addLog(serverId: string, message: string) {
    const timestamp = new Date().toLocaleTimeString('en-GB', { hour12: false });
    this.logs.unshift({
      id: crypto.randomUUID(),
      timestamp,
      serverId,
      message,
    });
    if (this.logs.length > 50) {
      this.logs.length = 50;
    }
  }

  public handlePluginSync(body: {
    serverId?: string;
    pluginName?: string;
    tps?: number;
    ramUsedMb?: number;
    ramMaxMb?: number;
    onlineCount?: number;
    maxPlayers?: number;
    clearLagEnabled?: boolean;
    clearLagIntervalSeconds?: number;
    players?: LivePlayerSnapshot[];
    ranks?: BridgeRankDef[];
    reportedPlayerRanks?: Array<{ uuid?: string; name?: string; rankId?: string }>;
    reportedEvents?: Array<{
      type: 'SET_RANK' | 'RESET_RANK' | 'RESET_ALL_RANKS' | 'CREATE_RANK' | 'DELETE_RANK';
      payload: Record<string, unknown>;
    }>;
    ackedIds?: string[];
  }) {
    const serverId = String(body.serverId || 'smp')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '') || 'smp';

    // Remove acked commands for this server
    if (Array.isArray(body.ackedIds) && body.ackedIds.length > 0) {
      const ackSet = new Set(body.ackedIds);
      const q = this.commandQueue.get(serverId) ?? [];
      this.commandQueue.set(
        serverId,
        q.filter((c) => !ackSet.has(c.id))
      );
    }

    // Apply any rank events initiated in-game on this server (e.g. via Hidden Menu)
    let dirty = false;
    if (Array.isArray(body.reportedEvents)) {
      for (const ev of body.reportedEvents) {
        if (!ev || !ev.type) continue;
        if (ev.type === 'RESET_ALL_RANKS') {
          this.persisted.resetEpoch = Math.max(this.persisted.resetEpoch + 1, Date.now());
          this.persisted.playerRanksByName = {};
          this.persisted.playerRanksByUuid = {};
          dirty = true;
          this.addLog(serverId, 'تم تصفير جميع الرتب من السيرفر ومزامنتها مع الشبكة.');
        } else if (ev.type === 'SET_RANK') {
          const name = String(ev.payload?.name ?? '').trim();
          const uuid = String(ev.payload?.uuid ?? '').trim();
          const rankId = String(ev.payload?.rankId ?? '').trim();
          if (rankId) {
            if (rankId.toLowerCase() === 'member') {
              if (name) delete this.persisted.playerRanksByName[name.toLowerCase()];
              if (uuid) delete this.persisted.playerRanksByUuid[uuid];
            } else {
              if (name) this.persisted.playerRanksByName[name.toLowerCase()] = rankId;
              if (uuid) this.persisted.playerRanksByUuid[uuid] = rankId;
            }
            dirty = true;
            this.addLog(serverId, `تعيين رتبة ${rankId} للاعب ${name || uuid}`);
          }
        } else if (ev.type === 'RESET_RANK') {
          const name = String(ev.payload?.name ?? '').trim();
          const uuid = String(ev.payload?.uuid ?? '').trim();
          if (name) delete this.persisted.playerRanksByName[name.toLowerCase()];
          if (uuid) delete this.persisted.playerRanksByUuid[uuid];
          dirty = true;
          this.addLog(serverId, `إعادة رتبة ${name || uuid} إلى Member`);
        } else if (ev.type === 'CREATE_RANK') {
          const rank = this.sanitizeRankDef(ev.payload);
          if (rank) {
            this.persisted.ranks[rank.id] = rank;
            dirty = true;
            this.addLog(serverId, `إنشاء رتبة جديدة عبر الشبكة: ${rank.id}`);
          }
        } else if (ev.type === 'DELETE_RANK') {
          const rankId = String(ev.payload?.id ?? '').trim();
          if (rankId && rankId.toLowerCase() !== 'member') {
            delete this.persisted.ranks[rankId];
            dirty = true;
            this.addLog(serverId, `حذف رتبة: ${rankId}`);
          }
        }
      }
    }

    // Merge server's rank definitions if not already present (never overwrite newer custom edits blindly)
    if (Array.isArray(body.ranks)) {
      for (const rawRank of body.ranks) {
        const clean = this.sanitizeRankDef(rawRank as unknown as Record<string, unknown>);
        if (clean && !this.persisted.ranks[clean.id]) {
          this.persisted.ranks[clean.id] = clean;
          dirty = true;
        }
      }
    }

    // Merge non-default player ranks reported by plugin when central store has no entry yet
    if (Array.isArray(body.reportedPlayerRanks)) {
      for (const pr of body.reportedPlayerRanks) {
        const name = String(pr.name ?? '').trim().toLowerCase();
        const uuid = String(pr.uuid ?? '').trim();
        const rankId = String(pr.rankId ?? '').trim();
        if (!rankId || rankId.toLowerCase() === 'member') continue;
        if (name && !this.persisted.playerRanksByName[name]) {
          this.persisted.playerRanksByName[name] = rankId;
          dirty = true;
        }
        if (uuid && !this.persisted.playerRanksByUuid[uuid]) {
          this.persisted.playerRanksByUuid[uuid] = rankId;
          dirty = true;
        }
      }
    }

    if (dirty) {
      this.saveData();
    }

    const players: LivePlayerSnapshot[] = Array.isArray(body.players)
      ? body.players.map((p) => ({
          uuid: String(p.uuid ?? ''),
          name: String(p.name ?? 'Unknown'),
          serverId,
          world: String(p.world ?? 'world'),
          x: Number(p.x ?? 0),
          y: Number(p.y ?? 64),
          z: Number(p.z ?? 0),
          health: Number(p.health ?? 20),
          maxHealth: Number(p.maxHealth ?? 20),
          food: Number(p.food ?? 20),
          level: Number(p.level ?? 0),
          gameMode: String(p.gameMode ?? 'SURVIVAL'),
          ping: Number(p.ping ?? 0),
          isOp: Boolean(p.isOp),
          frozen: Boolean(p.frozen),
          vanished: Boolean(p.vanished),
          rankId:
            this.persisted.playerRanksByName[String(p.name ?? '').trim().toLowerCase()] ||
            this.persisted.playerRanksByUuid[String(p.uuid ?? '').trim()] ||
            String(p.rankId ?? 'Member'),
          balance: Number(p.balance ?? 0),
          teamName: String(p.teamName ?? 'None'),
          homesCount: Number(p.homesCount ?? 0),
          inventory: Array.isArray(p.inventory) ? p.inventory : [],
          enderChest: Array.isArray(p.enderChest) ? p.enderChest : [],
        }))
      : [];

    const firstTime = !this.servers.has(serverId);
    this.servers.set(serverId, {
      serverId,
      pluginName: String(body.pluginName ?? 'PaperPlugin'),
      tps: Number(body.tps ?? 20),
      ramUsedMb: Number(body.ramUsedMb ?? 0),
      ramMaxMb: Number(body.ramMaxMb ?? 0),
      onlineCount: Number(body.onlineCount ?? players.length),
      maxPlayers: Number(body.maxPlayers ?? 100),
      clearLagEnabled: Boolean(body.clearLagEnabled),
      clearLagIntervalSeconds: Number(body.clearLagIntervalSeconds ?? 300),
      lastSeenAt: Date.now(),
      players,
    });

    if (firstTime) {
      this.addLog(serverId, `اتصل السيرفر (${serverId}) بالموقع بنجاح.`);
    }

    const pending = this.commandQueue.get(serverId) ?? [];

    return {
      ok: true,
      serverId,
      resetEpoch: this.persisted.resetEpoch,
      ranks: Object.values(this.persisted.ranks).sort((a, b) => a.weight - b.weight),
      playerRanksByName: this.persisted.playerRanksByName,
      playerRanksByUuid: this.persisted.playerRanksByUuid,
      commands: pending,
    };
  }

  private sanitizeRankDef(raw: Record<string, unknown> | undefined): BridgeRankDef | null {
    if (!raw) return null;
    const rawId = String(raw.id ?? '').trim().replace(/[^A-Za-z0-9_-]/g, '');
    if (!rawId || rawId.length > 24) return null;
    const tabColor = String(raw.tabColor ?? '&b').trim().slice(0, 12) || '&b';
    const displayName = String(raw.displayName ?? `${tabColor}${rawId}`).trim().slice(0, 64);
    const pillPrefix = String(raw.pillPrefix ?? `${tabColor}▌&l ${rawId.toUpperCase()} ${tabColor}▐ `).slice(0, 80);
    const mat = String(raw.material ?? 'DIAMOND').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '') || 'DIAMOND';
    const weight = Math.max(1, Math.min(100, Number(raw.weight ?? 2) || 2));
    const homesLimit = Math.max(1, Math.min(100, Number(raw.homesLimit ?? 5) || 5));
    const tradeSlots = Math.max(1, Math.min(12, Number(raw.tradeSlots ?? 6) || 6));
    const upgradeCost = Number.isFinite(Number(raw.upgradeCost)) ? Number(raw.upgradeCost) : -1;
    const isStaff = Boolean(raw.isStaff);
    const isAdmin = Boolean(raw.isAdmin);
    return {
      id: rawId,
      weight,
      displayName,
      pillPrefix,
      tabColor,
      material: mat,
      homesLimit,
      tradeSlots,
      upgradeCost,
      isStaff,
      isAdmin,
    };
  }

  public enqueueCommand(
    targetServer: string,
    type: BridgeCommand['type'],
    payload: Record<string, string | number | boolean>
  ): BridgeCommand {
    const cmd: BridgeCommand = {
      id: crypto.randomUUID(),
      targetServer,
      type,
      payload,
      createdAt: Date.now(),
    };

    const targets =
      targetServer === 'ALL'
        ? Array.from(new Set(['smp', 'lobby', ...this.servers.keys()]))
        : [targetServer];

    for (const srv of targets) {
      const list = this.commandQueue.get(srv) ?? [];
      list.push(cmd);
      if (list.length > 100) list.shift();
      this.commandQueue.set(srv, list);
    }

    return cmd;
  }

  public webSetRank(playerName: string, uuid: string | undefined, rankId: string) {
    const cleanName = playerName.trim();
    const cleanRank = rankId.trim();
    if (!cleanName && !uuid) throw new Error('يرجى تحديد اسم اللاعب');
    if (!this.persisted.ranks[cleanRank] && cleanRank.toLowerCase() !== 'member') {
      throw new Error(`الرتبة غير موجودة: ${cleanRank}`);
    }

    if (cleanRank.toLowerCase() === 'member') {
      if (cleanName) delete this.persisted.playerRanksByName[cleanName.toLowerCase()];
      if (uuid) delete this.persisted.playerRanksByUuid[uuid];
      this.saveData();
      this.enqueueCommand('ALL', 'RESET_RANK', { name: cleanName, uuid: uuid ?? '' });
      this.addLog('WEB', `إعادة رتبة ${cleanName || uuid} إلى Member عبر الشبكة`);
      return;
    }

    if (cleanName) this.persisted.playerRanksByName[cleanName.toLowerCase()] = cleanRank;
    if (uuid) this.persisted.playerRanksByUuid[uuid] = cleanRank;
    this.saveData();
    this.enqueueCommand('ALL', 'SET_RANK', { name: cleanName, uuid: uuid ?? '', rankId: cleanRank });
    this.addLog('WEB', `منح رتبة ${cleanRank} للاعب ${cleanName || uuid} عبر الشبكة`);
  }

  public webResetAllRanks() {
    this.persisted.resetEpoch = Math.max(this.persisted.resetEpoch + 1, Date.now());
    this.persisted.playerRanksByName = {};
    this.persisted.playerRanksByUuid = {};
    this.saveData();
    this.enqueueCommand('ALL', 'RESET_ALL_RANKS', { epoch: this.persisted.resetEpoch });
    this.addLog('WEB', 'تم تصفير جميع الرتب عبر جميع السيرفرات.');
  }

  public webCreateRank(raw: Record<string, unknown>) {
    const clean = this.sanitizeRankDef(raw);
    if (!clean) throw new Error('اسم الرتبة غير صالح (استخدم حروفاً إنجليزية وأرقاماً فقط)');
    this.persisted.ranks[clean.id] = clean;
    this.saveData();
    this.enqueueCommand('ALL', 'CREATE_RANK', {
      id: clean.id,
      weight: clean.weight,
      displayName: clean.displayName,
      pillPrefix: clean.pillPrefix,
      tabColor: clean.tabColor,
      material: clean.material,
      homesLimit: clean.homesLimit,
      tradeSlots: clean.tradeSlots,
      upgradeCost: clean.upgradeCost,
      isStaff: clean.isStaff,
      isAdmin: clean.isAdmin,
    });
    this.addLog('WEB', `تم إنشاء/تحديث رتبة ${clean.id} ومزامنتها مع كل السيرفرات`);
    return clean;
  }

  public webDeleteRank(rankId: string) {
    const clean = rankId.trim();
    if (!clean || clean.toLowerCase() === 'member') {
      throw new Error('لا يمكن حذف رتبة Member الافتراضية');
    }
    delete this.persisted.ranks[clean];
    for (const [k, v] of Object.entries(this.persisted.playerRanksByName)) {
      if (v.toLowerCase() === clean.toLowerCase()) delete this.persisted.playerRanksByName[k];
    }
    for (const [k, v] of Object.entries(this.persisted.playerRanksByUuid)) {
      if (v.toLowerCase() === clean.toLowerCase()) delete this.persisted.playerRanksByUuid[k];
    }
    this.saveData();
    this.enqueueCommand('ALL', 'DELETE_RANK', { id: clean });
    this.addLog('WEB', `تم حذف رتبة ${clean} من جميع السيرفرات`);
  }

  public getDashboardSnapshot() {
    const now = Date.now();
    const serverList = Array.from(this.servers.values()).map((srv) => ({
      ...srv,
      connected: now - srv.lastSeenAt < 10_000,
      secondsAgo: Math.max(0, Math.round((now - srv.lastSeenAt) / 1000)),
    }));

    return {
      secret: this.getEnvSecret() || this.persisted.secret,
      storageMode: this.getStorageMode(),
      resetEpoch: this.persisted.resetEpoch,
      ranks: Object.values(this.persisted.ranks).sort((a, b) => a.weight - b.weight),
      playerRanksByName: this.persisted.playerRanksByName,
      servers: serverList,
      logs: this.logs,
    };
  }
}
