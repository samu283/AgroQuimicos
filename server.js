// ============================================================
// server.js · SOLUCIÓN. Arranca el servidor: sirve la página y la API.
// Ejecutar con:  npm start     (necesita el archivo .env)
// ============================================================
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
const config = require("./tabla.js");
const { crearHandlers } = require("./handlers.js");
const session = require("express-session");

// Arriba, junto a tus otros require:
const { crearAuthRouter } = require("./routes/authRoutes.js");

// ... después de app.use(session(...)) y app.use(express.static(__dirname)):
const authRouter = crearAuthRouter(pool);
app.use("/api/auth", authRouter);

// Las claves salen del archivo .env, NUNCA se escriben aquí.
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || config.base,
  waitForConnections: true,
  connectionLimit: 5,
});

const h = crearHandlers(pool, config);
const app = express();

app.use(express.json());                                          // entiende JSON en el cuerpo
// 2. Middleware de sesión (antes de las rutas)
app.use(session({
  secret: process.env.SESSION_SECRET || "clave_secreta_temporal",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24
  }
}));
app.use(express.static(__dirname));
          // sirve la página

app.get("/api/esquema", h.esquema);
app.get("/api/registros", h.listar);
app.post("/api/registros", h.crear);
app.delete("/api/registros/:id", h.eliminar);

const PUERTO = process.env.PORT || 3000;
app.listen(PUERTO, async function () {
  console.log("Servidor listo en http://localhost:" + PUERTO);
  try {
    await pool.query("SELECT 1");
    console.log("Conexión con MySQL correcta (" + (process.env.DB_NAME || config.base) + ").");
  } catch (error) {
    console.error("No se pudo conectar con MySQL:", error.code);
    console.error("Revisa que MySQL esté encendido y que el archivo .env tenga usuario, clave y base correctos.");
  }
});

module.exports = { pool };