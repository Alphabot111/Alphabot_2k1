# For You ❤️

A private, real-time website built for two people.

## Setup

```bash
npm install
cp .env.example .env
# edit .env and set a real SESSION_SECRET
npm start
```

The app runs at `http://localhost:3000` by default (set `PORT` in `.env` to change it).

## How it works

- **Registration** requires the invite code `FOREVER2026` (configurable via `INVITE_CODE` in `.env`).
  The **first** person to register becomes the **admin**. The **second** person becomes the regular
  user. After two accounts exist, registration is permanently closed.
- The regular user is guided through a one-question-at-a-time questionnaire on first login. Their
  progress autosaves, and once submitted they're taken straight to the private chat on every future
  login. They can revisit and edit their answers from **Profile → Edit My Answers**.
- The **Private Chat** is a real-time, Socket.IO-powered conversation between the two accounts only,
  with online/offline presence, typing indicators, delivered/read receipts, image sharing, an emoji
  picker, and message search.
- The **admin** (`/admin`) can view registered users, read all questionnaire answers, browse and
  delete chat history, and view login history.

## Tech stack

Express, Socket.IO, better-sqlite3, express-session, bcrypt, helmet, express-rate-limit,
express-validator, compression, multer, and EJS templates with vanilla CSS/JS on the frontend
(no frontend framework).

## Data

All data is stored locally in `database/foryou.sqlite` (created automatically on first run).
Uploaded images live under `uploads/chat` and `uploads/avatars`.

## Security notes

- Change `SESSION_SECRET` in `.env` before deploying.
- Set `NODE_ENV=production` when deploying behind HTTPS so session cookies are marked `secure`.
- Only two accounts can ever exist — this is enforced server-side, not just in the UI.
