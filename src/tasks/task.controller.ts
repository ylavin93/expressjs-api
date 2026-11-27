import { Request, Response } from 'express';
import * as repository from './task.repository';

export async function list(_req: Request, res: Response) {
  const tasks = await repository.findAll();
  res.json(tasks);
}

export async function getById(req: Request, res: Response) {
  const task = await repository.findById(Number(req.params.id));
  if (!task) {
    res.status(404).json({ error: 'Tarea no encontrada' });
    return;
  }
  res.json(task);
}

export async function create(req: Request, res: Response) {
  const task = await repository.create(req.body);
  res.status(201).location(`/tasks/${task.id}`).json(task);
}

export async function update(req: Request, res: Response) {
  const task = await repository.update(Number(req.params.id), req.body);
  if (!task) {
    res.status(404).json({ error: 'Tarea no encontrada' });
    return;
  }
  res.json(task);
}

export async function deleteById(req: Request, res: Response) {
  const deleted = await repository.deleteById(Number(req.params.id));
  if (!deleted) {
    res.status(404).json({ error: 'Tarea no encontrada' });
    return;
  }
  res.status(204).send();
}
