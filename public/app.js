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

/**
 * Hace la petición, muestra el resultado en el panel (salvo con mostrar: false)
 * y devuelve { ok, status, body }.
 */
async function api(metodo, url, datos, { mostrar = true } = {}) {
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
    if (mostrar) mostrarRespuesta(metodo, url, res.status, body);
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

// ---------------------------------------------------------------------------
// Listado con filtros y paginación
// ---------------------------------------------------------------------------

const ETIQUETAS_ESTADO = {
  pendiente: { texto: 'Pendiente', clase: 'bg-slate-100 text-slate-700' },
  en_curso: { texto: 'En curso', clase: 'bg-sky-100 text-sky-800' },
  hecha: { texto: 'Hecha', clase: 'bg-emerald-100 text-emerald-800' },
};

const estadoListado = { pagina: 1, totalPaginas: 0 };

/** Crea un elemento con clases y texto (el texto nunca se interpreta como HTML). */
function el(tag, clase, texto) {
  const nodo = document.createElement(tag);
  if (clase) nodo.className = clase;
  if (texto !== undefined && texto !== null) nodo.textContent = texto;
  return nodo;
}

function etiquetaEstado(estado) {
  const info = ETIQUETAS_ESTADO[estado] ?? { texto: estado, clase: 'bg-slate-100' };
  return el('span', `inline-block rounded-full px-2 py-0.5 text-xs font-medium ${info.clase}`, info.texto);
}

/** Botones de acción de cada tarea. Las acciones se resuelven con delegación de eventos. */
function botonesAcciones(tarea) {
  const contenedor = el('div', 'flex flex-wrap gap-2 justify-end');
  const botones = [
    ['ver', 'Ver', 'border-slate-300 hover:bg-slate-50'],
    ['editar', 'Editar', 'border-indigo-300 text-indigo-700 hover:bg-indigo-50'],
    ['borrar', 'Borrar', 'border-red-300 text-red-700 hover:bg-red-50'],
  ];
  for (const [accion, texto, clase] of botones) {
    const boton = el('button', `rounded-md border px-2.5 py-1 text-xs font-medium ${clase}`, texto);
    boton.type = 'button';
    boton.dataset.accion = accion;
    boton.dataset.id = tarea.id;
    contenedor.appendChild(boton);
  }
  return contenedor;
}

function filaTabla(tarea) {
  const fila = el('tr', 'align-top');
  fila.appendChild(el('td', 'py-2 pr-3 text-slate-500', `#${tarea.id}`));
  const titulo = el('td', 'py-2 pr-3');
  titulo.appendChild(el('div', 'font-medium', tarea.titulo));
  if (tarea.descripcion) titulo.appendChild(el('div', 'text-xs text-slate-500 line-clamp-2', tarea.descripcion));
  fila.appendChild(titulo);
  const estado = el('td', 'py-2 pr-3');
  estado.appendChild(etiquetaEstado(tarea.estado));
  fila.appendChild(estado);
  fila.appendChild(el('td', 'py-2 pr-3', tarea.responsable));
  fila.appendChild(el('td', 'py-2 pr-3 whitespace-nowrap', tarea.fechaLimite ?? '—'));
  const acciones = el('td', 'py-2');
  acciones.appendChild(botonesAcciones(tarea));
  fila.appendChild(acciones);
  return fila;
}

function tarjeta(tarea) {
  const item = el('li', 'rounded-lg border border-slate-200 p-3');
  const cabecera = el('div', 'flex items-start justify-between gap-2');
  const titulo = el('div', 'min-w-0');
  titulo.appendChild(el('p', 'font-medium break-words', tarea.titulo));
  titulo.appendChild(el('p', 'text-xs text-slate-500', `#${tarea.id} · ${tarea.responsable}`));
  cabecera.appendChild(titulo);
  cabecera.appendChild(etiquetaEstado(tarea.estado));
  item.appendChild(cabecera);
  if (tarea.descripcion) item.appendChild(el('p', 'mt-2 text-sm text-slate-600 break-words', tarea.descripcion));
  const pie = el('div', 'mt-3 flex flex-wrap items-center justify-between gap-2');
  pie.appendChild(el('span', 'text-xs text-slate-500', `Fecha límite: ${tarea.fechaLimite ?? '—'}`));
  pie.appendChild(botonesAcciones(tarea));
  item.appendChild(pie);
  return item;
}

function construirUrlListado() {
  const filtros = new FormData($('#filtros'));
  const params = new URLSearchParams();
  for (const campo of ['estado', 'responsable']) {
    const valor = String(filtros.get(campo) ?? '').trim();
    if (valor) params.set(campo, valor);
  }
  params.set('pagina', String(estadoListado.pagina));
  params.set('limite', String(filtros.get('limite') || 10));
  return `/tasks?${params}`;
}

/** Recarga el listado. Con mostrar: false no pisa en el panel la respuesta de la última acción. */
async function cargarTareas({ mostrar = true } = {}) {
  const { ok, body } = await api('GET', construirUrlListado(), undefined, { mostrar });
  if (!ok) return;

  const { data, paginacion } = body;

  // Si se borró la última tarea de la última página, retrocede una página.
  if (data.length === 0 && paginacion.pagina > 1 && paginacion.total > 0) {
    estadoListado.pagina = Math.max(1, paginacion.totalPaginas);
    return cargarTareas({ mostrar });
  }

  $('#tabla-tareas').replaceChildren(...data.map(filaTabla));
  $('#tarjetas-tareas').replaceChildren(...data.map(tarjeta));
  $('#sin-tareas').classList.toggle('hidden', data.length > 0);

  estadoListado.totalPaginas = paginacion.totalPaginas;
  $('#info-paginacion').textContent = paginacion.total
    ? `Página ${paginacion.pagina} de ${paginacion.totalPaginas} · ${paginacion.total} tareas`
    : '';
  $('#pagina-anterior').disabled = paginacion.pagina <= 1;
  $('#pagina-siguiente').disabled = paginacion.pagina >= paginacion.totalPaginas;
}

$('#filtros').addEventListener('submit', (evento) => {
  evento.preventDefault();
  estadoListado.pagina = 1;
  cargarTareas();
});

$('#filtros').addEventListener('reset', () => {
  // El reset del formulario se aplica después del evento: recarga en el siguiente ciclo.
  setTimeout(() => {
    estadoListado.pagina = 1;
    cargarTareas();
  });
});

$('#filtros').elements.limite.addEventListener('change', () => {
  estadoListado.pagina = 1;
  cargarTareas();
});

$('#pagina-anterior').addEventListener('click', () => {
  if (estadoListado.pagina > 1) {
    estadoListado.pagina -= 1;
    cargarTareas();
  }
});

$('#pagina-siguiente').addEventListener('click', () => {
  if (estadoListado.pagina < estadoListado.totalPaginas) {
    estadoListado.pagina += 1;
    cargarTareas();
  }
});

cargarTareas();

// ---------------------------------------------------------------------------
// Formulario de creación / edición y acciones Ver, Editar y Borrar
// ---------------------------------------------------------------------------

const formulario = $('#formulario-tarea');
let idEnEdicion = null;

function limpiarErrores() {
  formulario.querySelectorAll('[data-error]').forEach((nodo) => (nodo.textContent = ''));
  $('#error-general').textContent = '';
}

/** Muestra bajo cada campo los errores 400 que devuelve la API. */
function mostrarErrores(body) {
  limpiarErrores();
  const generales = [];
  for (const detalle of body?.detalles ?? []) {
    const destino = detalle.campo && formulario.querySelector(`[data-error="${detalle.campo}"]`);
    if (destino) destino.textContent = detalle.mensaje;
    else generales.push(detalle.mensaje);
  }
  if (!body?.detalles) generales.push(body?.error ?? 'Error al guardar la tarea');
  $('#error-general').textContent = generales.join(' · ');
}

function datosFormulario() {
  const datos = Object.fromEntries(new FormData(formulario));
  // Los campos opcionales vacíos se envían como null.
  return {
    titulo: datos.titulo,
    descripcion: datos.descripcion.trim() === '' ? null : datos.descripcion,
    estado: datos.estado,
    responsable: datos.responsable,
    fechaLimite: datos.fechaLimite === '' ? null : datos.fechaLimite,
  };
}

function modoCreacion() {
  idEnEdicion = null;
  formulario.reset();
  limpiarErrores();
  $('#titulo-formulario').textContent = 'Nueva tarea';
  $('#modo-edicion').classList.add('hidden');
  $('#cancelar-edicion').classList.add('hidden');
  $('#boton-guardar').textContent = 'Crear tarea';
}

function modoEdicion(tarea) {
  idEnEdicion = tarea.id;
  limpiarErrores();
  formulario.elements.titulo.value = tarea.titulo;
  formulario.elements.descripcion.value = tarea.descripcion ?? '';
  formulario.elements.estado.value = tarea.estado;
  formulario.elements.responsable.value = tarea.responsable;
  formulario.elements.fechaLimite.value = tarea.fechaLimite ?? '';
  $('#titulo-formulario').textContent = 'Editar tarea';
  $('#modo-edicion').textContent = `#${tarea.id}`;
  $('#modo-edicion').classList.remove('hidden');
  $('#cancelar-edicion').classList.remove('hidden');
  $('#boton-guardar').textContent = 'Guardar cambios';
  formulario.scrollIntoView({ behavior: 'smooth', block: 'start' });
  formulario.elements.titulo.focus({ preventScroll: true });
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const boton = $('#boton-guardar');
  boton.disabled = true;
  try {
    // En edición se usa PUT: el formulario siempre envía la tarea completa.
    const { ok, body } = idEnEdicion
      ? await api('PUT', `/tasks/${idEnEdicion}`, datosFormulario())
      : await api('POST', '/tasks', datosFormulario());
    if (!ok) {
      mostrarErrores(body);
      return;
    }
    modoCreacion();
    await cargarTareas({ mostrar: false });
  } finally {
    boton.disabled = false;
  }
});

