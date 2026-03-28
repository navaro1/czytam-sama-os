// ---------------------------------------------------------------------------
// Express router — RPC dispatch + profile management endpoints
// ---------------------------------------------------------------------------

import { Router } from 'express';
import type { Request, Response } from 'express';
import * as queries from './queries';
import * as profiles from './profiles';
import { deleteServerDb, exportServerDb, importServerDb } from './db';

export const rpcRouter = Router();

// ---- RPC function whitelist ----
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RPC_FUNCTIONS: Record<string, (...args: any[]) => unknown> = {
  upsertCardState: queries.upsertCardState,
  getCardState: queries.getCardState,
  getDueCardStates: queries.getDueCardStates,
  getCardStatesByState: queries.getCardStatesByState,
  countCardsByState: queries.countCardsByState,
  getAllSeenCardIds: queries.getAllSeenCardIds,
  getCardStatesForCardIds: queries.getCardStatesForCardIds,
  insertReviewLog: queries.insertReviewLog,
  getReviewLogCount: queries.getReviewLogCount,
  getReviewLogsForCard: queries.getReviewLogsForCard,
  getAllReviewLogs: queries.getAllReviewLogs,
  endOrphanedSessions: queries.endOrphanedSessions,
  createSession: queries.createSession,
  updateSession: queries.updateSession,
  getSession: queries.getSession,
  getRecentSessions: queries.getRecentSessions,
  getSetting: queries.getSetting,
  setSetting: queries.setSetting,
  getAllSettings: queries.getAllSettings,
  unlockZeszyt: queries.unlockZeszyt,
  updateZeszytProgress: queries.updateZeszytProgress,
  getUnlockedZeszyty: queries.getUnlockedZeszyty,
  getZeszytProgress: queries.getZeszytProgress,
  addSticker: queries.addSticker,
  getAllStickers: queries.getAllStickers,
  getStickerCount: queries.getStickerCount,
  getCompletedSessions: queries.getCompletedSessions,
  getDifficultCardStates: queries.getDifficultCardStates,
  getAllZeszytProgress: queries.getAllZeszytProgress,
  clearAllStickers: queries.clearAllStickers,
  getStuckCardStates: queries.getStuckCardStates,
  suspendCard: queries.suspendCard,
  unsuspendCard: queries.unsuspendCard,
  recordReview: queries.recordReview,
};

// ---- POST /api/rpc — general query dispatch ----

rpcRouter.post('/rpc', (req: Request, res: Response) => {
  try {
    const { profileId, fn, args } = req.body as {
      profileId: string;
      fn: string;
      args: unknown[];
    };

    if (!profileId || typeof profileId !== 'string') {
      res.status(400).json({ error: 'Missing profileId' });
      return;
    }
    if (!fn || typeof fn !== 'string') {
      res.status(400).json({ error: 'Missing fn' });
      return;
    }

    const handler = RPC_FUNCTIONS[fn];
    if (!handler) {
      res.status(400).json({ error: `Unknown function: ${fn}` });
      return;
    }

    const fnArgs: unknown[] = Array.isArray(args) ? args : [];
    const result = handler(profileId, ...fnArgs);
    res.json({ result: result ?? null });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

// ---- Profile endpoints ----

rpcRouter.post('/profiles', (_req: Request, res: Response) => {
  try {
    const result = profiles.getAllProfiles();
    res.json({ result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

rpcRouter.post('/profiles/create', (req: Request, res: Response) => {
  try {
    const { name } = req.body as { name: string };
    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'Missing name' });
      return;
    }
    const result = profiles.createProfile(name);
    res.json({ result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

rpcRouter.post('/profiles/delete', (req: Request, res: Response) => {
  try {
    const { id } = req.body as { id: string };
    if (!id || typeof id !== 'string') {
      res.status(400).json({ error: 'Missing id' });
      return;
    }
    deleteServerDb(id);
    profiles.deleteProfile(id);
    res.json({ result: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

rpcRouter.post('/profiles/export', (req: Request, res: Response) => {
  try {
    const { profileId } = req.body as { profileId: string };
    if (!profileId || typeof profileId !== 'string') {
      res.status(400).json({ error: 'Missing profileId' });
      return;
    }
    const data = exportServerDb(profileId);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${profileId}.sqlite"`);
    res.send(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

rpcRouter.post('/profiles/import', (req: Request, res: Response) => {
  try {
    const { profileId, data: base64Data } = req.body as { profileId: string; data: string };
    if (!profileId || typeof profileId !== 'string') {
      res.status(400).json({ error: 'Missing profileId' });
      return;
    }
    if (!base64Data || typeof base64Data !== 'string') {
      res.status(400).json({ error: 'Missing data (base64-encoded sqlite file)' });
      return;
    }
    const buffer = Buffer.from(base64Data, 'base64');
    importServerDb(profileId, buffer);
    res.json({ result: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});
