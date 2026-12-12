const Carrito = (function () {
    const CLAVE = "carrito-agroquimicos";
    let memoria = []; 
    function leer() {
        try {
            const datos = JSON.parse(localStorage.getItem(CLAVE));
            return Array.isArray(datos) ? datos : [];
        } catch (_) {
            return memoria;
        }
    }

    function guardar(items) {
        memoria = items;
        try {
            localStorage.setItem(CLAVE, JSON.stringify(items));
        } catch (_) {}
    }

    function agregar(producto) {
        const items = leer();
        const existente = items.find((i) => i.nombre === producto.nombre);
        if (existente) {
            existente.cantidad += 1;
            existente.precio = producto.precio;
        } else {
            items.push({ nombre: producto.nombre, precio: producto.precio, cantidad: 1 });
        }
        guardar(items);
    }

    function quitar(nombre) {
        guardar(leer().filter((i) => i.nombre !== nombre));
    }

    function total() {
        return leer().reduce((suma, i) => suma + i.precio * i.cantidad, 0);
    }

    function vaciar() {
        guardar([]);
    }

    function cantidad() {
        return leer().reduce((suma, i) => suma + i.cantidad, 0);
    }

    function formatear(valor) {
        return "$" + Number(valor).toLocaleString("es-CO");
    }

    // Dibuja el carrito en #items-carrito y #total-carrito.
    function pintar(alQuitar) {
        const lista = document.getElementById("items-carrito");
        const items = leer();
        lista.innerHTML = "";

        items.forEach((item) => {
            const li = document.createElement("li");
            const texto = document.createElement("span");
            texto.textContent = `${item.cantidad} x ${item.nombre}: ${formatear(item.precio * item.cantidad)}`;
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "boton cancelar chico";
            boton.textContent = "Quitar";
            boton.addEventListener("click", () => {
                quitar(item.nombre);
                alQuitar();
            });
            li.append(texto, boton);
            lista.appendChild(li);
        });

        document.getElementById("total-carrito").textContent =
            items.length ? "Total: " + formatear(total()) : "Tu carrito está vacío.";
    }

    return { leer, agregar, quitar, vaciar, cantidad, total, formatear, pintar };
})();
