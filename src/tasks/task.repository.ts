import { pool } from '../db/pool';
import { CreateTaskInput, Estado, Task, UpdateTaskInput } from './task.types';

interface TaskRow {
  id: number;
  titulo: string;
  descripcion: string | null;
  estado: Task['estado'];
  responsable: string;
  fecha_limite: string | null;
  created_at: Date;
  updated_at: Date;
}

const COLUMNS = 'id, titulo, descripcion, estado, responsable, fecha_limite, created_at, updated_at';

/** Relación entre los campos de la API y las columnas de la tabla. */
const FIELD_TO_COLUMN: Record<keyof CreateTaskInput, string> = {
  titulo: 'titulo',
  descripcion: 'descripcion',
  estado: 'estado',
  responsable: 'responsable',
  fechaLimite: 'fecha_limite',
};

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    titulo: row.titulo,
    descripcion: row.descripcion,
    estado: row.estado,
    responsable: row.responsable,
    fechaLimite: row.fecha_limite,
    creadoEn: row.created_at.toISOString(),
    actualizadoEn: row.updated_at.toISOString(),
  };
}

export interface FindAllOptions {
  estado?: Estado;
  responsable?: string;
  pagina: number;
  limite: number;
}

/** Lista tareas filtradas y paginadas, junto con el total de resultados del filtro. */
export async function findAll(
  options: FindAllOptions,
): Promise<{ tasks: Task[]; total: number }> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (options.estado) {
    values.push(options.estado);
    conditions.push(`estado = $${values.length}`);
  }
  if (options.responsable) {
    values.push(options.responsable);
    conditions.push(`responsable = $${values.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*) AS total FROM tasks ${where}`,
    values,
  );

  const offset = (options.pagina - 1) * options.limite;
  const { rows } = await pool.query<TaskRow>(
    `SELECT ${COLUMNS} FROM tasks ${where}
     ORDER BY id
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, options.limite, offset],
  );

  return { tasks: rows.map(toTask), total: Number(countResult.rows[0].total) };
}

export async function findById(id: number): Promise<Task | null> {
  const { rows } = await pool.query<TaskRow>(`SELECT ${COLUMNS} FROM tasks WHERE id = $1`, [id]);
  return rows[0] ? toTask(rows[0]) : null;
}

export async function create(input: CreateTaskInput): Promise<Task> {
  const { rows } = await pool.query<TaskRow>(
    `INSERT INTO tasks (titulo, descripcion, estado, responsable, fecha_limite)
     VALUES ($1, $2, COALESCE($3, 'pendiente'), $4, $5)
     RETURNING ${COLUMNS}`,
    [
      input.titulo,
      input.descripcion ?? null,
      input.estado ?? null,
      input.responsable,
      input.fechaLimite ?? null,
    ],
  );
  return toTask(rows[0]);
}

/** Actualiza solo los campos presentes en `input`. Devuelve null si la tarea no existe. */
export async function update(id: number, input: UpdateTaskInput): Promise<Task | null> {
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const [field, column] of Object.entries(FIELD_TO_COLUMN)) {
    const value = input[field as keyof UpdateTaskInput];
    if (value === undefined) continue;
    values.push(value);
    sets.push(`${column} = $${values.length}`);
  }

  if (sets.length === 0) return findById(id);

  values.push(id);
  const { rows } = await pool.query<TaskRow>(
    `UPDATE tasks SET ${sets.join(', ')}, updated_at = NOW()
     WHERE id = $${values.length}
     RETURNING ${COLUMNS}`,
    values,
  );
  return rows[0] ? toTask(rows[0]) : null;
}

export async function deleteById(id: number): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
