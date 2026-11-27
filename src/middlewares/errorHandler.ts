import { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../errors/HttpError';

/** 404 para cualquier ruta que no exista. */
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
};

/**
 * Traduce los errores a respuestas JSON con el código HTTP adecuado:
 * - 400 si los datos no pasan la validación o el JSON está mal formado.
 * - El código del HttpError (p. ej. 404) si se lanzó uno.
 * - 500 para cualquier otro error inesperado.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Datos no válidos',
      detalles: err.issues.map((issue) => ({
        campo: issue.path.join('.') || null,
        mensaje: issue.message,
      })),
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json(
      err.detalles === undefined ? { error: err.message } : { error: err.message, detalles: err.detalles },
    );
    return;
  }

  // Errores de express.json(): cuerpo con JSON inválido o demasiado grande.
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'El cuerpo de la petición es demasiado grande' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
};
