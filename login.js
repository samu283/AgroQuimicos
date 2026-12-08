const formAcceso = document.querySelector("#form-acceso-login");
const btnSalir = document.querySelector("#btn-salir-login");
const saludo = document.querySelector("#saludo-login");
const panelAdmin = document.querySelector("#panel-inventario-login");

function actualizarVistaPorRol(usuario) {
  if (!usuario) {
    btnSalir.style.display = "none";
    formAcceso.reset();
    formAcceso.style.display = "block";
    saludo.textContent = "Invitado";
    panelAdmin.style.display = "none";
    return;
  }
  formAcceso.style.display = "none";
  btnSalir.style.display = "block";
  saludo.textContent = `Hola, ${usuario.nombre} (${usuario.rol})`;
  panelAdmin.style.display = usuario.rol === "admin" ? "block" : "none";
}

// Consultar quién está conectado al cargar la página
async function cargarEstadoInicial() {
  const respuesta = await fetch("/api/auth/perfil");
  if (!respuesta.ok) {
    actualizarVistaPorRol(null);
    return;
  }
  const datos = await respuesta.json();
  actualizarVistaPorRol(datos.usuario);
}

// Enviar login y redirigir a index.html
formAcceso.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const correo = document.querySelector("#correo-login").value;
  const password = document.querySelector("#clave-login").value;

  const respuesta = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, password })
  });

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    alert(datos.error);
    return;
  }

  window.location.href = "index.html";
});

// Cerrar sesión
btnSalir.addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST" });
  actualizarVistaPorRol(null);
});

cargarEstadoInicial();