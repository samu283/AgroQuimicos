/**
 * pedidos.js — Lista y detalle de pedidos (cliente y administrador)
 */
(function () {
  const tbody = document.getElementById("lista-pedidos");
  const dialog = document.getElementById("detalle-pedido");
  const titulo = document.getElementById("detalle-titulo");
  const texto = document.getElementById("detalle-texto");
  const btnCerrar = document.getElementById("detalle-cerrar");
  const btnLimpiar = document.getElementById("btn-limpiar-historial");

  const STORAGE_OCULTOS_ADMIN = "admin_pedidos_ocultos_v1";
  let esAdmin = false;
  let ultimosPedidos = [];

  function leerOcultosAdmin() {
    try {
      const raw = localStorage.getItem(STORAGE_OCULTOS_ADMIN);
      const arr = JSON.parse(raw || "[]");
      return Array.isArray(arr) ? arr.map(Number) : [];
    } catch (_) {
      return [];
    }
  }

  function guardarOcultosAdmin(ids) {
    localStorage.setItem(STORAGE_OCULTOS_ADMIN, JSON.stringify([...new Set(ids)]));
  }

  function esPedidoFinalizado(estado) {
    const e = (estado || "").toLowerCase();
    return e.includes("entreg") || e.includes("complet") || e.includes("cancel");
  }

  function formatear(valor) {
    return "$" + Number(valor).toLocaleString("es-CO");
  }

  function badgeEstado(estado) {
    const e = (estado || "pendiente").toLowerCase();
    let clase = "pendiente";
    if (e.includes("envi") || e.includes("camino") || e.includes("en_camino")) clase = "enviado";
    if (e.includes("entreg") || e.includes("complet")) clase = "entregado";
    if (e.includes("cancel")) clase = "cancelado";
    return `<span class="badge-estado-pedido ${clase}">${estado || "Pendiente"}</span>`;
  }

  function normalizarEstadoSelect(estado) {
    const e = (estado || "").toLowerCase();
    if (e.includes("entreg")) return "Entregado";
    if (e.includes("camino") || e.includes("envi")) return "En camino";
    if (e.includes("cancel")) return "Cancelado";
    return "En preparación";
  }

  async function detectarRol() {
    try {
      const res = await fetch("/api/auth/perfil");
      if (res.ok) {
        const data = await res.json();
        esAdmin = Boolean(data.usuario && data.usuario.rol === "admin");
      }
    } catch (_) {
      esAdmin = false;
    }
    if (btnLimpiar) {
      btnLimpiar.hidden = !esAdmin;
    }
  }

  async function cambiarEstado(idPedido, nuevoEstado) {
    const res = await fetch(`/api/pedidos/${idPedido}/estado`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "No se pudo cambiar el estado.");
      return;
    }
    await cargar();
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
      ultimosPedidos = Array.isArray(pedidos) ? pedidos : [];

      const ocultos = esAdmin ? new Set(leerOcultosAdmin()) : new Set();
      const visibles = esAdmin
        ? ultimosPedidos.filter((p) => !ocultos.has(Number(p.id || p.pedido_id)))
        : ultimosPedidos;

      if (visibles.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5">
              <div class="empty-state">
                <span class="material-symbols-outlined">inventory_2</span>
                <p>${esAdmin ? "No hay pedidos activos por gestionar." : "Aún no tienes pedidos."}</p>
                <a href="menu-negocio.html" class="boton principal" style="margin-top:1rem;">Ir al catálogo</a>
              </div>
            </td>
          </tr>`;
        return;
      }

      tbody.innerHTML = "";
      visibles.forEach((p) => {
        const tr = document.createElement("tr");
        const id = p.id || p.pedido_id || "—";
        const total = p.total != null ? formatear(p.total) : "—";
        const estado = p.estado || "En preparación";
        const estadoSelect = normalizarEstadoSelect(estado);
        const negocio = p.negocio || "AgroQuímicos";

        const controlesAdmin = esAdmin
          ? `
            <select class="select-estado" aria-label="Cambiar estado del pedido #${id}" style="padding:0.35rem 0.5rem; border-radius:6px; border:1px solid #cbd5e1;">
              <option value="En preparación" ${estadoSelect === "En preparación" ? "selected" : ""}>En preparación</option>
              <option value="En camino" ${estadoSelect === "En camino" ? "selected" : ""}>En camino</option>
              <option value="Entregado" ${estadoSelect === "Entregado" ? "selected" : ""}>Entregado</option>
              <option value="Cancelado" ${estadoSelect === "Cancelado" ? "selected" : ""}>Cancelado</option>
            </select>
            ${estadoSelect !== "Entregado" ? `<button type="button" class="boton principal chico btn-entregado">Entregado</button>` : ""}
          `
          : "";

        tr.innerHTML = `
          <td><strong>#${id}</strong></td>
          <td>${negocio}</td>
          <td>${total}</td>
          <td>${badgeEstado(estado)}</td>
          <td>
            <div style="display:flex; flex-wrap:wrap; gap:0.4rem; align-items:center;">
              <button type="button" class="boton secundario chico btn-ver" data-id="${id}">
                Ver detalle
              </button>
              ${controlesAdmin}
            </div>
          </td>`;

        tr.querySelector(".btn-ver").addEventListener("click", () => {
          titulo.textContent = `Pedido #${id}`;
          const productos = p.productos || p.items || [];
          let detalle = `Negocio: ${negocio}\nEstado: ${estado}\n`;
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

        const selectEstado = tr.querySelector(".select-estado");
        if (selectEstado) {
          selectEstado.addEventListener("change", () => cambiarEstado(id, selectEstado.value));
        }

        const btnEntregado = tr.querySelector(".btn-entregado");
        if (btnEntregado) {
          btnEntregado.addEventListener("click", () => cambiarEstado(id, "Entregado"));
        }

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

  if (btnLimpiar) {
    btnLimpiar.addEventListener("click", async () => {
      if (!esAdmin) return;
      const finalizados = ultimosPedidos.filter((p) => esPedidoFinalizado(p.estado));
      if (finalizados.length === 0) {
        alert("No hay pedidos entregados o cancelados para limpiar. Los pedidos en preparación o en camino se mantienen activos.");
        return;
      }
      const confirmar = confirm(
        `¿Limpiar ${finalizados.length} pedido(s) entregados/cancelados de tu panel de administrador? (Los clientes seguirán viendo su historial).`
      );
      if (!confirmar) return;

      const actuales = leerOcultosAdmin();
      const nuevos = finalizados.map((p) => Number(p.id || p.pedido_id)).filter(Boolean);
      guardarOcultosAdmin([...actuales, ...nuevos]);
      await cargar();
    });
  }

  if (btnCerrar) btnCerrar.addEventListener("click", () => dialog.close());

  (async function iniciar() {
    await detectarRol();
    await cargar();
  })();
})();