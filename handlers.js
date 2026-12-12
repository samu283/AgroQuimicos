// ============================================================
// handlers.js · SOLUCIÓN. Qué hace el servidor en cada ruta.
// Reciben el "pool" de conexiones y la configuración de la tabla.
// ============================================================
const fs = require("fs");
const path = require("path");
const { validarCampos } = require("./validacion.js");

// Convierte los errores de MySQL en respuestas claras SIN revelar detalles internos.
function responderError(res, error) {
  console.error("Error de base de datos:", error.code, error.sqlMessage || error.message);

  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ errores: { general: "Uno de los ID no existe en la tabla relacionada." } });
  }
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ errores: { general: "Ya existe un registro con ese valor único." } });
  }
  if (error.code === "ER_CHECK_CONSTRAINT_VIOLATED") {
    return res.status(400).json({ errores: { general: "Los datos no cumplen una regla de la base de datos." } });
  }
  return res.status(500).json({ errores: { general: "Error del servidor. Intenta de nuevo." } });
}

function crearHandlers(pool, config) {
  const columnas = config.campos.map(c => c.nombre);
  const lista = columnas.join(", ");

  async function listar(req, res) {
    try {
      const [filas] = await pool.execute(
        "SELECT id, " + lista + " FROM " + config.tabla + " ORDER BY id DESC LIMIT 100"
      );
      res.json(filas);
    } catch (error) {
      responderError(res, error);
    }
  }

  async function crear(req, res) {
    const cuerpoEntrada = { ...(req.body || {}) };

    if (req.file) {
      cuerpoEntrada.imagen = "img/productos/" + req.file.filename;
    }

    const { errores, valores } = validarCampos(config.campos, cuerpoEntrada, config.reglas);
    if (Object.keys(errores).length > 0) {
      // Si hubo error de validación y ya se subió un archivo, borramos el archivo huérfano
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      return res.status(400).json({ errores });
    }

    try {
      const marcas = columnas.map(() => "?").join(", ");
      const sql = "INSERT INTO " + config.tabla + " (" + lista + ") VALUES (" + marcas + ")";
      const [resultado] = await pool.execute(sql, columnas.map(c => valores[c]));

      const [filas] = await pool.execute(
        "SELECT id, " + lista + " FROM " + config.tabla + " WHERE id = ?",
        [resultado.insertId]
      );
      res.status(201).json(filas[0]);
    } catch (error) {
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      responderError(res, error);
    }
  }

  async function eliminar(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ errores: { general: "El id no es válido." } });
    }
    try {
      // Si la tabla tiene columna imagen, recuperamos la ruta para borrar el archivo local si aplica
      let rutaImagen = null;
      if (columnas.includes("imagen")) {
        const [prev] = await pool.execute(
          "SELECT imagen FROM " + config.tabla + " WHERE id = ?",
          [id]
        );
        if (prev.length > 0 && typeof prev[0].imagen === "string" && prev[0].imagen.startsWith("img/productos/")) {
          rutaImagen = path.join(__dirname, prev[0].imagen);
        }
      }

      const [resultado] = await pool.execute("DELETE FROM " + config.tabla + " WHERE id = ?", [id]);
      if (resultado.affectedRows === 0) {
        return res.status(404).json({ errores: { general: "No existe ese registro." } });
      }

      if (rutaImagen) {
        fs.unlink(rutaImagen, () => {});
      }

      res.status(204).end();
    } catch (error) {
      responderError(res, error);
    }
  }

  function esquema(req, res) {
    res.json({
      titulo: config.titulo,
      tabla: config.tabla,
      campos: config.campos,
    });
  }

  return { listar, crear, eliminar, esquema };
}

module.exports = { crearHandlers, responderError };