$('#cancelar-edicion').addEventListener('click', modoCreacion);

/** Delegación de eventos para los botones Ver / Editar / Borrar de la tabla y las tarjetas. */
async function manejarAccion(evento) {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const id = Number(boton.dataset.id);

  if (boton.dataset.accion === 'ver') {
    await abrirModalTarea(id);
  }

  if (boton.dataset.accion === 'editar') {
    const { ok, body } = await api('GET', `/tasks/${id}`);
    if (ok) modoEdicion(body);
  }

  if (boton.dataset.accion === 'borrar') {
    if (!window.confirm(`¿Borrar la tarea #${id}? Esta acción no se puede deshacer.`)) return;
    const { ok } = await api('DELETE', `/tasks/${id}`);
    if (ok) {
      if (idEnEdicion === id) modoCreacion();
      await cargarTareas({ mostrar: false });
    }
  }
}

$('#tabla-tareas').addEventListener('click', manejarAccion);
$('#tarjetas-tareas').addEventListener('click', manejarAccion);

// ---------------------------------------------------------------------------
// Modal con el detalle de una tarea
// ---------------------------------------------------------------------------

const modal = $('#modal-tarea');
let tareaEnModal = null;

function formatearFechaHora(iso) {
  return new Date(iso).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
}

function mostrarEstadoModal(estado, mensajeError) {
  $('#modal-cargando').classList.toggle('hidden', estado !== 'cargando');
  $('#modal-error').classList.toggle('hidden', estado !== 'error');
  $('#modal-detalle').classList.toggle('hidden', estado !== 'listo');
  $('#modal-error').textContent = mensajeError ?? '';
  $('#modal-editar').disabled = estado !== 'listo';
}

