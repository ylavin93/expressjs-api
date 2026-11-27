import { z } from 'zod';
import { ESTADOS } from './task.types';

// Mensajes de validación en español.
z.config(z.locales.es());

const titulo = z.string().trim().min(1).max(200);
const descripcion = z.string().trim().max(2000).nullable();
const estado = z.enum(ESTADOS);
const responsable = z.string().trim().min(1).max(100);
// Fecha en formato ISO 'YYYY-MM-DD'.
const fechaLimite = z.iso
  .date({ error: 'Debe ser una fecha válida con formato YYYY-MM-DD' })
  .nullable();

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

/** GET /tasks: filtros opcionales y paginación (pagina empieza en 1). */
export const listTasksQuerySchema = z.object({
  estado: estado.optional(),
  responsable: responsable.optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(100).default(10),
});

export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

/** POST /tasks: título y responsable obligatorios; el resto opcional. */
export const createTaskSchema = z.strictObject({
  titulo,
  descripcion: descripcion.optional(),
  estado: estado.optional(),
  responsable,
  fechaLimite: fechaLimite.optional(),
});

/** PUT /tasks/:id: reemplazo completo; los campos opcionales que falten quedan a null. */
export const replaceTaskSchema = z.strictObject({
  titulo,
  descripcion: descripcion.default(null),
  estado,
  responsable,
  fechaLimite: fechaLimite.default(null),
});

/** PATCH /tasks/:id: cualquier subconjunto de campos, pero al menos uno. */
export const updateTaskSchema = z
  .strictObject({
    titulo: titulo.optional(),
    descripcion: descripcion.optional(),
    estado: estado.optional(),
    responsable: responsable.optional(),
    fechaLimite: fechaLimite.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debes enviar al menos un campo para actualizar',
  });
