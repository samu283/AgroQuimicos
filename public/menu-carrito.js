// ============================================================
// menu-carrito.js · Botón "Agregar al carrito" del menú.
// Necesita que carrito.js se cargue antes.
// ============================================================
(function () {
    const lista = document.querySelector(".menu-productos");
    const contador = document.getElementById("contador-carrito");
    const aviso = document.getElementById("aviso-carrito");
    let temporizador;

    function leerProducto(li) {
        const textoPrecio = li.querySelector(".precio").textContent;
        return {
            nombre: li.querySelector("h2").textContent.trim(),
            precio: Number(textoPrecio.replace(/\D/g, "")), // "Precio: $1.200" -> 1200
        };
    }

    function actualizarContador() {
        contador.textContent = Carrito.cantidad();
    }

    function agregar(producto) {
        Carrito.agregar(producto);
        actualizarContador();
        aviso.textContent = producto.nombre + " se agregó al carrito";
        aviso.classList.add("visible");
        clearTimeout(temporizador);
        temporizador = setTimeout(() => aviso.classList.remove("visible"), 2000);
    }

    // Un solo listener en la lista: sirve también para los productos que llegan de MySQL.
    lista.addEventListener("click", (e) => {
        const boton = e.target.closest("button.principal");
        if (boton) agregar(leerProducto(boton.closest("li")));
    });

    window.addEventListener("pageshow", actualizarContador); // también al volver con "atrás"
    actualizarContador();
})();
