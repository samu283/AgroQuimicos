const express = require("express");
const { crearAuthController } = require("../controllers/authController.js");
const {soloAdmin}= require("../middlewares/authMiddleware.js")

function crearAuthRouter(pool) {
  const router = express.Router();
  const authController = crearAuthController(pool);

  // Cuando llegue una petición POST a /registro, ejecuta registrar
  router.post("/registro", authController.registrar);
  router.post("/login", authController.login);
  router.get("/perfil", authController.perfil);
router.post("/logout", authController.logout);
router.get("/seguridad", soloAdmin, (req, res) => {
  res.json({ mensaje: "Acceso autorizado para administrador", usuario: req.session.usuario });
});

  return router;
}

module.exports = { crearAuthRouter };