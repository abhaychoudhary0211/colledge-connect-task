# Task Tracker Web Application

Full-stack MERN task tracker built for the COLL-EDGE CONNECT technical assignment.

## Features

- Create, read, update, and delete tasks
- Form validation on both client and server
- REST API with MongoDB integration
- Responsive React UI
- Live updates without page refresh
- Filter and sort tasks

## Project Structure

- `client` - React + Vite frontend
- `server` - Express + MongoDB REST API

## Setup

1. Install dependencies from the repository root:

   ```bash
   npm install
   ```

2. Create environment files:

   - `server/.env`
   - `client/.env`

   If `MONGODB_URI` is omitted, the server starts with an in-memory MongoDB instance for local development.

3. Start both apps in development mode:

   ```bash
   npm run dev
   ```

## Environment Variables

### `server/.env`

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/task-tracker
CLIENT_URL=http://localhost:5173
```

### `client/.env`

```env
VITE_API_URL=http://localhost:5000/api
```

## Deployment Notes

- Deploy the backend to Render, Railway, Fly.io, or similar.
- Deploy the frontend to Vercel, Netlify, or similar.
- Update `CLIENT_URL` on the backend and `VITE_API_URL` on the frontend to match the deployed URLs.
