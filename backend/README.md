# Backend - Email Job Scheduler

## Tech Stack
- Express.js (TypeScript)
- BullMQ (Redis)
- MySQL/PostgreSQL
- Ethereal Email (SMTP)

## Setup
- Install dependencies: `npm install`
- Configure environment variables in `.env`
- Start Redis and DB (Docker recommended)
- Run backend: `npm run dev`

## Features
- Email scheduling via API
- Persistent job queue (BullMQ)
- Rate limiting & concurrency
- Ethereal SMTP integration

## See main README for full instructions.