// Routes voor de online demo:
// - GET /health: publiek, zegt of de API de database bereikt (zonder gegevens te tonen)
// - GET /cron/reset: zet elke nacht de testdata terug (zie ook demo.js)
// Vercel roept deze route zelf op, zoals ingesteld in vercel.json (crons), en stuurt dan
// de header Authorization: Bearer <CRON_SECRET> mee. Zonder dat geheim krijg je 401.
import express from 'express';
import fs from 'fs';
import db from '../db.js';

const router = express.Router();

// Bereikt de API de database? 200 als SELECT 1 lukt. Lukt het niet, dan komt de fout
// in de foutafhandeling van server.js terecht (500, de details enkel in de log).
router.get('/health', async (req, res) => {
  await db.query('SELECT 1');
  res.json({ status: 'ok' });
});

router.get('/cron/reset', async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== 'Bearer ' + secret) {
    return res.status(401).json({ error: 'Ongeldig of ontbrekend token' });
  }

  // database.sql is hetzelfde script waarmee je de database de eerste keer aanmaakt:
  // het gooit alle tabellen weg (ook de profielfoto's) en maakt ze opnieuw aan met de testdata.
  // new URL(..., import.meta.url) zoekt het bestand naast de code, ook op Vercel.
  const sql = await fs.promises.readFile(new URL('../database.sql', import.meta.url), 'utf8');
  await db.runScript(sql);

  res.json({ message: 'De testdata is hersteld' });
});

export default router;
