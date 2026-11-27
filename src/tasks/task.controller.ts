import { Request, Response } from 'express';
import { NotFoundError } from '../errors/HttpError';
import * as repository from './task.repository';
import {
  createTaskSchema,
  idParamSchema,
  listTasksQuerySchema,
  replaceTaskSchema,
  updateTaskSchema,
} from './task.schemas';

// Los errores de validación (ZodError) y los HttpError que se lanzan aquí
// llegan al middleware de errores: Express 5 captura los rechazos de funciones async.

export async function list(req: Request, res: Response) {
  const query = listTasksQuerySchema.parse(req.query);
  const { tasks, total } = await repository.findAll(query);
  res.json({
    data: tasks,
    paginacion: {
      pagina: query.pagina,
      limite: query.limite,
      total,
      totalPaginas: Math.ceil(total / query.limite),
    },
  });
}

export async function getById(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const task = await repository.findById(id);
  if (!task) throw new NotFoundError('Tarea no encontrada');
  res.json(task);
}

export async function create(req: Request, res: Response) {
  const input = createTaskSchema.parse(req.body);
  const task = await repository.create(input);
  res.status(201).location(`/tasks/${task.id}`).json(task);
}

export async function replace(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = replaceTaskSchema.parse(req.body);
  const task = await repository.update(id, input);
  if (!task) throw new NotFoundError('Tarea no encontrada');
  res.json(task);
}

export async function update(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateTaskSchema.parse(req.body);
  const task = await repository.update(id, input);
  if (!task) throw new NotFoundError('Tarea no encontrada');
  res.json(task);
}

export async function deleteById(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const deleted = await repository.deleteById(id);
  if (!deleted) throw new NotFoundError('Tarea no encontrada');
  res.status(204).send();
}
