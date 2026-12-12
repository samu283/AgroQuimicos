// ============================================================
// checkout.js · Muestra el carrito y guarda el pedido.
// ============================================================
(function () {
    const formulario = document.getElementById("form-pedido");
    const mensaje = document.getElementById("mensaje-pedido");

    function pintar() {
        Carrito.pintar(pintar);
    }

    formulario.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (Carrito.cantidad() === 0) {
            mensaje.textContent = "Agrega al menos un producto antes de enviar el pedido.";
            return;
        }

        try {
            const respuesta = await fetch("/api/pedidos", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    direccion: formulario.direccion.value,
                    telefono: formulario.telefono.value,
                    notas: formulario.notas.value,
                    productos: Carrito.leer(),
                }),
            });

            if (respuesta.status === 401) {
                mensaje.innerHTML = 'Debes <a href="login.html"><u>iniciar sesión</u></a> para enviar el pedido. Tu carrito no se borra.';
                return;
            }
            const datos = await respuesta.json();
            if (!respuesta.ok) {
                mensaje.textContent = datos.error;
                return;
            }

            Carrito.vaciar();
            window.location.href = "pedidos.html";
        } catch (_) {
            mensaje.textContent = "No se pudo conectar con el servidor. Ejecuta npm start.";
        }
    });

    window.addEventListener("pageshow", pintar);
    pintar();
})();
