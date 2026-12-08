function soloAdmin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.status(401).json({ error: "Debes iniciar sesión" });
  }

  if (req.session.usuario.rol !== "admin") {
    return res.status(403).json({ error: "Acceso denegado: se requiere rol admin" });
  }

  next(); // Todo bien, continúa hacia la ruta
}

module.exports = { soloAdmin };