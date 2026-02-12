

import nodemailer from 'nodemailer';
const transporter = nodemailer.createTransport({
  host: 'smtp.ethereal.email',
  port: 587,
  auth: {
    user: process.env.ETHEREAL_USER,
    pass: process.env.ETHEREAL_PASS,
  },
});

dotenv.config();

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
});

const MIN_DELAY = Number(process.env.MIN_DELAY_BETWEEN_SENDS) || 2; // seconds
const MAX_EMAILS_PER_HOUR = Number(process.env.MAX_EMAILS_PER_HOUR) || 200;
const CONCURRENCY = Number(process.env.WORKER_CONCURRENCY) || 5;

function getHourKey(sender: string) {
  const now = new Date();
  return `email_rate:${sender}:${now.getUTCFullYear()}${now.getUTCMonth()}${now.getUTCDate()}${now.getUTCHours()}`;
}

const emailWorker = new Worker(
  'email',
  async job => {
    const { to, subject, body, sender, sendAt } = job.data;
    // Rate limiting
    const hourKey = getHourKey(sender);
    const sentCount = await redis.get(hourKey);
    if (sentCount && Number(sentCount) >= MAX_EMAILS_PER_HOUR) {
      // Reschedule job for next hour
      const nextHour = new Date();
      nextHour.setUTCHours(nextHour.getUTCHours() + 1, 0, 0, 0);
      await job.moveToDelayed(nextHour.getTime() - Date.now());
      return;
    }
    // Minimum delay between sends
    await new Promise(resolve => setTimeout(resolve, MIN_DELAY * 1000));
    // Send email via Ethereal
    try {
      const info = await transporter.sendMail({
        from: sender,
        to,
        subject,
        text: body,
      });
      console.log('Ethereal email sent:', info.messageId);
      // Mark as sent in DB
      await pool.query('UPDATE emails SET status = $1 WHERE to = $2 AND subject = $3 AND sender = $4 AND send_at = $5', ['sent', to, subject, sender, sendAt]);
    } catch (err) {
      console.error('Ethereal send failed:', err);
      await pool.query('UPDATE emails SET status = $1 WHERE to = $2 AND subject = $3 AND sender = $4 AND send_at = $5', ['failed', to, subject, sender, sendAt]);
    }
    // Increment rate counter
    await redis.incr(hourKey);
    await redis.expire(hourKey, 3600); // expire after 1 hour
  },
  { connection: redis, concurrency: CONCURRENCY }
);

emailWorker.on('completed', job => {
  console.log(`Job ${job.id} completed`);
});

emailWorker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});
