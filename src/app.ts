import express from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { taskRouter } from './tasks/task.routes';

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/tasks', taskRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
