const bcrypt = require("bcrypt");

const ROLES_PERMITIDOS = ["cliente", "negocio", "repartidor", "admin"];

function crearAuthController(pool) {
  async function registrar(req, res) {
    const { nombre, correo, telefono, password, rol } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({
        error: "Nombre, correo y contraseña son obligatorios",
      });
    }

    try {
      const contrasenaHash = await bcrypt.hash(password, 10);
      const rolLimpio = typeof rol === "string" ? rol.trim().toLowerCase() : "";
      const rolFinal = ROLES_PERMITIDOS.includes(rolLimpio)
        ? rolLimpio
        : "cliente";

      await pool.query(
        "INSERT INTO usuarios (nombre, correo, telefono, contrasena_hash, rol) VALUES (?, ?, ?, ?, ?)",
        [nombre.trim(), correo.trim(), telefono || null, contrasenaHash, rolFinal]
      );

      return res.status(201).json({
        mensaje: "Usuario registrado correctamente",
        rol: rolFinal,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          error: "Ese correo ya está registrado",
        });
      }

      console.error("Error en registro:", error);
      return res.status(500).json({
        error: "Error interno al registrar el usuario",
      });
    }
  }

  function perfil(req, res) {
    if (!req.session.usuario) {
      return res.status(401).json({ error: "No hay sesión activa" });
    }
    return res.json({ usuario: req.session.usuario });
  }

  function logout(req, res) {
    req.session.destroy((error) => {
      if (error) {
        return res.status(500).json({ error: "No se pudo cerrar sesión" });
      }
      res.clearCookie("connect.sid");
      return res.json({ mensaje: "Sesión cerrada" });
    });
  }

  async function login(req, res) {
    const { correo, password } = req.body;

    // 1. Verificar que envíen correo y contraseña
    if (!correo || !password) {
      return res.status(400).json({
        error: "Debes ingresar tu correo y contraseña",
      });
    }

    try {
      // 2. Buscar el usuario por correo en tu tabla usuarios
      const [rows] = await pool.query(
        "SELECT id, nombre, correo, contrasena_hash, rol FROM usuarios WHERE correo = ?",
        [correo.trim()]
      );

      const usuario = rows[0];
      if (!usuario) {
        return res.status(401).json({
          error: "Correo o contraseña incorrectos",
        });
      }

      // 3. Comparar la contraseña escrita con el hash guardado en MySQL
      const passwordValida = await bcrypt.compare(password, usuario.contrasena_hash);
      if (!passwordValida) {
        return res.status(401).json({
          error: "Correo o contraseña incorrectos",
        });
      }

      // 4. Guardar los datos del usuario en la sesión del servidor
      req.session.usuario = {
        id: usuario.id,
        nombre: usuario.nombre,
        rol: usuario.rol,
      };

      // 5. Responder al frontend con los datos básicos (nunca enviamos contrasena_hash)
      return res.json({
        mensaje: "Inicio de sesión exitoso",
        usuario: req.session.usuario,
      });
    } catch (error) {
      console.error("Error en login:", error);
      return res.status(500).json({
        error: "Error interno al iniciar sesión",
      });
    }
  }

  return { registrar, login, perfil, logout };
}

module.exports = { crearAuthController };