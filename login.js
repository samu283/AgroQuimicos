const formAcceso = document.querySelector("#form-acceso-login");
const btnSalir = document.querySelector("#btn-salir-login");
const saludo = document.querySelector("#saludo-login");
const panelAdmin = document.querySelector("#panel-inventario-login");
const barraUsuario = document.querySelector("#barra-usuario");

function actualizarVistaPorRol(usuario) {
  if (!usuario) {
    if (btnSalir) btnSalir.style.display = "none";
    if (formAcceso) {
      formAcceso.reset();
      formAcceso.style.display = "block";
    }
    if (saludo) saludo.textContent = "Invitado";
    if (panelAdmin) panelAdmin.style.display = "none";
    if (barraUsuario) barraUsuario.style.display = "none";
    return;
  }

  if (formAcceso) formAcceso.style.display = "none";
  if (btnSalir) btnSalir.style.display = "inline-flex";
  if (saludo) saludo.textContent = `Hola, ${usuario.nombre} (${usuario.rol})`;
  if (panelAdmin) panelAdmin.style.display = usuario.rol === "admin" ? "block" : "none";
  if (barraUsuario) barraUsuario.style.display = "block";
}

async function cargarEstadoInicial() {
  try {
    const respuesta = await fetch("/api/auth/perfil");
    if (!respuesta.ok) {
      actualizarVistaPorRol(null);
      return;
    }
    const datos = await respuesta.json();
    actualizarVistaPorRol(datos.usuario);
  } catch (_) {
    actualizarVistaPorRol(null);
  }
}

if (formAcceso) {
  formAcceso.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const correo = document.querySelector("#correo-login").value;
    const password = document.querySelector("#clave-login").value;

    try {
      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, password })
      });

      const datos = await respuesta.json();
      if (!respuesta.ok) {
        alert(datos.error || "Credenciales incorrectas");
        return;
      }

      window.location.href = "index.html";
    } catch (_) {
      alert("No se pudo conectar con el servidor. Ejecuta npm start.");
    }
  });
}

if (btnSalir) {
  btnSalir.addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    actualizarVistaPorRol(null);
  });
}

// Mensaje si viene de registro
if (new URLSearchParams(location.search).get("registrado") === "1") {
  const msg = document.createElement("p");
  msg.style.cssText = "background:#dcfce7;color:#166534;padding:0.75rem 1rem;border-radius:10px;text-align:center;margin-bottom:1rem;font-weight:600;";
  msg.textContent = "✓ Cuenta creada. Ahora inicia sesión.";
  formAcceso?.parentNode?.insertBefore(msg, formAcceso);
}

cargarEstadoInicial();
