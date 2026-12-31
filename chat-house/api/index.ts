import express from 'express';
import { apiRouter } from '../src/server/routes.ts';
import { db } from '../src/server/db.ts';

const app = express();
app.use(async (_req, _res, next) => { await db.ready; next(); });
app.use('/api', apiRouter);
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', platform: 'Chat House', storage: db.storageMode, timestamp: new Date().toISOString() });
});
export default app;
