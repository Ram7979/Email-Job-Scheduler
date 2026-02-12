
import express from 'express';
import { Queue, JobsOptions } from 'bullmq';
import Redis from 'ioredis';
import dotenv from 'dotenv';
import { pool, initDb } from './db';

dotenv.config();

const app = express();
app.use(express.json());

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
});

const emailQueue = new Queue('email', { connection: redis });

app.post('/schedule', async (req: express.Request, res: express.Response) => {
  const { to, subject, body, sender, sendAt } = req.body;
  if (!to || !subject || !body || !sender || !sendAt) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const jobOpts: JobsOptions = {
    delay: new Date(sendAt).getTime() - Date.now(),
    attempts: 3,
    removeOnComplete: true,
    removeOnFail: false,
  };
  // Store in DB
  await pool.query(
    'INSERT INTO emails (to, subject, body, sender, send_at, status) VALUES ($1, $2, $3, $4, $5, $6)',
    [to, subject, body, sender, sendAt, 'scheduled']
  );
  await emailQueue.add('sendEmail', { to, subject, body, sender, sendAt }, jobOpts);
  res.json({ status: 'scheduled', to, subject, sendAt });
});

app.get('/scheduled', async (req: express.Request, res: express.Response) => {
  // Get scheduled emails from DB
  const result = await pool.query('SELECT * FROM emails WHERE status = $1 ORDER BY send_at ASC', ['scheduled']);
  res.json(result.rows);
});

const PORT = process.env.PORT || 4000;
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Backend running on port ${PORT}`);
  });
});
