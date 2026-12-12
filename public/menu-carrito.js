
(function () {
    const lista = document.querySelector(".menu-productos");
    const contador = document.getElementById("contador-carrito");
    const aviso = document.getElementById("aviso-carrito");
    let temporizador;

    function leerProducto(li) {
        const textoPrecio = li.querySelector(".precio").textContent;
        return {
            nombre: li.querySelector("h2").textContent.trim(),
            precio: Number(textoPrecio.replace(/\D/g, "")), 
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


    lista.addEventListener("click", (e) => {
        const boton = e.target.closest("button.principal");
        if (boton) agregar(leerProducto(boton.closest("li")));
    });

    // Lo usa menu-detalle.js
    window.MenuCarrito = { leerProducto, agregar };

    window.addEventListener("pageshow", actualizarContador);
    actualizarContador();
})();