/** Abre la modal y carga la tarea con GET /tasks/:id (la respuesta también sale en el panel). */
async function abrirModalTarea(id) {
  tareaEnModal = null;
  $('#modal-id').textContent = `Tarea #${id}`;
  $('#modal-titulo').textContent = 'Cargando…';
  mostrarEstadoModal('cargando');
  if (!modal.open) modal.showModal();

  const { ok, status, body } = await api('GET', `/tasks/${id}`);
  if (!ok) {
    $('#modal-titulo').textContent = 'No se pudo cargar la tarea';
    mostrarEstadoModal('error', body?.error ?? `Error HTTP ${status}`);
    return;
  }

  tareaEnModal = body;
  $('#modal-titulo').textContent = body.titulo;
  $('#modal-descripcion').textContent = body.descripcion ?? 'Sin descripción';
  $('#modal-descripcion').classList.toggle('text-slate-400', !body.descripcion);
  $('#modal-estado').replaceChildren(etiquetaEstado(body.estado));
  $('#modal-responsable').textContent = body.responsable;
  $('#modal-fecha-limite').textContent = body.fechaLimite ?? '—';
  $('#modal-creado').textContent = formatearFechaHora(body.creadoEn);
  $('#modal-actualizado').textContent = formatearFechaHora(body.actualizadoEn);
  mostrarEstadoModal('listo');
}

function cerrarModal() {
  modal.close();
}

$('#modal-cerrar').addEventListener('click', cerrarModal);
$('#modal-boton-cerrar').addEventListener('click', cerrarModal);

// Cierra al pulsar fuera del contenido (sobre el fondo). Esc lo gestiona <dialog>.
modal.addEventListener('click', (evento) => {
  if (evento.target === modal) cerrarModal();
});

$('#modal-editar').addEventListener('click', () => {
  if (!tareaEnModal) return;
  const tarea = tareaEnModal;
  cerrarModal();
  modoEdicion(tarea);
});
