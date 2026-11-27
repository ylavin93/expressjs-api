CREATE TABLE tasks (
  id           SERIAL PRIMARY KEY,
  titulo       VARCHAR(200) NOT NULL,
  descripcion  TEXT,
  estado       VARCHAR(20)  NOT NULL DEFAULT 'pendiente'
               CHECK (estado IN ('pendiente', 'en_curso', 'hecha')),
  responsable  VARCHAR(100) NOT NULL,
  fecha_limite DATE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_estado ON tasks (estado);
CREATE INDEX idx_tasks_responsable ON tasks (responsable);
