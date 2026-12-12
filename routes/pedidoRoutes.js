// ============================================================
// pedidoRoutes.js · Crear, ver y cancelar pedidos en MySQL.
// Cada usuario ve solo sus pedidos; el admin los ve todos.
// ============================================================
const express = require("express");

function crearPedidoRouter(pool) {
  const router = express.Router();

  router.use((req, res, next) => {
    if (!req.session.usuario) {
      return res.status(401).json({ error: "Debes iniciar sesión" });
    }
    next();
  });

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
          "SELECT nombre, precio, cantidad FROM pedido_productos WHERE pedido_id = ?",
          [pedido.id]
        );
        pedido.productos = productos;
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
      (p) => p && typeof p.nombre === "string" && Number.isInteger(p.precio) &&
        Number.isInteger(p.cantidad) && p.cantidad > 0 && p.cantidad <= 100
    );
    if (productos.length === 0 || productos.length > 50 || !validos) {
      return res.status(400).json({ error: "El carrito no es válido" });
    }

    let conexion;
    try {
      conexion = await pool.getConnection();
      await conexion.beginTransaction();

      // El precio se comprueba en la base de datos: no se confía en el navegador.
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

  router.patch("/:id/cancelar", async (req, res) => {
    const { id, rol } = req.session.usuario;
    try {
      const sql = "UPDATE pedidos SET estado = 'Cancelado' WHERE id = ?" + (rol === "admin" ? "" : " AND usuario_id = ?");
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
