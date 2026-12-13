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
