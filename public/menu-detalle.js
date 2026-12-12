// ============================================================
// menu-detalle.js · Botón "Ver detalle" del menú.
// Necesita que carrito.js y menu-carrito.js se carguen antes.
// ============================================================
(function () {
    const lista = document.querySelector(".menu-productos");
    const dialogo = document.getElementById("detalle-producto");
    const imagen = document.getElementById("detalle-imagen");
    let productoAbierto = null;

    lista.addEventListener("click", (e) => {
        const boton = e.target.closest("button.secundario");
        if (!boton) return;

        const li = boton.closest("li");
        productoAbierto = MenuCarrito.leerProducto(li);
        imagen.src = li.querySelector(".producto-img").src;
        imagen.alt = productoAbierto.nombre;
        document.getElementById("detalle-nombre").textContent = productoAbierto.nombre;
        document.getElementById("detalle-precio").textContent = "Precio: " + Carrito.formatear(productoAbierto.precio);
        // La descripción viene de MySQL (la que se escribe en admin-productos).
        document.getElementById("detalle-descripcion").textContent =
            li.dataset.descripcion || "Este producto todavía no tiene descripción.";
        dialogo.showModal();
    });

    document.getElementById("detalle-agregar").addEventListener("click", () => {
        MenuCarrito.agregar(productoAbierto);
        dialogo.close();
    });
    document.getElementById("detalle-cerrar").addEventListener("click", () => dialogo.close());
})();
