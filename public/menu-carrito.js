/**
 * menu-carrito.js — Lógica del catálogo + carrito flotante
 */
(function () {
  const contador = document.getElementById("contador-carrito");
  const btnAbrir = document.getElementById("btn-abrir-carrito");
  const dialogCarrito = document.getElementById("ventana-carrito");
  const btnCerrarCarrito = document.getElementById("carrito-cerrar");
  const aviso = document.getElementById("aviso-carrito");
  const inputBusqueda = document.getElementById("buscador-productos");
  const lista = document.getElementById("lista-productos") || document.querySelector(".menu-productos");
  const sinResultados = document.getElementById("sin-resultados-busqueda");

  // Diálogos de detalle
  const dialogDetalle = document.getElementById("detalle-producto");
  const detImagen = document.getElementById("detalle-imagen");
  const detNombre = document.getElementById("detalle-nombre");
  const detPrecio = document.getElementById("detalle-precio");
  const detDesc = document.getElementById("detalle-descripcion");
  const detAgregar = document.getElementById("detalle-agregar");
  const detCerrar = document.getElementById("detalle-cerrar");

  let productoActual = null;

  function actualizarContador() {
    if (contador) contador.textContent = Carrito.cantidad();
  }

  function mostrarAviso(texto) {
    if (!aviso) return;
    aviso.textContent = texto;
    aviso.classList.add("visible");
    setTimeout(() => aviso.classList.remove("visible"), 2200);
  }

  function pintarCarritoModal() {
    Carrito.pintar(() => {
      pintarCarritoModal();
      actualizarContador();
    });
  }

  // Agregar desde tarjetas
  function onAgregar(nombre, precio) {
    Carrito.agregar({ nombre, precio: Number(precio) });
    actualizarContador();
    mostrarAviso(`✓ ${nombre} agregado al carrito`);
  }

  // Eventos de las tarjetas (estáticas + dinámicas)
  function bindTarjetas() {
    if (!lista) return;

    lista.querySelectorAll("li").forEach((li) => {
      const nombre = li.dataset.nombre || li.querySelector("h2")?.textContent?.trim();
      const precio = li.dataset.precio || (li.querySelector(".precio")?.textContent || "").replace(/[^\d]/g, "");
      const desc = li.dataset.descripcion || "";
      const img = li.querySelector("img")?.src || "img/Logo.jpg";

      const btnAdd = li.querySelector(".btn-agregar, .boton.principal");
      const btnDet = li.querySelector(".btn-detalle, .boton.secundario");

      if (btnAdd && !btnAdd._bound) {
        btnAdd._bound = true;
        btnAdd.addEventListener("click", () => onAgregar(nombre, precio));
      }

      if (btnDet && !btnDet._bound) {
        btnDet._bound = true;
        btnDet.addEventListener("click", () => {
          productoActual = { nombre, precio: Number(precio), desc, img };
          detImagen.src = img;
          detImagen.alt = nombre;
          detNombre.textContent = nombre;
          detPrecio.textContent = Carrito.formatear(precio);
          detDesc.textContent = desc || "Sin descripción adicional.";
          dialogDetalle.showModal();
        });
      }
    });
  }

  // Búsqueda
  function normalizar(t) {
    return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function filtrar() {
    if (!lista || !inputBusqueda) return;
    const termino = normalizar(inputBusqueda.value.trim());
    let visibles = 0;
    lista.querySelectorAll("li").forEach((li) => {
      const titulo = li.querySelector("h2")?.textContent || "";
      const coincide = !termino || normalizar(titulo).includes(termino);
      li.style.display = coincide ? "" : "none";
      if (coincide) visibles++;
    });
    if (sinResultados) sinResultados.hidden = visibles > 0;
  }

  // Cargar productos desde API (si hay servidor)
  async function cargarDesdeAPI() {
    try {
      const res = await fetch("/api/registros");
      if (!res.ok) return;
      const productos = await res.json();
      const existentes = new Set(
        Array.from(lista.querySelectorAll("li h2")).map((h) => h.textContent.trim().toLowerCase())
      );

      productos.forEach((prod) => {
        const nombre = (prod.nombre || "").trim();
        if (!nombre || existentes.has(nombre.toLowerCase())) {
          // actualizar descripción si existe
          const li = Array.from(lista.querySelectorAll("li")).find(
            (el) => el.querySelector("h2")?.textContent.trim().toLowerCase() === nombre.toLowerCase()
          );
          if (li) li.dataset.descripcion = prod.descripcion || "";
          return;
        }

        const precio = Number(prod.precio) || 0;
        const slug = nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const imgSrc = prod.imagen || (slug ? `img/productos/${slug}.jpg` : "img/Logo.jpg");

        const li = document.createElement("li");
        li.dataset.nombre = nombre;
        li.dataset.precio = precio;
        li.dataset.descripcion = prod.descripcion || "";
        li.innerHTML = `
          <img class="producto-img" src="${imgSrc}" alt="${nombre}" onerror="this.src='img/Logo.jpg'">
          <div class="producto-info">
            <h2>${nombre}</h2>
            <span class="precio">${Carrito.formatear(precio)}</span>
            <div class="botones">
              <button type="button" class="boton principal chico btn-agregar">Agregar</button>
              <button type="button" class="boton secundario chico btn-detalle"><span class="material-symbols-outlined">visibility</span></button>
            </div>
          </div>`;
        lista.appendChild(li);
      });
      bindTarjetas();
    } catch (_) {}
  }

  // Eventos globales
  if (btnAbrir && dialogCarrito) {
    btnAbrir.addEventListener("click", () => {
      pintarCarritoModal();
      dialogCarrito.showModal();
    });
  }
  if (btnCerrarCarrito) btnCerrarCarrito.addEventListener("click", () => dialogCarrito.close());

  if (detAgregar) {
    detAgregar.addEventListener("click", () => {
      if (productoActual) {
        onAgregar(productoActual.nombre, productoActual.precio);
        dialogDetalle.close();
      }
    });
  }
  if (detCerrar) detCerrar.addEventListener("click", () => dialogDetalle.close());

  if (inputBusqueda) {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) inputBusqueda.value = q;
    inputBusqueda.addEventListener("input", filtrar);
  }

  // Init
  actualizarContador();
  bindTarjetas();
  filtrar();
  cargarDesdeAPI();
})();
