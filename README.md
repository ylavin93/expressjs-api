# express-api

API REST para gestionar tareas, hecha con **Node.js + TypeScript + Express** y **PostgreSQL**.

- CRUD completo de tareas (crear, listar, ver, editar y borrar).
- Filtros por estado y por responsable, con paginación.
- Validación de datos con [Zod](https://zod.dev) y errores con los códigos HTTP correctos.
- Migraciones SQL versionadas.
- Tests con Jest + Supertest sobre una base de datos de pruebas separada.

## Requisitos

- Node.js 20 o superior (probado con Node 24).
- PostgreSQL 13 o superior en ejecución.

## Puesta en marcha

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea el archivo `.env` a partir del ejemplo y ajusta los datos de conexión:

   ```bash
   cp .env.example .env
   ```

   | Variable           | Descripción                                   | Ejemplo            |
   | ------------------ | --------------------------------------------- | ------------------ |
   | `PORT`             | Puerto HTTP de la API                         | `3000`             |
   | `DB_HOST`          | Host de PostgreSQL                            | `127.0.0.1`        |
   | `DB_PORT`          | Puerto de PostgreSQL                          | `5433`             |
   | `DB_DATABASE`      | Base de datos de la aplicación                | `express_api`      |
   | `DB_USERNAME`      | Usuario                                       | `postgres`         |
   | `DB_PASSWORD`      | Contraseña                                    | `postgres`         |
   | `DB_DATABASE_TEST` | Base de datos que usan los tests              | `express_api_test` |

3. Ejecuta las migraciones. Si la base de datos no existe, se crea automáticamente:

   ```bash
   npm run migrate
   ```

4. Arranca la API en modo desarrollo (se recarga al guardar cambios):

   ```bash
   npm run dev
   ```

   La API queda disponible en `http://localhost:3000`. Puedes comprobarlo con `GET /health`.

## Front de pruebas

Con la API arrancada, abre `http://localhost:3000` en el navegador. Es una página estática
(`public/index.html` + `public/app.js`, con Tailwind por CDN y sin paso de build) que permite:

- Crear tareas y editarlas (el formulario envía `POST` o `PUT`).
- Listar con filtros por estado y responsable, elegir cuántas por página y paginar.
- Ver, editar y borrar cada tarea desde su fila. **Ver** abre una modal con el detalle completo
  de la tarea (cargado con `GET /tasks/:id`) y un botón para editarla.
- Ver en el panel **Última respuesta** el método, la URL, el código HTTP y el JSON de cada petición.
  Los errores de validación (400) se muestran también debajo de cada campo del formulario.

Es responsive: en pantallas pequeñas la tabla se convierte en tarjetas y el panel de respuesta
pasa debajo del contenido.

### Producción

```bash
npm run build
npm start
```

## Scripts

| Script                 | Qué hace                                                        |
| ---------------------- | --------------------------------------------------------------- |
| `npm run dev`          | Arranca la API con recarga automática (tsx).                    |
| `npm run build`        | Compila TypeScript a `dist/`.                                   |
| `npm start`            | Ejecuta la versión compilada.                                   |
| `npm run migrate`      | Crea la BD si hace falta y aplica las migraciones pendientes.   |
| `npm run migrate:down` | Revierte la última migración aplicada.                          |
| `npm test`             | Ejecuta los tests con Jest.                                     |
| `npm run typecheck`    | Comprueba los tipos sin compilar.                               |

## Migraciones

Las migraciones están en `migrations/` como pares de archivos SQL:

```
migrations/
  001_create_tasks.up.sql     # se aplica con npm run migrate
  001_create_tasks.down.sql   # se revierte con npm run migrate:down
```

Las aplicadas se registran en la tabla `schema_migrations`. Para añadir una nueva, crea
`002_descripcion.up.sql` y `002_descripcion.down.sql`; cada migración se ejecuta en su propia transacción.

## Tests

```bash
npm test
```

Los tests usan la base de datos `DB_DATABASE_TEST` (por defecto `express_api_test`), nunca la de
desarrollo. Antes de ejecutarlos se crea la base de datos si no existe y se aplican las migraciones;
la tabla `tasks` se vacía antes de cada test.

## Modelo de tarea

| Campo           | Tipo                                     | Notas                                   |
| --------------- | ---------------------------------------- | --------------------------------------- |
| `id`            | número                                   | Generado por la BD.                     |
| `titulo`        | texto (1–200)                            | Obligatorio.                            |
| `descripcion`   | texto (máx. 2000) o `null`               | Opcional.                               |
| `estado`        | `pendiente` \| `en_curso` \| `hecha`     | Por defecto `pendiente`.                |
| `responsable`   | texto (1–100)                            | Obligatorio.                            |
| `fechaLimite`   | fecha `YYYY-MM-DD` o `null`              | Opcional.                               |
| `creadoEn`      | fecha y hora ISO                         | Solo lectura.                           |
| `actualizadoEn` | fecha y hora ISO                         | Solo lectura.                           |

## Endpoints

| Método   | Ruta         | Descripción                                   | Éxito |
| -------- | ------------ | --------------------------------------------- | ----- |
| `GET`    | `/tasks`     | Lista tareas (filtros y paginación).          | 200   |
| `POST`   | `/tasks`     | Crea una tarea.                               | 201   |
| `GET`    | `/tasks/:id` | Obtiene una tarea.                            | 200   |
| `PUT`    | `/tasks/:id` | Reemplaza una tarea completa.                 | 200   |
| `PATCH`  | `/tasks/:id` | Actualiza solo los campos enviados.           | 200   |
| `DELETE` | `/tasks/:id` | Borra una tarea.                              | 204   |

### Listar con filtros y paginación

Parámetros de consulta opcionales de `GET /tasks`:

| Parámetro     | Descripción                                    | Por defecto |
| ------------- | ---------------------------------------------- | ----------- |
| `estado`      | `pendiente`, `en_curso` o `hecha`              | —           |
| `responsable` | Nombre exacto del responsable                  | —           |
| `pagina`      | Número de página (desde 1)                     | `1`         |
| `limite`      | Resultados por página (1–100)                  | `10`        |

```bash
curl "http://localhost:3000/tasks?estado=pendiente&responsable=ana&pagina=1&limite=10"
```

```json
{
  "data": [
    {
      "id": 1,
      "titulo": "Preparar la demo",
      "descripcion": null,
      "estado": "pendiente",
      "responsable": "ana",
      "fechaLimite": "2026-12-15",
      "creadoEn": "2026-11-27T22:34:15.893Z",
      "actualizadoEn": "2026-11-27T22:34:15.893Z"
    }
  ],
  "paginacion": { "pagina": 1, "limite": 10, "total": 1, "totalPaginas": 1 }
}
```

### Crear una tarea

```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Preparar la demo","responsable":"ana","fechaLimite":"2026-12-15"}'
```

- `PUT` exige `titulo`, `estado` y `responsable`; `descripcion` y `fechaLimite` quedan a `null` si no se envían.
- `PATCH` acepta cualquier subconjunto de campos (al menos uno).
- Se rechazan los campos desconocidos.

## Errores

Todas las respuestas de error son JSON con un campo `error`:

| Código | Cuándo                                                                   |
| ------ | ------------------------------------------------------------------------ |
| 400    | Datos no válidos, JSON mal formado, id o parámetros de consulta inválidos |
| 404    | La tarea o la ruta no existen                                            |
| 413    | El cuerpo de la petición es demasiado grande                             |
| 500    | Error inesperado del servidor                                            |

Los errores de validación incluyen el detalle por campo:

```json
{
  "error": "Datos no válidos",
  "detalles": [
    { "campo": "titulo", "mensaje": "Demasiado pequeño: se esperaba que texto tuviera >=1 caracteres" },
    { "campo": "fechaLimite", "mensaje": "Debe ser una fecha válida con formato YYYY-MM-DD" }
  ]
}
```

## Estructura del proyecto

```
src/
  app.ts                 # Configuración de Express (rutas y middlewares)
  server.ts              # Punto de entrada
  config/env.ts          # Variables de entorno
  db/                    # Pool de PostgreSQL, creación de BD y migrador
  errors/HttpError.ts    # Errores con código HTTP
  middlewares/           # 404 y manejador de errores
  tasks/                 # Rutas, controlador, esquemas Zod, repositorio y tipos
public/                  # Front de pruebas (HTML + JS + Tailwind por CDN)
migrations/              # Migraciones SQL (up/down)
scripts/migrate.ts       # CLI de migraciones
tests/                   # Tests de Jest
```

## Decisiones tomadas

Se implemento un fronted con tailwind:

- Una sola página public/index.html, servida por Express con express.static, para evitar problemas de CORS.
- Tailwind por CDN, sin paso de build.
- Un formulario para crear o editar tareas, y una tabla con filtros por estado y responsable, botones de paginación y modal para el detalle de la tarea.
- Botones Ver, Editar y Borrar en cada fila, usando fetch contra /tasks.
- Un panel que muestre el código HTTP y el JSON de cada respuesta, para ver también los 400 y 404.

### Git

Se configuró gitflow como estándar para el manejo de versiones.


## A mejorar

- Un CRUD de responsables para establecer las relaciones entre tablas tasks y responsable.
- Un CRUD de revisor/supervisor.
- Un panel de revision de tareas para los supervisores puedan puntuar o dejar comentarios al responsable.
- Un cronJob que notifique a los responsables y/o supervisiores de las tareas sin finalizar y con fecha limite a cumplirse.

## Uso de la IA

El proyecto se desarrolló con la ayuda de Claude (Claude Code), trabajando sobre este repositorio
local.

### Qué le pedí

- Una API REST con Node.js, TypeScript y Express para gestionar tareas: CRUD completo, filtros por
  estado y responsable con paginación, validación con los códigos HTTP correctos, PostgreSQL con
  migraciones, tests y un README con cómo ejecutarlo.
- Que usara mi PostgreSQL local (variables en `.env`, sin subirlo al repositorio) y Jest para los tests.
- Que trabajara de forma incremental, con un commit por tema, y que no hiciera push sin mi permiso.
- Un front sencillo y responsive con Tailwind para probar los endpoints.
- Una modal que cargue el detalle de la tarea al pulsar **Ver**.

### Qué acepté

- El diseño general: Express 5, validación con Zod (con mensajes en español), acceso a la BD con
  `pg` sin ORM y migraciones SQL propias con archivos `up`/`down`.
- Los tests con Jest y Supertest sobre una base de datos separada (`express_api_test`) que se crea y
  migra sola, para no tocar los datos de desarrollo.
- Usar TypeScript 5 en lugar de la 7, porque ts-jest todavía no es compatible con TypeScript 7.
- El formato de las respuestas: `{ data, paginacion }` en el listado y `{ error, detalles }` en los
  errores de validación.
- El front como una única página estática servida por Express, con Tailwind por CDN y un panel que
  muestra el código HTTP y el JSON de cada respuesta.

### Qué corregí

- La primera versión se generó en un entorno en la nube; pedí rehacerla directamente en mi
  repositorio local
- Tuve que recordarle que los tests se hicieran con Jest.
- Reorganicé el repositorio con gitflow: la API en la rama `dev` y el front en
  `feature/api_fronted_page`.