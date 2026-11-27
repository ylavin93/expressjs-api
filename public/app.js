'use strict';

const $ = (selector) => document.querySelector(selector);

// ---------------------------------------------------------------------------
// Llamadas a la API y panel de respuestas
// ---------------------------------------------------------------------------

function claseSegunCodigo(status) {
  if (status >= 500) return 'bg-red-100 text-red-800';
  if (status >= 400) return 'bg-amber-100 text-amber-800';
  return 'bg-emerald-100 text-emerald-800';
}

function mostrarRespuesta(metodo, url, status, cuerpo) {
  $('#respuesta-peticion').textContent = `${metodo} ${url}`;
  const estado = $('#respuesta-estado');
  estado.innerHTML = '';
  const etiqueta = document.createElement('span');
  etiqueta.className = `inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold ${claseSegunCodigo(status)}`;
  etiqueta.textContent = status === 0 ? 'Sin conexión' : `HTTP ${status}`;
  estado.appendChild(etiqueta);
  $('#respuesta-cuerpo').textContent =
    cuerpo === undefined ? '(sin cuerpo)' : JSON.stringify(cuerpo, null, 2);
}

/** Hace la petición, muestra el resultado en el panel y devuelve { ok, status, body }. */
async function api(metodo, url, datos) {
  const opciones = { method: metodo, headers: {} };
  if (datos !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(datos);
  }

  try {
    const res = await fetch(url, opciones);
    const texto = await res.text();
    let body;
    if (texto) {
      try {
        body = JSON.parse(texto);
      } catch {
        body = texto;
      }
    }
    mostrarRespuesta(metodo, url, res.status, body);
    return { ok: res.ok, status: res.status, body };
  } catch (error) {
    mostrarRespuesta(metodo, url, 0, { error: error.message });
    return { ok: false, status: 0, body: undefined };
  }
}

$('#limpiar-respuesta').addEventListener('click', () => {
  $('#respuesta-peticion').textContent = 'Aún no se ha hecho ninguna petición.';
  $('#respuesta-estado').innerHTML = '';
  $('#respuesta-cuerpo').textContent = '';
});
