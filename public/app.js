
const formulario = document.getElementById("formulario");
const estado = document.getElementById("estado");
const contenedor = document.getElementById("contenedor");
const contador = document.getElementById("contador");
const errorGeneral = document.getElementById("error-general");



// ============================================================
// app.js (página) · SOLUCIÓN. Habla con el servidor usando fetch.
// ============================================================



let esquema = null;   // qué campos tiene la tabla (lo pide al servidor)

// ---------- Dibujar el formulario según el esquema (ya hecho) ----------
function construirFormulario() {
  const acciones = formulario.querySelector(".acciones");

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

    caja.append(etiqueta, entrada, mensaje);
    formulario.insertBefore(caja, errorGeneral);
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
      td.textContent = fila[nombre] === null ? "—" : fila[nombre];   // textContent: nunca innerHTML con datos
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

// ---------- TODO A: pedir los registros al servidor (GET) ----------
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

// ---------- TODO B: enviar el formulario al servidor (POST) ----------
formulario.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const datos = Object.fromEntries(new FormData(formulario));
  estado.textContent = "";
 try {
  const respuesta = await fetch("/api/registros", {
       method: "POST",
       headers: { "Content-Type": "application/json" },
       body: JSON.stringify(datos),
   });
   const cuerpo = await respuesta.json();

   if (!respuesta.ok) {
    mostrarErrores(cuerpo.errores  || {})
    return ;
   }
   mostrarErrores({});
   formulario.reset();
   await cargarRegistros();
   estado.textContent = "Guardado en MySQL ✔";
 } catch (error) {
   errorGeneral.textContent = "No se pudo conectar con el servidor.";
 }
  // TODO 6: enviar los datos al servidor
  //   const respuesta = await fetch("/api/registros", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify(datos),
  //   });
  //   const cuerpo = await respuesta.json();
  //   - si !respuesta.ok: mostrarErrores(cuerpo.errores || {}); return;
  //   - si salió bien: mostrarErrores({}); formulario.reset(); await cargarRegistros();
  //                    estado.textContent = "Guardado en MySQL ✔";
  //   Envuelve todo en try/catch: en el catch escribe en errorGeneral
  //   "No se pudo conectar con el servidor."
  console.log("Datos que se enviarán:", datos);
});

// ---------- Bonus: eliminar (DELETE) ----------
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

