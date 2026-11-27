import express from 'express';
import { taskRouter } from './tasks/task.routes';

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/tasks', taskRouter);

  return app;
}
