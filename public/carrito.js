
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

    function cantidad() {
        return leer().reduce((suma, i) => suma + i.cantidad, 0);
    }

    function formatear(valor) {
        return "$" + Number(valor).toLocaleString("es-CO");
    }

    return { leer, agregar, cantidad, formatear };
})();
