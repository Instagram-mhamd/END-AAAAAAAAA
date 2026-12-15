import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SmpCoreEngine } from './smpEngine.js';
import { LiveMinecraftBridge, type BridgeCommand } from './liveBridge.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '4mb' }));

const engine = new SmpCoreEngine();
const bridge = new LiveMinecraftBridge();

function wrap(handler: (req: express.Request) => unknown) {
  return (req: express.Request, res: express.Response) => {
    try {
      const result = handler(req);
      res.json({ ok: true, result, state: engine.getSnapshot() });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected error',
        state: engine.getSnapshot(),
      });
    }
  };
}

app.get('/api/state', (_req, res) => {
  res.json({ ok: true, state: engine.getSnapshot() });
});

// ================= LIVE WEB BRIDGE ROUTES =================
app.post('/api/bridge/sync', async (req, res) => {
  await bridge.hydrate();
  const token = req.header('x-bridge-token');
  if (!bridge.verifyToken(token)) {
    res.status(401).json({ ok: false, error: 'Invalid or missing X-Bridge-Token' });
    return;
  }
  try {
    const response = bridge.handlePluginSync(req.body ?? {});
    await bridge.flush();
    res.json(response);
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Sync failed' });
  }
});

app.get('/api/bridge/dashboard', async (_req, res) => {
  await bridge.hydrate();
  res.json({ ok: true, dashboard: bridge.getDashboardSnapshot() });
});

app.post('/api/bridge/token/regenerate', async (_req, res) => {
  await bridge.hydrate();
  const secret = bridge.regenerateSecret();
  await bridge.flush();
  res.json({ ok: true, secret, dashboard: bridge.getDashboardSnapshot() });
});

app.post('/api/bridge/ranks/set', async (req, res) => {
  await bridge.hydrate();
  try {
    const name = String(req.body?.name ?? '').trim();
    const uuid = req.body?.uuid ? String(req.body.uuid).trim() : undefined;
    const rankId = String(req.body?.rankId ?? '').trim();
    bridge.webSetRank(name, uuid, rankId);
    await bridge.flush();
    res.json({ ok: true, dashboard: bridge.getDashboardSnapshot() });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to set rank' });
  }
});

app.post('/api/bridge/ranks/reset-all', async (_req, res) => {
  await bridge.hydrate();
  try {
    bridge.webResetAllRanks();
    await bridge.flush();
    res.json({ ok: true, dashboard: bridge.getDashboardSnapshot() });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to reset ranks' });
  }
});

app.post('/api/bridge/ranks/create', async (req, res) => {
  await bridge.hydrate();
  try {
    const rank = bridge.webCreateRank((req.body ?? {}) as Record<string, unknown>);
    await bridge.flush();
    res.json({ ok: true, rank, dashboard: bridge.getDashboardSnapshot() });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to create rank' });
  }
});

app.post('/api/bridge/ranks/delete', async (req, res) => {
  await bridge.hydrate();
  try {
    bridge.webDeleteRank(String(req.body?.id ?? ''));
    await bridge.flush();
    res.json({ ok: true, dashboard: bridge.getDashboardSnapshot() });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to delete rank' });
  }
});

const ALLOWED_BRIDGE_COMMANDS = new Set<BridgeCommand['type']>([
  'TELEPORT_PLAYER',
  'TELEPORT_COORDS',
  'SEND_SERVER',
  'INV_SET_SLOT',
  'INV_CLEAR_SLOT',
  'INV_CLEAR_ALL',
  'GIVE_ITEM',
  'GAMEMODE',
  'ECONOMY',
  'MODERATE',
  'SERVER_ACTION',
]);

app.post('/api/bridge/command', async (req, res) => {
  await bridge.hydrate();
  try {
    const targetServer = String(req.body?.targetServer ?? 'smp').trim() || 'smp';
    const type = String(req.body?.type ?? '').trim() as BridgeCommand['type'];
    if (!ALLOWED_BRIDGE_COMMANDS.has(type)) {
      res.status(400).json({ ok: false, error: 'Unsupported command type' });
      return;
    }
    const rawPayload = (req.body?.payload ?? {}) as Record<string, unknown>;
    const cleanPayload: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(rawPayload)) {
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        cleanPayload[k] = v;
      }
    }
    const cmd = bridge.enqueueCommand(targetServer, type, cleanPayload);
    await bridge.flush();
    res.json({ ok: true, command: cmd, dashboard: bridge.getDashboardSnapshot() });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to queue command' });
  }
});

