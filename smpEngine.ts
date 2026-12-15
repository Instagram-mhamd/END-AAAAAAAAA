import { randomUUID } from 'node:crypto';
import {
  RANKS,
  SERVER_CONFIG,
  SHOP_CATEGORIES,
  SPAWNER_DROP_MAP,
  findShopItemByMaterial,
  formatMoney,
  parseAmount,
  parseDurationSeconds,
} from './pluginData.js';
import type {
  AuctionListing,
  BountyEntry,
  ChatLogEntry,
  InventoryItem,
  PlayerProfile,
  RankId,
  ServerStateSnapshot,
  ShopItem,
  SmartSpawner,
  Team,
  TeamInvite,
  TpaRequest,
} from './types.js';

export class SmpCoreEngine {
  private players = new Map<string, PlayerProfile>();
  private auctions: AuctionListing[] = [];
  private bounties = new Map<string, number>();
  private teams = new Map<string, Team>();
  private teamInvites = new Map<string, TeamInvite>();
  private tpaRequests: TpaRequest[] = [];
  private spawners = new Map<string, SmartSpawner>();
  private chatLog: ChatLogEntry[] = [];
  private clearLagEnabled = false;
  private clearLagIntervalSeconds = SERVER_CONFIG.clearlag.intervalSeconds;
  private clearLagSecondsRemaining = SERVER_CONFIG.clearlag.intervalSeconds;
  private groundItemsCount = 14;
  private spawnerTickAccumulator = 0;
  private shulkerBox: InventoryItem[] = [];

  constructor() {
    this.seedInitialState();
    this.startLoop();
  }

  private addLog(channel: ChatLogEntry['channel'], message: string) {
    const entry: ChatLogEntry = {
      id: randomUUID(),
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      channel,
      message,
    };
    this.chatLog.unshift(entry);
    if (this.chatLog.length > 60) {
      this.chatLog.length = 60;
    }
  }

  private findShopItem(idOrMaterial: string): ShopItem | undefined {
    for (const cat of SHOP_CATEGORIES) {
      const byId = cat.items.find((i) => i.id === idOrMaterial);
      if (byId) return byId;
    }
    return findShopItemByMaterial(idOrMaterial);
  }

