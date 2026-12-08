const bcrypt = require("bcrypt");

function crearAuthController(pool) {
  async function registrar(req, res) {
    const { nombre, correo, telefono, password, rol } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({
        error: "Nombre, correo y contraseña son obligatorios"
      });
    }

    try {
      const contrasenaHash = await bcrypt.hash(password, 10);
      const rolFinal = rol === "admin" ? "admin" : "usuario";

      await pool.query(
        "INSERT INTO usuarios (nombre, correo, telefono, contrasena_hash, rol) VALUES (?, ?, ?, ?, ?)",
        [nombre, correo, telefono || null, contrasenaHash, rolFinal]
      );

      return res.status(201).json({
        mensaje: "Usuario registrado correctamente"
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          error: "Ese correo ya está registrado"
        });
      }

      console.error("Error en registro:", error);
      return res.status(500).json({
        error: "Error interno al registrar el usuario"
      });
    }
  }

  return { registrar };
}

module.exports = { crearAuthController };