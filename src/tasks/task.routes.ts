import { Router } from 'express';
import * as controller from './task.controller';

export const taskRouter = Router();

taskRouter.get('/', controller.list);
taskRouter.post('/', controller.create);
taskRouter.get('/:id', controller.getById);
taskRouter.put('/:id', controller.update);
taskRouter.patch('/:id', controller.update);
taskRouter.delete('/:id', controller.deleteById);