  private seedInitialState() {
    const p1: PlayerProfile = {
      uuid: '11111111-1111-1111-1111-111111111111',
      name: 'Abdulrahman',
      rankId: 'Owner',
      isOp: true,
      balance: 1_250_000,
      online: true,
      banned: false,
      kills: 42,
      deaths: 3,
      ping: 18,
      gamemode: 'SURVIVAL',
      health: 20,
      food: 20,
      xp: 480,
      world: 'world',
      x: 120,
      y: 68,
      z: -42,
      ip: '10.0.0.1',
      frozen: false,
      vanished: false,
      homes: [
        { name: 'base', world: 'world', x: 120, y: 68, z: -42 },
        { name: 'netherhub', world: 'world_nether', x: 15, y: 118, z: -5 },
      ],
      inventory: [
        { id: randomUUID(), material: 'DIAMOND', name: 'ألماس', amount: 32 },
        { id: randomUUID(), material: 'EMERALD', name: 'إيميرالد', amount: 16 },
        { id: randomUUID(), material: 'GOLDEN_APPLE', name: 'تفاحة ذهبية', amount: 4 },
        {
          id: randomUUID(),
          material: 'SPAWNER',
          name: 'Iron Golem Spawner',
          amount: 16,
          spawnerType: 'IRON_GOLEM',
        },
      ],
      enderChest: [
        { id: randomUUID(), material: 'NETHERITE_INGOT', name: 'نيذرايت', amount: 6 },
        { id: randomUUID(), material: 'ELYTRA', name: 'أجنحة إليترا', amount: 1 },
      ],
      settings: {
        acceptTpa: true,
        acceptTrade: true,
        acceptPrivateMessages: true,
        nightVision: true,
        showScoreboard: true,
      },
    };

    const p2: PlayerProfile = {
      uuid: '22222222-2222-2222-2222-222222222222',
      name: 'Ahmed',
      rankId: 'Admin',
      isOp: false,
      balance: 84_500,
      online: true,
      banned: false,
      kills: 19,
      deaths: 7,
      ping: 42,
      gamemode: 'SURVIVAL',
      health: 18,
      food: 16,
      xp: 120,
      world: 'world',
      x: -340,
      y: 72,
      z: 510,
      ip: '10.0.0.14',
      frozen: false,
      vanished: false,
      homes: [{ name: 'farm', world: 'world', x: -340, y: 72, z: 510 }],
      inventory: [
        { id: randomUUID(), material: 'IRON_INGOT', name: 'حديد', amount: 64 },
        { id: randomUUID(), material: 'BONE', name: 'عظم', amount: 48 },
      ],
      enderChest: [{ id: randomUUID(), material: 'TOTEM_OF_UNDYING', name: 'توتيم الخلود', amount: 1 }],
      settings: {
        acceptTpa: true,
        acceptTrade: true,
        acceptPrivateMessages: true,
        nightVision: false,
        showScoreboard: true,
      },
    };

    const p3: PlayerProfile = {
      uuid: '33333333-3333-3333-3333-333333333333',
      name: 'Sara',
      rankId: 'VIP',
      isOp: false,
      balance: 62_000,
      online: true,
      banned: false,
      kills: 12,
      deaths: 5,
      ping: 35,
      gamemode: 'SURVIVAL',
      health: 20,
      food: 19,
      xp: 90,
      world: 'world_nether',
      x: 88,
      y: 64,
      z: -210,
      ip: '10.0.0.22',
      frozen: false,
      vanished: false,
      homes: [{ name: 'fortress', world: 'world_nether', x: 88, y: 64, z: -210 }],
      inventory: [
        { id: randomUUID(), material: 'ENDER_PEARL', name: 'لؤلؤة الإندر', amount: 16 },
        { id: randomUUID(), material: 'GOLD_INGOT', name: 'ذهب', amount: 40 },
      ],
      enderChest: [{ id: randomUUID(), material: 'BEACON', name: 'منارة (Beacon)', amount: 1 }],
      settings: {
        acceptTpa: true,
        acceptTrade: true,
        acceptPrivateMessages: true,
        nightVision: false,
        showScoreboard: true,
      },
    };

    const p4: PlayerProfile = {
      uuid: '44444444-4444-4444-4444-444444444444',
      name: 'Omar',
      rankId: 'Member',
      isOp: false,
      balance: 54_200,
      online: true,
      banned: false,
      kills: 4,
      deaths: 11,
      ping: 67,
      gamemode: 'SURVIVAL',
      health: 14,
      food: 12,
      xp: 45,
      world: 'world',
      x: 910,
      y: 65,
      z: 220,
      ip: '10.0.0.39',
      frozen: false,
      vanished: false,
      homes: [{ name: 'camp', world: 'world', x: 910, y: 65, z: 220 }],
      inventory: [
        { id: randomUUID(), material: 'WHEAT', name: 'قمح', amount: 64 },
        { id: randomUUID(), material: 'COAL', name: 'فحم', amount: 32 },
      ],
      enderChest: [],
      settings: {
        acceptTpa: true,
        acceptTrade: true,
        acceptPrivateMessages: true,
        nightVision: false,
        showScoreboard: true,
      },
    };

    [p1, p2, p3, p4].forEach((p) => this.players.set(p.uuid, p));

    this.shulkerBox = [
      { id: randomUUID(), material: 'DIAMOND', name: 'ألماس', amount: 64 },
      { id: randomUUID(), material: 'EMERALD', name: 'إيميرالد', amount: 32 },
      { id: randomUUID(), material: 'IRON_INGOT', name: 'حديد', amount: 64 },
      { id: randomUUID(), material: 'BLAZE_ROD', name: 'عصا البليز', amount: 48 },
    ];

    this.teams.set('royals', {
      id: 'royals',
      name: 'Royals',
      leaderUuid: p1.uuid,
      members: [p1.uuid, p2.uuid],
    });

    this.bounties.set(p4.uuid, 1500);
    this.bounties.set(p3.uuid, 5000);

    const now = Date.now();
    this.auctions.push(
      {
        id: randomUUID(),
        sellerUuid: p2.uuid,
        sellerName: p2.name,
        item: { id: randomUUID(), material: 'TOTEM_OF_UNDYING', name: 'توتيم الخلود', amount: 1 },
        price: 7800,
        expiresAt: now + 36 * 3600_000,
      },
      {
        id: randomUUID(),
        sellerUuid: p3.uuid,
        sellerName: p3.name,
        item: { id: randomUUID(), material: 'DIAMOND', name: 'ألماس', amount: 16 },
        price: 9200,
        expiresAt: now + 42 * 3600_000,
      },
      {
        id: randomUUID(),
        sellerUuid: p1.uuid,
        sellerName: p1.name,
        item: { id: randomUUID(), material: 'ELYTRA', name: 'أجنحة إليترا', amount: 1 },
        price: 22000,
        expiresAt: now + 47 * 3600_000,
      },
    );

    this.spawners.set('world;125;66;-40', {
      key: 'world;125;66;-40',
      world: 'world',
      x: 125,
      y: 66,
      z: -40,
      entityType: 'BLAZE',
      stackSize: 8,
      storedXp: 384,
      storedLoot: { BLAZE_ROD: 48 },
    });

    this.spawners.set('world;128;66;-40', {
      key: 'world;128;66;-40',
      world: 'world',
      x: 128,
      y: 66,
      z: -40,
      entityType: 'IRON_GOLEM',
      stackSize: 64,
      storedXp: 768,
      storedLoot: { IRON_INGOT: 128 },
    });

    this.addLog('SYSTEM', 'DEV ABDULRAHMAN SMP Core enabled successfully.');
  }

