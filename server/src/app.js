import cors from 'cors';
import express from 'express';
import taskRoutes from './routes/taskRoutes.js';

const app = express();

app.use(express.json());
app.use(
  cors({
    origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL] : true,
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
