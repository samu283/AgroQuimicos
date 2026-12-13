/**
 * pedidos.js — Lista y detalle de pedidos del cliente
 */
(function () {
  const tbody = document.getElementById("lista-pedidos");
  const dialog = document.getElementById("detalle-pedido");
  const titulo = document.getElementById("detalle-titulo");
  const texto = document.getElementById("detalle-texto");
  const btnCerrar = document.getElementById("detalle-cerrar");

  function formatear(valor) {
    return "$" + Number(valor).toLocaleString("es-CO");
  }

  function badgeEstado(estado) {
    const e = (estado || "pendiente").toLowerCase();
    let clase = "pendiente";
    if (e.includes("envi") || e.includes("camino")) clase = "enviado";
    if (e.includes("entreg") || e.includes("complet")) clase = "entregado";
    return `<span class="badge-estado-pedido ${clase}">${estado || "Pendiente"}</span>`;
  }

  async function cargar() {
    if (!tbody) return;

    try {
      const res = await fetch("/api/pedidos");
      if (res.status === 401) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align:center; padding:2.5rem;">
              <p style="color:var(--gris-500); margin-bottom:1rem;">Debes iniciar sesión para ver tus pedidos.</p>
              <a href="login.html" class="boton principal">Iniciar sesión</a>
            </td>
          </tr>`;
        return;
      }

      if (!res.ok) throw new Error("Error al cargar");

      const pedidos = await res.json();

      if (!Array.isArray(pedidos) || pedidos.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5">
              <div class="empty-state">
                <span class="material-symbols-outlined">inventory_2</span>
                <p>Aún no tienes pedidos.</p>
                <a href="menu-negocio.html" class="boton principal" style="margin-top:1rem;">Ir al catálogo</a>
              </div>
            </td>
          </tr>`;
        return;
      }

      tbody.innerHTML = "";
      pedidos.forEach((p) => {
        const tr = document.createElement("tr");
        const id = p.id || p.pedido_id || "—";
        const total = p.total != null ? formatear(p.total) : "—";
        const estado = p.estado || "Pendiente";
        const negocio = p.negocio || "AgroQuímicos";

        tr.innerHTML = `
          <td><strong>#${id}</strong></td>
          <td>${negocio}</td>
          <td>${total}</td>
          <td>${badgeEstado(estado)}</td>
          <td>
            <button type="button" class="boton secundario chico btn-ver" data-id="${id}">
              Ver detalle
            </button>
          </td>`;

        tr.querySelector(".btn-ver").addEventListener("click", () => {
          titulo.textContent = `Pedido #${id}`;
          const productos = p.productos || p.items || [];
          let detalle = `Estado: ${estado}\n`;
          if (p.direccion) detalle += `Dirección: ${p.direccion}\n`;
          if (p.telefono) detalle += `Teléfono: ${p.telefono}\n`;
          if (p.notas) detalle += `Notas: ${p.notas}\n`;
          detalle += `\nProductos:\n`;
          if (Array.isArray(productos) && productos.length) {
            productos.forEach((it) => {
              detalle += `• ${it.cantidad || 1} × ${it.nombre} — ${formatear((it.precio || 0) * (it.cantidad || 1))}\n`;
            });
          } else {
            detalle += "—\n";
          }
          if (p.total != null) detalle += `\nTotal: ${formatear(p.total)}`;
          texto.textContent = detalle;
          dialog.showModal();
        });

        tbody.appendChild(tr);
      });
    } catch (_) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; color:var(--gris-500); padding:2rem;">
            No se pudo conectar con el servidor. Ejecuta <code>npm start</code>.
          </td>
        </tr>`;
    }
  }

  if (btnCerrar) btnCerrar.addEventListener("click", () => dialog.close());

  cargar();
})();
