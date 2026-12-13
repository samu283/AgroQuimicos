const express = require("express");

function crearPedidoRouter(pool) {
  const router = express.Router();

  router.use((req, res, next) => {
    if (!req.session || !req.session.usuario) {
      return res.status(401).json({ error: "Debes iniciar sesión" });
    }
    next();
  });

  function nombreNegocioPorId(negocioId) {
    if (Number(negocioId) === 2) return "Randy Pets";
    if (Number(negocioId) === 1) return "AgroQuímicos";
    return "AgroQuímicos";
  }

  router.get("/", async (req, res) => {
    const { id, rol } = req.session.usuario;
    try {
      const filtro = rol === "admin" ? "" : "WHERE usuario_id = ?";
      const [pedidos] = await pool.query(
        "SELECT id, direccion, telefono, notas, total, estado FROM pedidos " + filtro + " ORDER BY id DESC",
        rol === "admin" ? [] : [id]
      );

      for (const pedido of pedidos) {
        const [productos] = await pool.query(
          `SELECT pp.nombre, pp.precio, pp.cantidad, pr.negocio_id
           FROM pedido_productos pp
           LEFT JOIN productos pr ON TRIM(LOWER(pr.nombre)) = TRIM(LOWER(pp.nombre))
           WHERE pp.pedido_id = ?`,
          [pedido.id]
        );
        pedido.productos = productos;

        let idsNegocio = [...new Set(productos.map((it) => it.negocio_id).filter(Boolean))];

        // Respaldo: si no hizo match por nombre, buscar producto por precio exacto
        if (idsNegocio.length === 0 && productos.length > 0) {
          for (const it of productos) {
            const [porPrecio] = await pool.query(
              "SELECT negocio_id FROM productos WHERE precio = ? LIMIT 1",
              [it.precio]
            );
            if (porPrecio.length > 0 && porPrecio[0].negocio_id) {
              idsNegocio.push(porPrecio[0].negocio_id);
            }
          }
          idsNegocio = [...new Set(idsNegocio)];
        }

        if (idsNegocio.length === 1) {
          pedido.negocio_id = idsNegocio[0];
          pedido.negocio = nombreNegocioPorId(idsNegocio[0]);
        } else if (idsNegocio.length > 1) {
          pedido.negocio = idsNegocio.map(nombreNegocioPorId).join(" / ");
        } else {
          pedido.negocio = "AgroQuímicos";
        }
      }

      res.json(pedidos);
    } catch (error) {
      console.error("Error al listar pedidos:", error);
      res.status(500).json({ error: "No se pudieron cargar los pedidos" });
    }
  });

  router.post("/", async (req, res) => {
    const direccion = String(req.body.direccion || "").trim();
    const telefono = String(req.body.telefono || "").trim();
    const notas = String(req.body.notas || "").trim();
    const productos = Array.isArray(req.body.productos) ? req.body.productos : [];

    if (!direccion || direccion.length > 255 || notas.length > 255 || !/^[0-9]{10}$/.test(telefono)) {
      return res.status(400).json({ error: "Revisa la dirección, el teléfono y las notas" });
    }
    const validos = productos.every(
      (p) =>
        p &&
        typeof p.nombre === "string" &&
        Number.isInteger(p.precio) &&
        Number.isInteger(p.cantidad) &&
        p.cantidad > 0 &&
        p.cantidad <= 100
    );
    if (productos.length === 0 || productos.length > 50 || !validos) {
      return res.status(400).json({ error: "El carrito no es válido" });
    }

    let conexion;
    try {
      conexion = await pool.getConnection();
      await conexion.beginTransaction();

      for (const p of productos) {
        const [filas] = await conexion.query(
          "SELECT id FROM productos WHERE nombre = ? AND precio = ? AND disponible = 1 LIMIT 1",
          [p.nombre, p.precio]
        );
        if (filas.length === 0) {
          await conexion.rollback();
          return res.status(400).json({
            error: p.nombre + " cambió de precio o no está disponible. Quítalo y agrégalo de nuevo.",
          });
        }
      }

      const total = productos.reduce((suma, p) => suma + p.precio * p.cantidad, 0);
      const [resultado] = await conexion.query(
        "INSERT INTO pedidos (usuario_id, direccion, telefono, notas, total) VALUES (?, ?, ?, ?, ?)",
        [req.session.usuario.id, direccion, telefono, notas || null, total]
      );
      for (const p of productos) {
        await conexion.query(
          "INSERT INTO pedido_productos (pedido_id, nombre, precio, cantidad) VALUES (?, ?, ?, ?)",
          [resultado.insertId, p.nombre, p.precio, p.cantidad]
        );
      }

      await conexion.commit();
      res.status(201).json({ id: resultado.insertId, total });
    } catch (error) {
      if (conexion) await conexion.rollback();
      console.error("Error al crear pedido:", error);
      res.status(500).json({ error: "No se pudo guardar el pedido" });
    } finally {
      if (conexion) conexion.release();
    }
  });

  router.patch("/:id/estado", async (req, res) => {
    if (req.session.usuario.rol !== "admin") {
      return res.status(403).json({ error: "Solo un administrador puede cambiar el estado" });
    }

    const idPedido = Number(req.params.id);
    const nuevoEstado = String(req.body.estado || "").trim();
    const estadosPermitidos = ["En preparación", "En camino", "Entregado", "Cancelado"];

    if (!Number.isInteger(idPedido) || idPedido < 1 || !estadosPermitidos.includes(nuevoEstado)) {
      return res.status(400).json({ error: "Estado o ID de pedido no válido" });
    }

    const candidatos = [
      nuevoEstado,
      nuevoEstado.toLowerCase(),
      nuevoEstado.toLowerCase().replace(/\s+/g, "_").replace(/ó/g, "o"),
    ];

    try {
      let resultado = null;
      let ultimoError = null;

      for (const valor of candidatos) {
        try {
          const [resUpdate] = await pool.query(
            "UPDATE pedidos SET estado = ? WHERE id = ?",
            [valor, idPedido]
          );
          resultado = resUpdate;
          ultimoError = null;
          break;
        } catch (err) {
          ultimoError = err;
        }
      }

      if (ultimoError) {
        console.error("Error al actualizar estado del pedido:", ultimoError);
        return res.status(500).json({
          error: "No se pudo actualizar el estado (" + (ultimoError.code || ultimoError.message) + ")",
        });
      }

      if (!resultado || resultado.affectedRows === 0) {
        return res.status(404).json({ error: "No existe ese pedido" });
      }

      res.json({ id: idPedido, estado: nuevoEstado });
    } catch (error) {
      console.error("Error al actualizar estado del pedido:", error);
      res.status(500).json({ error: "No se pudo actualizar el estado" });
    }
  });

  router.patch("/:id/cancelar", async (req, res) => {
    const { id, rol } = req.session.usuario;
    try {
      const sql =
        "UPDATE pedidos SET estado = 'Cancelado' WHERE id = ?" +
        (rol === "admin" ? "" : " AND usuario_id = ?");
      const [resultado] = await pool.query(sql, rol === "admin" ? [req.params.id] : [req.params.id, id]);
      if (resultado.affectedRows === 0) {
        return res.status(404).json({ error: "No existe ese pedido" });
      }
      res.status(204).end();
    } catch (error) {
      console.error("Error al cancelar pedido:", error);
      res.status(500).json({ error: "No se pudo cancelar el pedido" });
    }
  });

  return router;
}

module.exports = { crearPedidoRouter };