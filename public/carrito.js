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
      items.push({
        nombre: producto.nombre,
        precio: Number(producto.precio),
        cantidad: 1
      });
    }
    guardar(items);
  }

  function quitar(nombre) {
    guardar(leer().filter((i) => i.nombre !== nombre));
  }

  function cambiarCantidad(nombre, delta) {
    const items = leer();
    const item = items.find((i) => i.nombre === nombre);
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) {
      guardar(items.filter((i) => i.nombre !== nombre));
    } else {
      guardar(items);
    }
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

  function pintar(alCambiar) {
    const lista = document.getElementById("items-carrito");
    if (!lista) return;

    const items = leer();
    lista.innerHTML = "";

    if (items.length === 0) {
      const li = document.createElement("li");
      li.style.cssText = "justify-content:center; color:var(--gris-500); border:none;";
      li.textContent = "Tu carrito está vacío";
      lista.appendChild(li);
    } else {
      items.forEach((item) => {
        const li = document.createElement("li");

        const texto = document.createElement("span");
        texto.innerHTML = `<strong>${item.cantidad}×</strong> ${item.nombre}<br><small style="color:var(--gris-500)">${formatear(item.precio * item.cantidad)}</small>`;

        const acciones = document.createElement("div");
        acciones.style.display = "flex";
        acciones.style.gap = "4px";
        acciones.style.alignItems = "center";

        const btnMenos = document.createElement("button");
        btnMenos.type = "button";
        btnMenos.className = "boton secundario chico";
        btnMenos.textContent = "−";
        btnMenos.style.minWidth = "32px";
        btnMenos.addEventListener("click", () => {
          cambiarCantidad(item.nombre, -1);
          if (typeof alCambiar === "function") alCambiar();
        });

        const btnMas = document.createElement("button");
        btnMas.type = "button";
        btnMas.className = "boton secundario chico";
        btnMas.textContent = "+";
        btnMas.style.minWidth = "32px";
        btnMas.addEventListener("click", () => {
          cambiarCantidad(item.nombre, 1);
          if (typeof alCambiar === "function") alCambiar();
        });

        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "boton cancelar chico";
        boton.textContent = "✕";
        boton.addEventListener("click", () => {
          quitar(item.nombre);
          if (typeof alCambiar === "function") alCambiar();
        });

        acciones.append(btnMenos, btnMas, boton);
        li.append(texto, acciones);
        lista.appendChild(li);
      });
    }

    const totalEl = document.getElementById("total-carrito");
    if (totalEl) {
      totalEl.textContent = items.length
        ? "Total: " + formatear(total())
        : "Tu carrito está vacío.";
      if (items.length) totalEl.classList.add("total-final");
    }
  }

  return {
    leer,
    agregar,
    quitar,
    cambiarCantidad,
    vaciar,
    cantidad,
    total,
    formatear,
    pintar
  };
})();
