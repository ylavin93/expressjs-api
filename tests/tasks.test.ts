import request from 'supertest';
import { createApp } from '../src/app';
import { closePool, pool } from '../src/db/pool';

const app = createApp();

const nuevaTarea = {
  titulo: 'Preparar la demo',
  descripcion: 'Montar el entorno y revisar los datos',
  responsable: 'ana',
  fechaLimite: '2026-12-15',
};

async function crearTarea(datos: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/tasks')
    .send({ ...nuevaTarea, ...datos })
    .expect(201);
  return res.body;
}

beforeEach(async () => {
  await pool.query('TRUNCATE tasks RESTART IDENTITY');
});

afterAll(async () => {
  await closePool();
});

describe('Front', () => {
  it('sirve la página del front en la raíz', async () => {
    const res = await request(app).get('/').expect(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toContain('Gestor de tareas');
  });
});

describe('CRUD de tareas', () => {
  it('crea una tarea con estado "pendiente" por defecto y la devuelve con 201', async () => {
    const res = await request(app).post('/tasks').send(nuevaTarea);

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/tasks/${res.body.id}`);
    expect(res.body).toMatchObject({ ...nuevaTarea, estado: 'pendiente' });
    expect(res.body.id).toEqual(expect.any(Number));
  });

  it('obtiene, edita parcialmente y borra una tarea', async () => {
    const tarea = await crearTarea();

    await request(app).get(`/tasks/${tarea.id}`).expect(200, tarea);

    const editada = await request(app)
      .patch(`/tasks/${tarea.id}`)
      .send({ estado: 'en_curso' })
      .expect(200);
    expect(editada.body).toMatchObject({ titulo: nuevaTarea.titulo, estado: 'en_curso' });

    await request(app).delete(`/tasks/${tarea.id}`).expect(204);
    await request(app).get(`/tasks/${tarea.id}`).expect(404);
  });

  it('reemplaza una tarea con PUT y deja a null los campos opcionales omitidos', async () => {
    const tarea = await crearTarea();

    const res = await request(app)
      .put(`/tasks/${tarea.id}`)
      .send({ titulo: 'Nuevo título', estado: 'hecha', responsable: 'luis' })
      .expect(200);

    expect(res.body).toMatchObject({
      titulo: 'Nuevo título',
      estado: 'hecha',
      responsable: 'luis',
      descripcion: null,
      fechaLimite: null,
    });
  });
});

describe('Validación y errores', () => {
  it('responde 400 con el detalle de cada campo inválido', async () => {
    const res = await request(app)
      .post('/tasks')
      .send({ titulo: '', estado: 'terminada', fechaLimite: '15/12/2026' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos no válidos');
    const campos = res.body.detalles.map((d: { campo: string }) => d.campo);
    expect(campos).toEqual(
      expect.arrayContaining(['titulo', 'estado', 'responsable', 'fechaLimite']),
    );
  });

  it('responde 400 si el JSON está mal formado o el id no es numérico', async () => {
    await request(app)
      .post('/tasks')
      .set('Content-Type', 'application/json')
      .send('{"titulo": ')
      .expect(400);

    await request(app).get('/tasks/abc').expect(400);
  });

  it('responde 404 si la tarea no existe', async () => {
    const res = await request(app).patch('/tasks/9999').send({ estado: 'hecha' });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Tarea no encontrada' });
  });
});

describe('Filtros y paginación', () => {
  beforeEach(async () => {
    await crearTarea({ titulo: 'T1', responsable: 'ana', estado: 'pendiente' });
    await crearTarea({ titulo: 'T2', responsable: 'ana', estado: 'hecha' });
    await crearTarea({ titulo: 'T3', responsable: 'luis', estado: 'pendiente' });
    await crearTarea({ titulo: 'T4', responsable: 'ana', estado: 'pendiente' });
    await crearTarea({ titulo: 'T5', responsable: 'luis', estado: 'en_curso' });
  });

  it('filtra por estado y por responsable a la vez', async () => {
    const res = await request(app)
      .get('/tasks')
      .query({ estado: 'pendiente', responsable: 'ana' })
      .expect(200);

    expect(res.body.data.map((t: { titulo: string }) => t.titulo)).toEqual(['T1', 'T4']);
    expect(res.body.paginacion.total).toBe(2);
  });

  it('pagina los resultados', async () => {
    const res = await request(app).get('/tasks').query({ pagina: 2, limite: 2 }).expect(200);

    expect(res.body.data.map((t: { titulo: string }) => t.titulo)).toEqual(['T3', 'T4']);
    expect(res.body.paginacion).toEqual({ pagina: 2, limite: 2, total: 5, totalPaginas: 3 });
  });

  it('responde 400 si los parámetros de consulta no son válidos', async () => {
    await request(app).get('/tasks').query({ estado: 'otra' }).expect(400);
    await request(app).get('/tasks').query({ limite: 500 }).expect(400);
  });
});
