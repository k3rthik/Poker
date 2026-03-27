# Minimalist Multiplayer Poker

A browser-based Texas Hold'em game with a React 18 frontend and a Node.js + Socket.io backend. It is designed as a simple monorepo for casual real-time play with friends.

## Structure

- `frontend`: Vite + React 18 + TypeScript + Tailwind CSS
- `backend`: Express + Socket.io + TypeScript + in-memory poker engine

## Local development

1. Install dependencies in each workspace:
   - `cd backend && npm install`
   - `cd frontend && npm install`
2. Start the backend:
   - `npm run dev --workspace backend`
3. Start the frontend:
   - `npm run dev --workspace frontend`

## Environment variables

Backend:

- `PORT`: backend server port, defaults to `4000`
- `CLIENT_ORIGIN`: allowed frontend origin for CORS and sockets

Frontend:

- `VITE_SOCKET_URL`: backend URL, for example `http://localhost:4000`

## Deployment

Frontend on Vercel:

- Set the root directory to `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_SOCKET_URL=https://your-backend.up.railway.app`

Backend on Railway or Render:

- Set the root directory to `backend`
- Build command: `npm run build`
- Start command: `npm run start`
- Environment variables:
  - `PORT`
  - `CLIENT_ORIGIN=https://your-frontend.vercel.app`

## Notes

- Game state is kept in memory, so restarting the backend clears rooms.
- Rejoin uses local browser storage to reconnect a player to the same room and seat.