  private startLoop() {
    setInterval(() => {
      if (this.clearLagEnabled) {
        this.clearLagSecondsRemaining -= 1;
        if (this.clearLagSecondsRemaining <= 0) {
          this.groundItemsCount = Math.floor(Math.random() * 10) + 4;
          this.clearLagSecondsRemaining = this.clearLagIntervalSeconds;
        }
      }

      this.spawnerTickAccumulator += 1;
      if (this.spawnerTickAccumulator >= SERVER_CONFIG.spawners.virtualTickIntervalSeconds) {
        this.spawnerTickAccumulator = 0;
        for (const sp of this.spawners.values()) {
          const rolls = sp.stackSize;
          sp.storedXp += rolls * SERVER_CONFIG.spawners.xpPerMob;
          const drop = SPAWNER_DROP_MAP[sp.entityType] ?? { material: 'BONE', name: 'عظم' };
          const currentTotal = Object.values(sp.storedLoot).reduce((a, b) => a + b, 0);
          if (currentTotal < SERVER_CONFIG.spawners.maxStoredItems) {
            const add = Math.min(rolls, SERVER_CONFIG.spawners.maxStoredItems - currentTotal);
            sp.storedLoot[drop.material] = (sp.storedLoot[drop.material] ?? 0) + add;
          }
        }
      }
    }, 1000);
  }

  private getPlayerOrThrow(uuid: string): PlayerProfile {
    const p = this.players.get(uuid);
    if (!p) throw new Error('اللاعب غير موجود.');
    return p;
  }

  private getHierarchyTier(p: PlayerProfile): number {
    if (p.isOp || p.rankId === 'Owner') return 3; // Highest
    if (p.rankId === 'Admin') return 2;
    return 1; // Normal players
  }

  private isAdminOrOwner(p: PlayerProfile): boolean {
    return this.getHierarchyTier(p) >= 2;
  }

  private isOwnerOrOp(p: PlayerProfile): boolean {
    return this.getHierarchyTier(p) >= 3;
  }

  private assertCanModerate(actor: PlayerProfile, target: PlayerProfile) {
    const actorTier = this.getHierarchyTier(actor);
    if (actorTier < 2) {
      throw new Error('ليست لديك صلاحية الوصول للوحة الإدارة.');
    }
    if (actor.uuid === target.uuid) return;
    if (actorTier === 2 && this.getHierarchyTier(target) >= 2) {
      throw new Error('حماية الرتب: لا يمكنك كأدمن تنفيذ أي إجراء إداري على أدمن آخر أو أونر/OP!');
    }
  }

  private giveInventoryItem(
    player: PlayerProfile,
    material: string,
    name: string,
    amount: number,
    spawnerType?: string,
  ) {
    let remaining = amount;
    for (const slot of player.inventory) {
      if (slot.material === material && slot.spawnerType === spawnerType && slot.amount < 64) {
        const add = Math.min(64 - slot.amount, remaining);
        slot.amount += add;
        remaining -= add;
        if (remaining <= 0) return;
      }
    }
    while (remaining > 0) {
      const stack = Math.min(64, remaining);
      player.inventory.push({
        id: randomUUID(),
        material,
        name,
        amount: stack,
        spawnerType,
      });
      remaining -= stack;
    }
  }

