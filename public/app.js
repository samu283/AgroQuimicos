// ============================================================
// app.js · Conecta el HTML con logica.js. Completa los TODO.
// ============================================================

const CLAVE = "adso27-" + PROYECTO;

const lista = document.getElementById("lista");
const buscador = document.getElementById("buscador");
const selectCategoria = document.getElementById("categoria");
const selectOrden = document.getElementById("orden");
const contador = document.getElementById("contador");
const formulario = document.getElementById("formulario");
const estado = document.getElementById("estado");
document.getElementById("titulo").textContent = PROYECTO;

function cargar(){
const guardado= localStorage.getItem(CLAVE);
  if(guardado === null){
    return DATOS.slice(); }
  return JSON.parse(guardado);

  
}

function guardar(){
  localStorage.setItem(CLAVE, JSON.stringify(registros))
}
// ---------- Parte 3 (hazla al final): guardar en el navegador ----------
// TODO 9: cargar() -> si localStorage.getItem(CLAVE) es null devuelve DATOS.slice();
//         si no, devuelve JSON.parse(texto)
// TODO 10: guardar() -> localStorage.setItem(CLAVE, JSON.stringify(registros))
let registros = cargar();   // cuando termines TODO 9, cambia esto por: cargar()

// ---------- Parte 1: pintar (ya hecho, léelo) ----------
function crearTarjeta(item) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "tarjeta";

  const cat = document.createElement("p");
  cat.className = "categoria";
  cat.textContent = item.categoria;

  const h3 = document.createElement("h3");
  h3.textContent = item.titulo;

  const sub = document.createElement("p");
  sub.textContent = item.subtitulo;

  const etiqueta = document.createElement("p");
  etiqueta.className = "etiqueta";
  etiqueta.textContent = item.etiqueta;
  
  const valor = document.createElement("p")
  valor.textContent = "$" + item.numero;

  tarjeta.append(cat, h3, sub, etiqueta ) 
  if (item.subtitulo.trim() === "") { tarjeta.append(valor);}
  const btnBorrar = document.createElement("button"); 
       btnBorrar.textContent = "Quitar"; btnBorrar.type = "button";


btnBorrar.addEventListener("click", function () {
  registros = registros.filter(r => r.id !== item.id);
   guardar();
  actualizar();
});
tarjeta.append(btnBorrar);


  return tarjeta;
}



function pintar(elementos) {
  lista.innerHTML = "";
  contador.textContent = elementos.length + " resultados";
  if (elementos.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "vacio";
    vacio.textContent = "No hay resultados con esos filtros.";
    lista.appendChild(vacio);
    return;
  }
  elementos.forEach(item => lista.appendChild(crearTarjeta(item)));
}

function actualizar() {
  pintar(filtrar(registros, buscador.value, selectCategoria.value, selectOrden.value));
}

function llenarCategorias() {
  const categorias = [...new Set(DATOS.map(d => d.categoria))];
  [selectCategoria, document.getElementById("categoria-input")].forEach(function (select) {
    categorias.forEach(function (c) {
      const opcion = document.createElement("option");
      opcion.value = c;
      opcion.textContent = c;
      select.appendChild(opcion);
    });
  });
}

buscador.addEventListener("input", actualizar);
selectCategoria.addEventListener("change", actualizar);
selectOrden.addEventListener("change", actualizar);

// ---------- Parte 2: formulario ----------
function leerFormulario() {
  return {
    titulo: formulario.elements["titulo"].value,
    categoria: formulario.elements["categoria"].value,
    subtitulo: formulario.elements["subtitulo"].value,
    numero: formulario.elements["numero"].value,
  };
}

// TODO 5: mostrarErrores(errores) -> para titulo, categoria y numero:
//   escribe el mensaje en el <p id="error-..."> (o "" si no hay error)
//   y pon/quita la clase "error" en <div id="campo-...">  (classList.toggle)

function mostrarErrores(errores){
["titulo", "categoria", "numero"].forEach(campo => { const msg = errores[campo] || ""; 
   document.querySelector("#error-" + campo).textContent = msg; 
   document.querySelector("#campo-" + campo).classList.toggle("error", Boolean(msg));
})
}
formulario.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const valores = leerFormulario();
   const errores = validar(valores);
  mostrarErrores(errores);
  if (Object.keys(errores).length > 0) return;

  registros.push(armarItem(valores, siguienteId(registros)));
  guardar();
  actualizar();
  formulario.reset();
  estado.textContent = "Guardado ✔";
});

llenarCategorias();
actualizar();




// ============================================================
// app.js (página) · SOLUCIÓN. Habla con el servidor usando fetch.
// ============================================================

const errorGeneral = document.getElementById("error-general");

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

