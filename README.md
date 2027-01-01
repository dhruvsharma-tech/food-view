# FoodView

FoodView is a video-first food discovery and online ordering app. Customers discover dishes, pay online, and collect orders from the restaurant. It is self-pickup only.

## Project setup

Use Node.js 24. The frontend and backend are separate npm apps.

Install dependencies from each app directory:

```sh
cd backend
npm install
cd ../frontend
npm install
```

Copy `backend/.env.example` to `backend/.env`. Set `JWT_SECRET` before using authenticated routes. Set `DATABASE_URL` when configuring the database in a later step.

Start the backend and frontend in separate terminals:

```sh
# backend/
npm run dev
```

```sh
# frontend/
npm run dev
```

The frontend is served at `http://localhost:5173`. The backend health endpoint is `http://localhost:5000/api/health`; Vite proxies `/api` and `/socket.io` to the backend.

## Checks

Run these commands from each app directory:

```sh
npm run lint
npm test
```

Run the frontend production build from `frontend/`:

```sh
npm run build
```
