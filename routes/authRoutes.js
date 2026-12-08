const express = require("express");
const { crearAuthController } = require("../controllers/authController.js");

function crearAuthRouter(pool) {
  const router = express.Router();
  const authController = crearAuthController(pool);

  // Cuando llegue una petición POST a /registro, ejecuta registrar
  router.post("/registro", authController.registrar);
  router.post("/login", authController.login);

  return router;
}

module.exports = { crearAuthRouter };