app.post('/api/shop/buy', wrap((req) => engine.buyShopItem(req.body.playerUuid, req.body.material, req.body.quantity)));
app.post('/api/sell/slot', wrap((req) => engine.sellInventorySlot(req.body.playerUuid, req.body.itemId, req.body.sellAll)));
app.post('/api/sell/all', wrap((req) => engine.sellAllSellable(req.body.playerUuid)));

app.post('/api/auction/list', wrap((req) => engine.listAuctionItem(req.body.playerUuid, req.body.itemId, req.body.price)));
app.post('/api/auction/action', wrap((req) => engine.buyOrCancelAuction(req.body.playerUuid, req.body.listingId)));

app.post('/api/bounty/place', wrap((req) => engine.placeBounty(req.body.placerUuid, req.body.targetUuid, req.body.amount)));
app.post('/api/bounty/claim', wrap((req) => engine.claimBounty(req.body.killerUuid, req.body.victimUuid)));

app.post('/api/team/create', wrap((req) => engine.createTeam(req.body.playerUuid, req.body.name)));
app.post('/api/team/invite', wrap((req) => engine.inviteToTeam(req.body.senderUuid, req.body.targetUuid)));
app.post('/api/team/accept', wrap((req) => engine.acceptTeamInvite(req.body.playerUuid)));
app.post('/api/team/leave', wrap((req) => engine.leaveOrDisbandTeam(req.body.playerUuid)));
app.post('/api/team/chat', wrap((req) => engine.sendTeamChat(req.body.playerUuid, req.body.message)));

app.post('/api/homes/set', wrap((req) => engine.setHome(req.body.playerUuid, req.body.name)));
app.post('/api/homes/tp', wrap((req) => engine.teleportHome(req.body.playerUuid, req.body.name)));
app.post('/api/homes/del', wrap((req) => engine.deleteHome(req.body.playerUuid, req.body.name)));
app.post('/api/rtp', wrap((req) => engine.randomTeleport(req.body.playerUuid, req.body.world)));

app.post('/api/ranks/upgrade', wrap((req) => engine.upgradeRank(req.body.playerUuid)));
app.post('/api/ranks/set', wrap((req) => engine.setRank(req.body.adminUuid, req.body.targetUuid, req.body.rankId)));
app.post('/api/settings/toggle', wrap((req) => engine.updateSettings(req.body.playerUuid, req.body.key)));
app.post('/api/spawners/action', wrap((req) => engine.spawnerAction(req.body.playerUuid, req.body.spawnerKey, req.body.action)));
app.post('/api/spawners/place', wrap((req) => engine.placeFullStackSpawner(req.body.playerUuid, req.body.itemId)));
app.post('/api/economy/pay', wrap((req) => engine.payPlayer(req.body.fromUuid, req.body.toUuid, req.body.amount)));
app.post('/api/economy/owner', wrap((req) => engine.ownerEconomyAction(req.body.adminUuid, req.body.targetUuid, req.body.action, req.body.amount)));
app.post('/api/admin/action', wrap((req) => engine.adminAction(req.body.adminUuid, req.body.targetUuid, req.body.action, req.body.reason)));
app.post('/api/admin/clearlag', wrap((req) => engine.setClearLagConfig(req.body.adminUuid, req.body.duration, req.body.toggle)));
app.post('/api/sellfix/shulker', wrap((req) => engine.sellFixShulkerBox(req.body.playerUuid)));
app.post('/api/sellfix/refill', wrap((req) => engine.refillSampleShulker(req.body.playerUuid)));
app.post('/api/tpa/send', wrap((req) => engine.sendTpa(req.body.fromUuid, req.body.toUuid, req.body.type)));
app.post('/api/tpa/respond', wrap((req) => engine.respondTpa(req.body.playerUuid, req.body.requestId, req.body.accept)));

async function start() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`UltimateSMPCore Web Console running on http://0.0.0.0:${port}`);
  });
}

if (!process.env.VERCEL) {
  start();
}

export default app;
