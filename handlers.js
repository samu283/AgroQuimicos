// ============================================================
// handlers.js · SOLUCIÓN. Qué hace el servidor en cada ruta.
// Reciben el "pool" de conexiones y la configuración de la tabla.
// ============================================================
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
  // OJO: el nombre de la tabla y las columnas salen de NUESTRO archivo de configuración,
  // nunca de lo que envía el usuario. Los valores del usuario SIEMPRE van con "?".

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
    const { errores, valores } = validarCampos(config.campos, req.body || {}, config.reglas);
    if (Object.keys(errores).length > 0) {
      return res.status(400).json({ errores });
    }
    try {
       const marcas = columnas.map(() => "?").join(",");
       const sql = "INSERT INTO " + config.tabla + " (" + lista + ") VALUES (" + marcas + ")";
       const [resultado] = await pool.execute(sql, columnas.map(c => valores[c]));

       const [filas ] = await pool.execute (
          "SELECT id, " + lista + " FROM " + config.tabla + " WHERE id = ?",
        [resultado.insertId]

       );
       res.status(201).json(filas[0])
    } catch (error) {
      responderError(res, error);
    }
   


    // TODO 4: guarda en MySQL con un INSERT que use "?" para cada valor
    //   const marcas = columnas.map(() => "?").join(", ");
    //   const sql = "INSERT INTO " + config.tabla + " (" + lista + ") VALUES (" + marcas + ")";
    //   const [resultado] = await pool.execute(sql, columnas.map(c => valores[c]));
    //   resultado.insertId es el id que asignó AUTO_INCREMENT: busca la fila con
    //   "SELECT id, " + lista + " FROM " + config.tabla + " WHERE id = ?" y responde
    //   res.status(201).json(filas[0]). Envuelve todo en try/catch con responderError(res, error).
    // Por ahora responde que falta este paso:
    res.status(501).json({ errores: { general: "Falta completar el TODO 4 en handlers.js" } });
  }

  async function eliminar(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ errores: { general: "El id no es válido." } });
    }
    try {
      const [resultado] = await pool.execute("DELETE FROM " + config.tabla + " WHERE id = ?", [id]);
      if (resultado.affectedRows === 0) {
        return res.status(404).json({ errores: { general: "No existe ese registro." } });
      }
      res.status(204).end();
    } catch (error) {
      responderError(res, error);
    }
  }

  // Le dice a la página qué campos tiene la tabla, para dibujar el formulario.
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
