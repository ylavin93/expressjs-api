export const ESTADOS = ['pendiente', 'en_curso', 'hecha'] as const;
export type Estado = (typeof ESTADOS)[number];

export interface Task {
  id: number;
  titulo: string;
  descripcion: string | null;
  estado: Estado;
  responsable: string;
  fechaLimite: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

export interface CreateTaskInput {
  titulo: string;
  descripcion?: string | null;
  estado?: Estado;
  responsable: string;
  fechaLimite?: string | null;
}

export type UpdateTaskInput = Partial<CreateTaskInput>;
