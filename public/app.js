const formulario = document.getElementById("formulario");
const estado = document.getElementById("estado");
const contenedor = document.getElementById("contenedor");
const contador = document.getElementById("contador");
const errorGeneral = document.getElementById("error-general");

// ============================================================
// app.js (página) · SOLUCIÓN. Habla con el servidor usando fetch.
// ============================================================

let esquema = null; // qué campos tiene la tabla (lo pide al servidor)

// ---------- Dibujar el formulario según el esquema ----------
function construirFormulario() {
  esquema.campos.forEach(function (campo) {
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
      campo.opciones.forEach(function (o) {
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
    } else {
      entrada = document.createElement("input");
      entrada.type = "text";
      entrada.autocomplete = "off";
    }

    entrada.id = "input-" + campo.nombre;
    entrada.name = campo.nombre;

    const mensaje = document.createElement("p");
    mensaje.className = "mensaje-error";
    mensaje.id = "error-" + campo.nombre;
    const acciones = formulario.querySelector(".acciones");
    caja.append(etiqueta, entrada, mensaje);
    formulario.insertBefore(caja, acciones);
  });
}

// ---------- Pintar la tabla de registros ----------
function pintarTabla(registros) {
  contador.textContent = registros.length + " registros (los 100 más recientes)";
  contenedor.innerHTML = "";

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
        img.style.width = "56px";
        img.style.height = "56px";
        img.style.objectFit = "cover";
        img.style.borderRadius = "6px";
        td.appendChild(img);
      } else {
        td.textContent = fila[nombre] === null || fila[nombre] === undefined ? "—" : fila[nombre];
      }
    });
    const celdaBoton = tr.insertCell();
    const borrar = document.createElement("button");
    borrar.className = "btn btn-peligro";
    borrar.textContent = "Eliminar";
    borrar.addEventListener("click", function () { eliminarRegistro(fila.id); });
    celdaBoton.appendChild(borrar);
  });

  contenedor.appendChild(tabla);
}

// ---------- Pedir los registros al servidor (GET) ----------
async function cargarRegistros() {
  const respuesta = await fetch("/api/registros");
  const registros = await respuesta.json();
  pintarTabla(registros);
}

// ---------- Errores que devuelve el servidor ----------
function mostrarErrores(errores) {
  esquema.campos.forEach(function (campo) {
    document.getElementById("error-" + campo.nombre).textContent = errores[campo.nombre] || "";
    document.getElementById("campo-" + campo.nombre).classList.toggle("error", Boolean(errores[campo.nombre]));
  });
  errorGeneral.textContent = errores.general || "";
}

// ---------- Enviar el formulario al servidor (POST con FormData) ----------
formulario.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const formData = new FormData(formulario);
  estado.textContent = "";

  try {
    const respuesta = await fetch("/api/registros", {
      method: "POST",
      body: formData,
    });
    const cuerpo = await respuesta.json();

    if (!respuesta.ok) {
      mostrarErrores(cuerpo.errores || {});
      return;
    }

    mostrarErrores({});
    formulario.reset();
    await cargarRegistros();
    estado.textContent = "Guardado en MySQL ✔";
  } catch (error) {
    errorGeneral.textContent = "No se pudo conectar con el servidor.";
  }
});

// ---------- Eliminar (DELETE) ----------
async function eliminarRegistro(id) {
  const respuesta = await fetch("/api/registros/" + id, { method: "DELETE" });
  if (respuesta.ok) {
    await cargarRegistros();
  } else {
    errorGeneral.textContent = "No se pudo eliminar el registro.";
  }
}

// ---------- Al abrir la página ----------
async function iniciar() {
  try {
    const respuesta = await fetch("/api/esquema");
    esquema = await respuesta.json();
    document.getElementById("titulo").textContent = esquema.titulo;
    construirFormulario();
    await cargarRegistros();
  } catch (error) {
    document.getElementById("titulo").textContent = "No se pudo conectar con el servidor";
  }
}
iniciar();