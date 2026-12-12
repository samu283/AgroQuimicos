// ============================================================
// menu-ver-carrito.js · Botón "Ver carrito": abre una ventana sobre el menú.
// Necesita carrito.js y menu-carrito.js cargados antes.
// ============================================================
(function () {
    const ventana = document.getElementById("ventana-carrito");

    function pintar() {
        Carrito.pintar(() => {
            MenuCarrito.actualizarContador();
            pintar();
        });
        document.getElementById("carrito-pagar").hidden = Carrito.cantidad() === 0;
    }

    document.querySelector(".carrito").addEventListener("click", (e) => {
        e.preventDefault();
        pintar();
        ventana.showModal();
    });

    document.getElementById("carrito-cerrar").addEventListener("click", () => ventana.close());
})();
