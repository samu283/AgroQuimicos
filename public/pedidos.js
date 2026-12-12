// ============================================================
// pedidos.js · Tabla de pedidos: ver detalle y cancelar.
// ============================================================
(function () {
    const cuerpo = document.getElementById("lista-pedidos");
    const dialogo = document.getElementById("detalle-pedido");

    function crearBoton(texto, clase, alPulsar) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "boton chico " + clase;
        boton.textContent = texto;
        boton.addEventListener("click", alPulsar);
        return boton;
    }

    function verDetalle(pedido) {
        const productos = pedido.productos.map((p) => `${p.cantidad} x ${p.nombre}`).join("\n");
        document.getElementById("detalle-titulo").textContent = "Pedido " + pedido.id;
        document.getElementById("detalle-texto").textContent =
            `${productos}\n\nDirección: ${pedido.direccion}\nTeléfono: ${pedido.telefono}\nNotas: ${pedido.notas || "Sin notas"}`;
        dialogo.showModal();
    }

    async function cancelar(id) {
        if (!confirm("¿Cancelar el pedido " + id + "?")) return;
        const respuesta = await fetch(`/api/pedidos/${id}/cancelar`, { method: "PATCH" });
        if (!respuesta.ok) alert("No se pudo cancelar el pedido.");
        pintar();
    }

    function mostrarMensaje(texto) {
        cuerpo.innerHTML = "";
        const celda = cuerpo.insertRow().insertCell();
        celda.colSpan = 5;
        celda.textContent = texto;
    }

    async function pintar() {
        let pedidos;
        try {
            const respuesta = await fetch("/api/pedidos");
            if (respuesta.status === 401) return mostrarMensaje("Inicia sesión para ver tus pedidos.");
            if (!respuesta.ok) return mostrarMensaje("No se pudieron cargar los pedidos.");
            pedidos = await respuesta.json();
        } catch (_) {
            return mostrarMensaje("No se pudo conectar con el servidor. Ejecuta npm start.");
        }
        if (pedidos.length === 0) return mostrarMensaje("Todavía no tienes pedidos.");
        cuerpo.innerHTML = "";

        pedidos.forEach((pedido) => {
            const fila = cuerpo.insertRow();
            [pedido.id, "Agroquimicos la cordialidad", Carrito.formatear(pedido.total), pedido.estado]
                .forEach((valor) => { fila.insertCell().textContent = valor; });

            const botones = document.createElement("div");
            botones.className = "botones";
            botones.appendChild(crearBoton("Ver detalle", "secundario", () => verDetalle(pedido)));
            if (pedido.estado !== "Cancelado") {
                botones.appendChild(crearBoton("Cancelar", "cancelar", () => cancelar(pedido.id)));
            }
            fila.insertCell().appendChild(botones);
        });
    }

    document.getElementById("detalle-cerrar").addEventListener("click", () => dialogo.close());
    window.addEventListener("pageshow", pintar);
    pintar();
})();