  public getSnapshot(): ServerStateSnapshot {
    const bounties: BountyEntry[] = Array.from(this.bounties.entries())
      .map(([targetUuid, amount]) => ({
        targetUuid,
        targetName: this.players.get(targetUuid)?.name ?? 'Unknown',
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);

    const now = Date.now();
    this.auctions = this.auctions.filter((a) => a.expiresAt > now);

    const mem = process.memoryUsage();
    const ramUsedMb = Math.max(128, Math.round(mem.rss / (1024 * 1024)));
    const ramMaxMb = 4096;

    return {
      serverIp: SERVER_CONFIG.serverIp,
      clearLagEnabled: this.clearLagEnabled,
      clearLagSecondsRemaining: this.clearLagSecondsRemaining,
      clearLagIntervalSeconds: this.clearLagIntervalSeconds,
      ramUsedMb,
      ramMaxMb,
      shulkerBox: this.shulkerBox,
      players: Array.from(this.players.values()),
      auctions: this.auctions,
      bounties,
      teams: Array.from(this.teams.values()),
      teamInvites: Array.from(this.teamInvites.values()),
      tpaRequests: this.tpaRequests,
      spawners: Array.from(this.spawners.values()),
      chatLog: this.chatLog,
    };
  }

  public buyShopItem(playerUuid: string, itemIdOrMaterial: string, quantity: number) {
    const player = this.getPlayerOrThrow(playerUuid);
    const shopItem = this.findShopItem(itemIdOrMaterial);
    if (!shopItem) throw new Error('الغرض غير موجود في المتجر.');
    const qty = Math.max(1, Math.min(64, Math.floor(quantity)));
    const total = shopItem.buyPrice * qty;
    if (player.balance < total) {
      throw new Error(`رصيدك غير كافٍ. المطلوب ${formatMoney(total)}`);
    }
    player.balance -= total;
    this.giveInventoryItem(player, shopItem.material, shopItem.name, qty, shopItem.spawnerType);
    const label = shopItem.spawnerType ? `${shopItem.name} (${shopItem.spawnerType})` : shopItem.name;
    return { message: `تم شراء ${qty}x ${label} مقابل ${formatMoney(total)}` };
  }

  public placeFullStackSpawner(playerUuid: string, itemId: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const idx = player.inventory.findIndex((i) => i.id === itemId && i.material === 'SPAWNER');
    if (idx === -1) throw new Error('اختر سبونر من حقيبتك أولاً.');
    const [spawnerItem] = player.inventory.splice(idx, 1);
    const entityType = spawnerItem.spawnerType || 'ZOMBIE';
    const stackSize = Math.min(SERVER_CONFIG.spawners.maxStackSize, Math.max(1, spawnerItem.amount));
    const key = `${player.world};${player.x + Math.floor(Math.random() * 8) + 1};${player.y};${player.z}`;
    this.spawners.set(key, {
      key,
      world: player.world,
      x: player.x + 2,
      y: player.y,
      z: player.z,
      entityType,
      stackSize,
      storedXp: 0,
      storedLoot: {},
    });
    return { message: `تم وضع ${stackSize}x ${entityType} Spawner دفعة واحدة بدون إزعاج في الشات.` };
  }

  public sellInventorySlot(playerUuid: string, itemId: string, sellAllOfMaterial = false) {
    const player = this.getPlayerOrThrow(playerUuid);
    const target = player.inventory.find((i) => i.id === itemId);
    if (!target) throw new Error('الغرض غير موجود في الحقيبة.');
    if (target.material === 'SPAWNER') throw new Error('لا يمكن بيع السبونرات هنا.');
    const shopItem = findShopItemByMaterial(target.material);
    if (!shopItem || shopItem.sellPrice <= 0) {
      throw new Error('هذا الغرض غير قابل للبيع في المتجر.');
    }

    let soldCount = 0;
    if (sellAllOfMaterial) {
      player.inventory = player.inventory.filter((i) => {
        if (i.material === target.material) {
          soldCount += i.amount;
          return false;
        }
        return true;
      });
    } else {
      soldCount = target.amount;
      player.inventory = player.inventory.filter((i) => i.id !== itemId);
    }

    const earned = soldCount * shopItem.sellPrice;
    player.balance += earned;
    return { message: `تم بيع ${soldCount}x ${shopItem.name} مقابل ${formatMoney(earned)}` };
  }

  public sellAllSellable(playerUuid: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    let earned = 0;
    let sold = 0;
    const kept: InventoryItem[] = [];
    for (const item of player.inventory) {
      const shopItem = findShopItemByMaterial(item.material);
      if (item.material !== 'SPAWNER' && shopItem && shopItem.sellPrice > 0) {
        earned += shopItem.sellPrice * item.amount;
        sold += item.amount;
      } else {
        kept.push(item);
      }
    }
    if (sold === 0) throw new Error('لا توجد أغراض قابلة للبيع في الحقيبة.');
    player.inventory = kept;
    player.balance += earned;
    return { message: `تم بيع ${sold} غرضاً مقابل ${formatMoney(earned)}` };
  }

  public sellFixShulkerBox(playerUuid: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    if (!this.isOwnerOrOp(player)) {
      throw new Error('أمر /sellfix سري ومخصص للأونر والـ OP فقط.');
    }
    if (this.shulkerBox.length === 0) {
      throw new Error('صندوق الشلكر فارغ حالياً (أعد تعبئته للمحاكاة).');
    }
    let earned = 0;
    let sold = 0;
    const kept: InventoryItem[] = [];
    for (const item of this.shulkerBox) {
      const shopItem = findShopItemByMaterial(item.material);
      if (shopItem && shopItem.sellPrice > 0) {
        earned += shopItem.sellPrice * item.amount;
        sold += item.amount;
      } else {
        kept.push(item);
      }
    }
    if (sold === 0) throw new Error('لا توجد أغراض قابلة للبيع داخل الشلكر.');
    this.shulkerBox = kept;
    player.balance += earned;
    return {
      message: `[SellFix] تم بيع ${sold} غرضاً من داخل الشلكر بدون كسره مقابل ${formatMoney(earned)}!`,
    };
  }

  public refillSampleShulker(playerUuid: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    if (!this.isOwnerOrOp(player)) throw new Error('مخصص للأونر والـ OP فقط.');
    this.shulkerBox = [
      { id: randomUUID(), material: 'DIAMOND', name: 'ألماس', amount: 64 },
      { id: randomUUID(), material: 'EMERALD', name: 'إيميرالد', amount: 32 },
      { id: randomUUID(), material: 'GOLD_INGOT', name: 'ذهب', amount: 64 },
      { id: randomUUID(), material: 'IRON_INGOT', name: 'حديد', amount: 64 },
    ];
    return { message: 'تمت تعبئة صندوق الشلكر التجريبي بالمعادن.' };
  }

  public listAuctionItem(playerUuid: string, itemId: string, rawPrice: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const price = parseAmount(rawPrice);
    if (Number.isNaN(price) || price < SERVER_CONFIG.auction.minPrice) {
      throw new Error(`أقل سعر للعرض هو ${formatMoney(SERVER_CONFIG.auction.minPrice)}`);
    }
    const currentCount = this.auctions.filter((a) => a.sellerUuid === playerUuid).length;
    if (currentCount >= SERVER_CONFIG.auction.maxListingsPerPlayer) {
      throw new Error(`وصلت للحد الأقصى للعروض في المزاد (${SERVER_CONFIG.auction.maxListingsPerPlayer}).`);
    }
    const idx = player.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) throw new Error('الغرض غير موجود في حقيبتك.');
    const [item] = player.inventory.splice(idx, 1);
    const listing: AuctionListing = {
      id: randomUUID(),
      sellerUuid: player.uuid,
      sellerName: player.name,
      item,
      price,
      expiresAt: Date.now() + SERVER_CONFIG.auction.listingDurationHours * 3600_000,
    };
    this.auctions.unshift(listing);
    return { message: `تم عرض الغرض في المزاد بسعر ${formatMoney(price)}` };
  }

  public buyOrCancelAuction(buyerUuid: string, listingId: string) {
    const buyer = this.getPlayerOrThrow(buyerUuid);
    const idx = this.auctions.findIndex((a) => a.id === listingId);
    if (idx === -1) throw new Error('هذا العرض لم يعد متوفراً.');
    const listing = this.auctions[idx];

    if (listing.sellerUuid === buyer.uuid) {
      this.auctions.splice(idx, 1);
      this.giveInventoryItem(
        buyer,
        listing.item.material,
        listing.item.name,
        listing.item.amount,
        listing.item.spawnerType,
      );
      return { message: 'تم سحب الغرض وإعادته إلى حقيبتك.' };
    }

    if (buyer.balance < listing.price) {
      throw new Error('رصيدك غير كافٍ لشراء هذا الغرض.');
    }
    buyer.balance -= listing.price;
    const seller = this.players.get(listing.sellerUuid);
    if (seller) seller.balance += listing.price;
    this.auctions.splice(idx, 1);
    this.giveInventoryItem(
      buyer,
      listing.item.material,
      listing.item.name,
      listing.item.amount,
      listing.item.spawnerType,
    );
    return { message: `تم شراء ${listing.item.name} مقابل ${formatMoney(listing.price)}` };
  }

  public placeBounty(placerUuid: string, targetUuid: string, rawAmount: string) {
    const placer = this.getPlayerOrThrow(placerUuid);
    const target = this.getPlayerOrThrow(targetUuid);
    const amount = parseAmount(rawAmount);
    if (Number.isNaN(amount) || amount < SERVER_CONFIG.bounty.minAmount) {
      throw new Error(`أقل مكافأة مسموحة هي ${formatMoney(SERVER_CONFIG.bounty.minAmount)}`);
    }
    if (placer.balance < amount) throw new Error('رصيدك غير كافٍ لوضع هذه المكافأة.');
    placer.balance -= amount;
    const total = (this.bounties.get(target.uuid) ?? 0) + amount;
    this.bounties.set(target.uuid, total);
    this.addLog(
      'BROADCAST',
      `وضع ${placer.name} مكافأة قدرها ${formatMoney(amount)} على رأس ${target.name} (الإجمالي: ${formatMoney(total)})`,
    );
    return { message: `تم وضع مكافأة ${formatMoney(amount)} على ${target.name}` };
  }

  public claimBounty(killerUuid: string, victimUuid: string) {
    if (killerUuid === victimUuid) throw new Error('لا يمكنك المطالبة بمكافأة نفسك.');
    const killer = this.getPlayerOrThrow(killerUuid);
    const victim = this.getPlayerOrThrow(victimUuid);
    const amount = this.bounties.get(victimUuid);
    if (!amount || amount <= 0) throw new Error('لا توجد مكافأة على هذا اللاعب.');
    this.bounties.delete(victimUuid);
    killer.balance += amount;
    killer.kills += 1;
    victim.deaths += 1;
    this.addLog(
      'BROADCAST',
      `حصل ${killer.name} على مكافأة قتل ${victim.name} بقيمة ${formatMoney(amount)}!`,
    );
    return { message: `تمت المطالبة بمكافأة ${formatMoney(amount)}!` };
  }

  public createTeam(leaderUuid: string, rawName: string) {
    const leader = this.getPlayerOrThrow(leaderUuid);
    for (const t of this.teams.values()) {
      if (t.members.includes(leaderUuid)) throw new Error('أنت بالفعل عضو في تيم!');
    }
    const clean = rawName.trim().replace(/[^A-Za-z0-9_\u0600-\u06FF]/g, '');
    if (clean.length < 2 || clean.length > 16) {
      throw new Error('اسم التيم يجب أن يكون بين 2 و 16 حرفاً.');
    }
    const id = clean.toLowerCase();
    if (this.teams.has(id)) throw new Error('يوجد تيم بهذا الاسم بالفعل.');
    const team: Team = { id, name: clean, leaderUuid, members: [leaderUuid] };
    this.teams.set(id, team);
    this.addLog('TEAM', `تم إنشاء التيم ${clean} بواسطة ${leader.name}`);
    return { message: `تم إنشاء التيم ${clean} بنجاح!` };
  }

  public inviteToTeam(senderUuid: string, targetUuid: string) {
    const sender = this.getPlayerOrThrow(senderUuid);
    const target = this.getPlayerOrThrow(targetUuid);
    const team = Array.from(this.teams.values()).find((t) => t.members.includes(senderUuid));
    if (!team) throw new Error('ليس لديك تيم.');
    if (team.leaderUuid !== senderUuid) throw new Error('فقط قائد التيم يمكنه إرسال الدعوات.');
    const targetInTeam = Array.from(this.teams.values()).some((t) => t.members.includes(targetUuid));
    if (targetInTeam) throw new Error('هذا اللاعب منضم بالفعل لتيم آخر.');
    this.teamInvites.set(targetUuid, {
      targetUuid,
      teamId: team.id,
      teamName: team.name,
      fromName: sender.name,
    });
    return { message: `تم إرسال دعوة انضمام إلى ${target.name}` };
  }

  public acceptTeamInvite(playerUuid: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const invite = this.teamInvites.get(playerUuid);
    if (!invite) throw new Error('ليست لديك دعوات تيم حالية.');
    this.teamInvites.delete(playerUuid);
    const team = this.teams.get(invite.teamId);
    if (!team) throw new Error('هذا التيم لم يعد موجوداً.');
    if (!team.members.includes(playerUuid)) team.members.push(playerUuid);
    this.addLog('TEAM', `انضم اللاعب ${player.name} إلى تيم ${team.name}!`);
    return { message: `انضممت إلى تيم ${team.name}` };
  }

  public leaveOrDisbandTeam(playerUuid: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const team = Array.from(this.teams.values()).find((t) => t.members.includes(playerUuid));
    if (!team) throw new Error('أنت لست في أي تيم.');
    if (team.leaderUuid === playerUuid) {
      this.teams.delete(team.id);
      return { message: `تم حل التيم ${team.name}` };
    }
    team.members = team.members.filter((m) => m !== playerUuid);
    return { message: `غادرت التيم ${team.name}` };
  }

  public sendTeamChat(playerUuid: string, message: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const team = Array.from(this.teams.values()).find((t) => t.members.includes(playerUuid));
    if (!team) throw new Error('أنت لست في تيم.');
    if (!message.trim()) throw new Error('الرسالة فارغة.');
    this.addLog('TEAM', `[Team: ${team.name}] ${player.name} » ${message.trim()}`);
    return { message: 'تم إرسال رسالة التيم.' };
  }

  public setHome(playerUuid: string, name: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const rank = RANKS[player.rankId];
    const clean = name.trim().toLowerCase();
    if (!clean) throw new Error('أدخل اسم المنزل.');
    const existing = player.homes.find((h) => h.name === clean);
    if (!existing && player.homes.length >= rank.homesLimit) {
      throw new Error(`وصلت للحد الأقصى للمنازل (${rank.homesLimit}) لرتبة ${rank.displayName}.`);
    }
    const home = { name: clean, world: player.world, x: player.x, y: player.y, z: player.z };
    if (existing) {
      Object.assign(existing, home);
    } else {
      player.homes.push(home);
    }
    return { message: `تم حفظ المنزل "${clean}"` };
  }

  public teleportHome(playerUuid: string, name: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const home = player.homes.find((h) => h.name === name);
    if (!home) throw new Error('المنزل غير موجود.');
    player.world = home.world;
    player.x = home.x;
    player.y = home.y;
    player.z = home.z;
    return { message: `تم الانتقال إلى ${home.name}` };
  }

  public deleteHome(playerUuid: string, name: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    player.homes = player.homes.filter((h) => h.name !== name);
    return { message: `تم حذف المنزل "${name}"` };
  }

  public randomTeleport(playerUuid: string, world: 'world' | 'world_nether' | 'world_the_end') {
    const player = this.getPlayerOrThrow(playerUuid);
    const min = SERVER_CONFIG.rtp.minRadius;
    const max = SERVER_CONFIG.rtp.maxRadius;
    const randCoord = () => {
      const dist = Math.floor(Math.random() * (max - min)) + min;
      return Math.random() < 0.5 ? -dist : dist;
    };
    player.world = world;
    player.x = randCoord();
    player.y = world === 'world_nether' ? 70 : 68;
    player.z = randCoord();
    return { message: `تم النقل العشوائي إلى (${player.x}, ${player.y}, ${player.z})` };
  }

  public upgradeRank(playerUuid: string) {
    const player = this.getPlayerOrThrow(playerUuid);
    const current = RANKS[player.rankId];
    const nextMap: Partial<Record<RankId, RankId>> = { Member: 'VIP', VIP: 'MVP' };
    const nextId = nextMap[current.id];
    if (!nextId) throw new Error('لا توجد ترقية شراء متاحة لرتبتك الحالية.');
    const nextRank = RANKS[nextId];
    if (player.balance < nextRank.upgradeCost) {
      throw new Error(`تحتاج ${formatMoney(nextRank.upgradeCost)} للترقية إلى ${nextRank.displayName}`);
    }
    player.balance -= nextRank.upgradeCost;
    player.rankId = nextRank.id;
    return { message: `تمت الترقية إلى رتبة ${nextRank.displayName}` };
  }

  public setRank(adminUuid: string, targetUuid: string, rankId: RankId) {
    const admin = this.getPlayerOrThrow(adminUuid);
    if (!this.isOwnerOrOp(admin)) {
      throw new Error('فقط الأونر أو الـ OP يمكنهم تعديل رتب اللاعبين.');
    }
    const target = this.getPlayerOrThrow(targetUuid);
    target.rankId = rankId;
    return { message: `تم تعيين رتبة ${target.name} إلى ${rankId} (بصمت)` };
  }

  public updateSettings(playerUuid: string, key: keyof PlayerProfile['settings']) {
    const player = this.getPlayerOrThrow(playerUuid);
    player.settings[key] = !player.settings[key];
    return { message: 'تم تحديث الإعدادات.' };
  }

  public spawnerAction(playerUuid: string, spawnerKey: string, action: 'xp' | 'collect' | 'sell') {
    const player = this.getPlayerOrThrow(playerUuid);
    const sp = this.spawners.get(spawnerKey);
    if (!sp) throw new Error('السبونر غير موجود.');

    if (action === 'xp') {
      if (sp.storedXp <= 0) throw new Error('لا توجد خبرة متجمعة حالياً.');
      const xp = sp.storedXp;
      player.xp += xp;
      sp.storedXp = 0;
      return { message: `تم جمع ${xp} XP!` };
    }

    if (action === 'collect') {
      const entries = Object.entries(sp.storedLoot).filter(([, c]) => c > 0);
      if (entries.length === 0) throw new Error('لا توجد غنائم متجمعة حالياً.');
      let total = 0;
      for (const [mat, count] of entries) {
        const dropInfo = findShopItemByMaterial(mat);
        this.giveInventoryItem(player, mat, dropInfo?.name ?? mat, count);
        total += count;
      }
      sp.storedLoot = {};
      return { message: `تم جمع ${total} غرضاً إلى حقيبتك!` };
    }

    const entries = Object.entries(sp.storedLoot).filter(([, c]) => c > 0);
    if (entries.length === 0) throw new Error('لا توجد غنائم للبيع حالياً.');
    let earned = 0;
    let count = 0;
    for (const [mat, amt] of entries) {
      const shopItem = findShopItemByMaterial(mat);
      if (shopItem && shopItem.sellPrice > 0) {
        earned += shopItem.sellPrice * amt;
        count += amt;
        delete sp.storedLoot[mat];
      }
    }
    if (count === 0) throw new Error('الغنائم المخزنة ليس لها سعر بيع.');
    player.balance += earned;
    return { message: `تم بيع ${count} غرضاً مقابل ${formatMoney(earned)}` };
  }

  public payPlayer(fromUuid: string, toUuid: string, rawAmount: string) {
    const from = this.getPlayerOrThrow(fromUuid);
    const to = this.getPlayerOrThrow(toUuid);
    if (fromUuid === toUuid) throw new Error('لا يمكنك التحويل لنفسك.');
    const amount = parseAmount(rawAmount);
    if (Number.isNaN(amount) || amount <= 0) throw new Error('مبلغ غير صالح.');
    if (from.balance < amount) throw new Error('رصيدك غير كافٍ.');
    from.balance -= amount;
    to.balance += amount;
    return { message: `تم تحويل ${formatMoney(amount)} إلى ${to.name}` };
  }

  public ownerEconomyAction(
    adminUuid: string,
    targetUuid: string,
    action: 'give' | 'take' | 'set',
    rawAmount: string,
  ) {
    const admin = this.getPlayerOrThrow(adminUuid);
    if (!this.isOwnerOrOp(admin)) throw new Error('هذه اللوحة مخصصة للأونر والـ OP فقط.');
    const target = this.getPlayerOrThrow(targetUuid);
    const amount = parseAmount(rawAmount);
    if (Number.isNaN(amount) || amount < 0) throw new Error('مبلغ غير صالح.');

    if (action === 'give') target.balance += amount;
    if (action === 'take') target.balance = Math.max(0, target.balance - amount);
    if (action === 'set') target.balance = amount;

    return { message: `تم تحديث رصيد ${target.name} إلى ${formatMoney(target.balance)} (بصمت)` };
  }

  public setClearLagConfig(adminUuid: string, rawDuration?: string, toggle?: boolean) {
    const admin = this.getPlayerOrThrow(adminUuid);
    if (!this.isAdminOrOwner(admin)) throw new Error('ليست لديك صلاحية التحكم في ClearLag.');

    if (toggle) {
      this.clearLagEnabled = !this.clearLagEnabled;
      this.clearLagSecondsRemaining = this.clearLagIntervalSeconds;
      return {
        message: this.clearLagEnabled
          ? `تم تفعيل التنظيف التلقائي كل ${this.clearLagIntervalSeconds}ث (بصمت)`
          : 'تم إيقاف التنظيف التلقائي (بصمت)',
      };
    }

    const seconds = parseDurationSeconds(rawDuration ?? '');
    if (Number.isNaN(seconds) || seconds < 5) {
      throw new Error('صيغة وقت غير صالحة! استخدم مثل: 60s أو 15m أو 1h');
    }
    this.clearLagIntervalSeconds = seconds;
    this.clearLagSecondsRemaining = seconds;
    this.clearLagEnabled = true;
    return { message: `تم ضبط مؤقت التنظيف التلقائي إلى ${rawDuration} (${seconds}ث) وتشغيله بصمت.` };
  }

  public adminAction(
    adminUuid: string,
    targetNameOrUuid: string,
    action:
      | 'freeze'
      | 'heal'
      | 'clearinv'
      | 'tpto'
      | 'tphere'
      | 'kick'
      | 'ban'
      | 'unban'
      | 'vanish'
      | 'gamemode'
      | 'clearlag',
    reason?: string,
  ) {
    const admin = this.getPlayerOrThrow(adminUuid);
    if (!this.isAdminOrOwner(admin)) throw new Error('ليست لديك صلاحية الوصول للوحة الإدارة.');

    if (action === 'vanish') {
      admin.vanished = !admin.vanished;
      return { message: admin.vanished ? 'Vanish ON (ActionBar سري)' : 'Vanish OFF (ActionBar سري)' };
    }

    if (action === 'gamemode') {
      admin.gamemode =
        admin.gamemode === 'SURVIVAL'
          ? 'CREATIVE'
          : admin.gamemode === 'CREATIVE'
            ? 'SPECTATOR'
            : 'SURVIVAL';
      return { message: `تم تغيير وضع اللعب إلى ${admin.gamemode} (بصمت)` };
    }

    if (action === 'clearlag') {
      const cleared = this.groundItemsCount;
      this.groundItemsCount = Math.floor(Math.random() * 8) + 2;
      this.clearLagSecondsRemaining = this.clearLagIntervalSeconds;
      return { message: `تم تنظيف ${cleared} غرضاً من الأرض فوراً (رسالة خاصة للإدارة بدون إعلان عام).` };
    }

    const target =
      this.players.get(targetNameOrUuid) ??
      Array.from(this.players.values()).find(
        (p) => p.name.toLowerCase() === targetNameOrUuid.trim().toLowerCase(),
      );
    if (!target) throw new Error(`اللاعب "${targetNameOrUuid}" غير موجود.`);

    this.assertCanModerate(admin, target);

    if (action === 'freeze') {
      target.frozen = !target.frozen;
      return { message: target.frozen ? `تم تجميد ${target.name} (بصمت)` : `تم فك تجميد ${target.name} (بصمت)` };
    }

    if (action === 'heal') {
      target.health = 20;
      target.food = 20;
      return { message: `تم شفاء وإطعام ${target.name} (بصمت)` };
    }

    if (action === 'clearinv') {
      target.inventory = [];
      return { message: `تم مسح حقيبة ${target.name} (بصمت)` };
    }

    if (action === 'tpto') {
      admin.world = target.world;
      admin.x = target.x;
      admin.y = target.y;
      admin.z = target.z;
      return { message: `تم انتقالك إلى ${target.name} (بصمت)` };
    }

    if (action === 'tphere') {
      target.world = admin.world;
      target.x = admin.x;
      target.y = admin.y;
      target.z = admin.z;
      return { message: `تم سحب ${target.name} إليك (بصمت)` };
    }

    if (action === 'kick') {
      target.online = !target.online;
      return {
        message: target.online
          ? `عاد ${target.name} للسيرفر`
          : `تم طرد ${target.name} بصمت (${reason || 'مخالفة القوانين'})`,
      };
    }

    if (action === 'ban') {
      target.banned = true;
      target.online = false;
      target.banReason = reason || 'حظر إداري';
      return { message: `تم حظر ${target.name} بصمت (${target.banReason})` };
    }

    if (action === 'unban') {
      target.banned = false;
      target.online = true;
      target.banReason = undefined;
      return { message: `تم فك الحظر عن ${target.name} (بصمت)` };
    }

    return { message: 'تم تنفيذ الإجراء.' };
  }

  public sendTpa(fromUuid: string, toUuid: string, type: 'TPA' | 'TPAHERE') {
    const from = this.getPlayerOrThrow(fromUuid);
    const to = this.getPlayerOrThrow(toUuid);
    if (fromUuid === toUuid) throw new Error('لا يمكنك إرسال طلب لنفسك.');
    if (!to.settings.acceptTpa) throw new Error(`اللاعب ${to.name} أغلق استقبال طلبات الانتقال.`);
    const req: TpaRequest = {
      id: randomUUID(),
      fromUuid,
      fromName: from.name,
      toUuid,
      toName: to.name,
      type,
      createdAt: Date.now(),
    };
    this.tpaRequests.unshift(req);
    return { message: `تم إرسال طلب ${type} إلى ${to.name}` };
  }

  public respondTpa(playerUuid: string, requestId: string, accept: boolean) {
    const idx = this.tpaRequests.findIndex((r) => r.id === requestId && r.toUuid === playerUuid);
    if (idx === -1) throw new Error('الطلب غير موجود.');
    const [req] = this.tpaRequests.splice(idx, 1);
    const from = this.players.get(req.fromUuid);
    const to = this.players.get(req.toUuid);
    if (accept && from && to) {
      if (req.type === 'TPA') {
        from.world = to.world;
        from.x = to.x;
        from.y = to.y;
        from.z = to.z;
      } else {
        to.world = from.world;
        to.x = from.x;
        to.y = from.y;
        to.z = from.z;
      }
      return { message: 'تم قبول طلب الانتقال.' };
    }
    return { message: 'تم رفض طلب الانتقال.' };
  }
}
