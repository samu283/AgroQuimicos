const formulario = document.getElementById("formulario");
const estado = document.getElementById("estado");
const contenedor = document.getElementById("contenedor");
const contador = document.getElementById("contador");
const errorGeneral = document.getElementById("error-general");

let esquema = null;

function construirFormulario() {
  if (!esquema || !esquema.campos) return;

  esquema.campos.forEach(function (campo) {
    // No duplicar si ya existe
    if (document.getElementById("campo-" + campo.nombre)) return;

    const caja = document.createElement("div");
    caja.className = "campo";
    caja.id = "campo-" + campo.nombre;

    const etiqueta = document.createElement("label");
    etiqueta.htmlFor = "input-" + campo.nombre;
    etiqueta.textContent = campo.etiqueta;

    let entrada;
    if (campo.tipo === "opcion") {
      entrada = document.createElement("select");
      const vacia = document.createElement("option");
      vacia.value = "";
      vacia.textContent = "Elige una…";
      entrada.appendChild(vacia);
      (campo.opciones || []).forEach(function (o) {
        const opcion = document.createElement("option");
        opcion.value = o;
        opcion.textContent = o;
        entrada.appendChild(opcion);
      });
    } else if (campo.nombre === "imagen") {
      entrada = document.createElement("input");
      entrada.type = "file";
      entrada.accept = "image/*";
    } else if (campo.nombre === "descripcion" || (campo.max && campo.max >= 200)) {
      entrada = document.createElement("textarea");
      entrada.rows = 3;
      entrada.placeholder = "Describe el producto...";
    } else if (campo.tipo === "entero") {
      entrada = document.createElement("input");
      entrada.type = "number";
      entrada.min = campo.min || 0;
      entrada.placeholder = campo.etiqueta;
    } else {
      entrada = document.createElement("input");
      entrada.type = "text";
      entrada.autocomplete = "off";
      entrada.placeholder = campo.etiqueta;
    }

    entrada.id = "input-" + campo.nombre;
    entrada.name = campo.nombre;

    const mensaje = document.createElement("p");
    mensaje.className = "mensaje-error";
    mensaje.id = "error-" + campo.nombre;

    const acciones = formulario.querySelector(".acciones");
    caja.append(etiqueta, entrada, mensaje);
    if (acciones) {
      formulario.insertBefore(caja, acciones);
    } else {
      formulario.appendChild(caja);
    }
  });
}

function pintarTabla(registros) {
  if (!Array.isArray(registros)) registros = [];
  if (contador) contador.textContent = registros.length + " productos registrados";
  if (!contenedor) return;
  contenedor.innerHTML = "";

  if (registros.length === 0) {
    contenedor.innerHTML = '<p class="empty-state" style="padding:2rem;">Aún no hay productos. Agrega el primero arriba.</p>';
    return;
  }

  const tabla = document.createElement("table");
  tabla.className = "tabla-registros";

  const cabecera = tabla.createTHead().insertRow();
  ["id"].concat(esquema.campos.map(c => c.nombre)).concat([""]).forEach(function (texto) {
    const th = document.createElement("th");
    th.textContent = texto;
    cabecera.appendChild(th);
  });

  const cuerpo = tabla.createTBody();
  registros.forEach(function (fila) {
    const tr = cuerpo.insertRow();
    ["id"].concat(esquema.campos.map(c => c.nombre)).forEach(function (nombre) {
      const td = tr.insertCell();
      if (nombre === "imagen" && fila[nombre]) {
        const img = document.createElement("img");
        img.src = fila[nombre];
        img.alt = fila.nombre || "Producto";
        img.style.cssText = "width:56px;height:56px;object-fit:cover;border-radius:8px;";
        td.appendChild(img);
      } else {
        td.textContent = fila[nombre] === null || fila[nombre] === undefined ? "—" : fila[nombre];
      }
    });
    const celdaBoton = tr.insertCell();
    const borrar = document.createElement("button");
    borrar.type = "button";
    borrar.className = "boton cancelar chico";
    borrar.textContent = "Eliminar";
    borrar.addEventListener("click", function () { eliminarRegistro(fila.id); });
    celdaBoton.appendChild(borrar);
  });

  contenedor.appendChild(tabla);
}

async function cargarRegistros() {
  try {
    const respuesta = await fetch("/api/registros");
    const registros = await respuesta.json();
    pintarTabla(registros);
  } catch (_) {
    if (errorGeneral) errorGeneral.textContent = "No se pudieron cargar los productos.";
  }
}

function mostrarErrores(errores) {
  if (!esquema) return;
  esquema.campos.forEach(function (campo) {
    const el = document.getElementById("error-" + campo.nombre);
    const caja = document.getElementById("campo-" + campo.nombre);
    if (el) el.textContent = errores[campo.nombre] || "";
    if (caja) caja.classList.toggle("error", Boolean(errores[campo.nombre]));
  });
  if (errorGeneral) errorGeneral.textContent = errores.general || "";
}

if (formulario) {
  formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const formData = new FormData(formulario);
    if (estado) estado.textContent = "Guardando...";

    try {
      const respuesta = await fetch("/api/registros", {
        method: "POST",
        body: formData,
      });
      const cuerpo = await respuesta.json();

      if (!respuesta.ok) {
        mostrarErrores(cuerpo.errores || { general: cuerpo.error || "Error al guardar" });
        if (estado) estado.textContent = "";
        return;
      }

      mostrarErrores({});
      formulario.reset();
      await cargarRegistros();
      if (estado) estado.textContent = "✓ Producto guardado correctamente";
    } catch (error) {
      if (errorGeneral) errorGeneral.textContent = "No se pudo conectar con el servidor.";
      if (estado) estado.textContent = "";
    }
  });
}

async function eliminarRegistro(id) {
  if (!confirm("¿Eliminar este producto?")) return;
  try {
    const respuesta = await fetch("/api/registros/" + id, { method: "DELETE" });
    if (respuesta.ok) {
      await cargarRegistros();
    } else {
      if (errorGeneral) errorGeneral.textContent = "No se pudo eliminar el registro.";
    }
  } catch (_) {
    if (errorGeneral) errorGeneral.textContent = "Error de conexión al eliminar.";
  }
}

async function iniciar() {
  try {
    const respuesta = await fetch("/api/esquema");
    if (!respuesta.ok) throw new Error("esquema");
    esquema = await respuesta.json();
    const tituloEl = document.getElementById("titulo");
    if (tituloEl && esquema.titulo) tituloEl.textContent = esquema.titulo;
    construirFormulario();
    await cargarRegistros();
  } catch (error) {
    const tituloEl = document.getElementById("titulo");
    if (tituloEl) tituloEl.textContent = "No se pudo conectar con el servidor";
    if (errorGeneral) errorGeneral.textContent = "Revisa que el servidor esté corriendo (npm start) y MySQL activo.";
  }
}

iniciar();
