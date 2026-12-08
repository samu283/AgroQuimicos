const formRegistro = document.querySelector("#form-registro");
const mensajeRegistro = document.querySelector("#mensaje-registro");

formRegistro.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const nombre = document.querySelector("#nombre-registro").value.trim();
  const correo = document.querySelector("#correo-registro").value.trim();
  const telefono = document.querySelector("#telefono-registro").value.trim();
  const rol = document.querySelector("#rol-registro").value;
  const password = document.querySelector("#clave-registro").value;

  mensajeRegistro.textContent = "Registrando usuario...";

  try {
    const respuesta = await fetch("/api/auth/registro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre,
        correo,
        telefono: telefono || null,
        rol,
        password,
      }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mensajeRegistro.textContent = datos.error || "No se pudo completar el registro";
      return;
    }

    mensajeRegistro.textContent = "Cuenta creada con éxito. Redirigiendo a iniciar sesión...";
    setTimeout(() => {
      window.location.href = "login.html";
    }, 900);
  } catch (error) {
    console.error("Error de red en registro:", error);
    mensajeRegistro.textContent = "Error de conexión con el servidor";
  }
});