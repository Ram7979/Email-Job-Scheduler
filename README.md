# ReachInbox Email Job Scheduler Assignment

## Monorepo Structure
- `backend/` - Express.js, BullMQ, Redis, DB, Ethereal Email
- `frontend/` - React.js, Tailwind CSS, Google OAuth

## Setup
1. Start Redis and DB (Docker recommended)
	- Example: `docker run --name redis -p 6379:6379 redis`
	- Example: `docker run --name postgres -e POSTGRES_PASSWORD=your_db_password -p 5432:5432 postgres`
2. Configure `.env` files for backend and frontend (see `.env.example`)
3. Install dependencies:
	- Backend: `cd backend && npm install`
	- Frontend: `cd frontend/app && npm install`
4. Run backend:
	- `npm run dev` (Express API)
	- `npm run worker` (BullMQ worker)
5. Run frontend:
	- `npm start` (React dashboard)

## Ethereal Email Setup
- Create an Ethereal account at https://ethereal.email/
- Add credentials to `.env` files

## Architecture Overview
- **Scheduling:** Email requests are stored in DB and scheduled via BullMQ delayed jobs (no cron).
- **Persistence:** BullMQ and DB ensure jobs survive server restarts; emails are not duplicated.
- **Rate Limiting & Concurrency:**
  - Worker concurrency is configurable via env.
  - Minimum delay between sends (default: 2s).
  - Max emails per hour (default: 200), tracked in Redis per sender.
  - Jobs exceeding limit are rescheduled for next hour.

## Features Implemented

### Backend
- Email scheduler API
- Persistent job queue (BullMQ)
- DB storage (PostgreSQL)
- Rate limiting & concurrency (Redis)
- Ethereal SMTP integration

### Frontend
- Google OAuth login
- Dashboard (user info, logout)
- Tabs: Scheduled Emails, Sent Emails, Compose New Email
- Compose modal (CSV/text upload, scheduling options)
- Tables for scheduled/sent emails
- Loading, empty, and error states

## Demo Instructions
1. Schedule emails from frontend or Postman
2. View dashboard: Scheduled and Sent emails
3. Restart backend server; scheduled emails persist and send at correct time
4. (Bonus) Test rate limiting/delay by scheduling >200 emails for same hour

## Assumptions & Trade-offs
- Rate limiting is global per sender (configurable)
- Emails are scheduled individually per recipient
- No cron jobs used; all scheduling via BullMQ/Redis
- UI follows Figma design as closely as possible

## See individual READMEs for backend and frontend details.