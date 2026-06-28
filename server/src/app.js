import cors from 'cors';
import express from 'express';
import taskRoutes from './routes/taskRoutes.js';

const app = express();

function normalizeOrigin(origin) {
  return origin.trim().replace(/\/$/, '');
}

function getAllowedOrigins() {
  const configuredOrigins = [process.env.CLIENT_URL, process.env.CLIENT_URLS]
    .flatMap((value) => (value ? value.split(',') : []))
    .map(normalizeOrigin)
    .filter(Boolean);

  return new Set(configuredOrigins);
}

app.use(express.json());
app.use(
  cors({
    origin(requestOrigin, callback) {
      const allowedOrigins = getAllowedOrigins();

      if (!requestOrigin || allowedOrigins.size === 0) {
        return callback(null, true);
      }

      if (allowedOrigins.has(normalizeOrigin(requestOrigin))) {
        return callback(null, true);
      }

      console.warn(`CORS blocked for origin: ${requestOrigin}. Allowed: ${[...allowedOrigins].join(', ')}`);
      return callback(new Error(`CORS blocked for origin: ${requestOrigin}`));
    },
  }),
);

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/tasks', taskRoutes);

app.use((request, response) => {
  response.status(404).json({ message: 'Route not found' });
});

app.use((error, request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;
  response.status(statusCode).json({
    message: error.message || 'Internal server error',
  });
});

export default app;
