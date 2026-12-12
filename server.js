// ============================================================
// server.js · Arranca el servidor: sirve la página y la API.
// Ejecutar con:  npm start     (necesita el archivo .env)
// ============================================================
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const session = require("express-session");

const config = require("./tabla.js");
const { crearHandlers } = require("./handlers.js");
const { crearAuthRouter } = require("./routes/authRoutes.js");
const { crearPedidoRouter } = require("./routes/pedidoRoutes.js");

const app = express();

// 1. Conexión a MySQL (debe ir antes de crear routers o handlers que usen pool)
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || config.base,
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 5,
});

// 2. Middlewares globales
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "clave_secreta_temporal",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

// 3. Archivos estáticos y carpeta de imágenes de productos
const carpetaUploads = path.join(__dirname, "img", "productos");
fs.mkdirSync(carpetaUploads, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, carpetaUploads);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const nombreSeguro = Date.now() + "-" + Math.round(Math.random() * 1e9) + ext;
    cb(null, nombreSeguro);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // máximo 5 MB
  fileFilter: function (req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Solo se permiten archivos de imagen."));
    }
    cb(null, true);
  },
});

app.use(express.static(__dirname));

// Middleware para permitir crear/eliminar productos solo a administradores
function soloAdmin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.status(401).json({ errores: { general: "Debes iniciar sesión." } });
  }
  if (req.session.usuario.rol !== "admin") {
    return res.status(403).json({ errores: { general: "Solo un administrador puede realizar esta acción." } });
  }
  next();
}

// 4. Rutas de la API
const h = crearHandlers(pool, config);
const authRouter = crearAuthRouter(pool);

app.use("/api/auth", authRouter);
app.use("/api/pedidos", crearPedidoRouter(pool));

app.get("/api/esquema", h.esquema);
app.get("/api/registros", h.listar);
app.post("/api/registros", soloAdmin, upload.single("imagen"), h.crear);
app.delete("/api/registros/:id", soloAdmin, h.eliminar);

// Manejo de errores de Multer (ej. archivo muy pesado o no es imagen)
app.use(function (err, req, res, next) {
  if (err && err.name === "MulterError") {
    return res.status(400).json({ errores: { imagen: "Error al subir la imagen: " + err.message } });
  }
  if (err) {
    return res.status(400).json({ errores: { imagen: err.message } });
  }
  next();
});

// 5. Arranque del servidor y verificación de MySQL
const PUERTO = process.env.PORT || 3000;

app.listen(PUERTO, async function () {
  console.log("Servidor listo en http://localhost:" + PUERTO);
  try {
    await pool.query("SELECT 1");
    console.log(
      "Conexión con MySQL correcta (" + (process.env.DB_NAME || config.base) + ")."
    );
  } catch (error) {
    console.error("No se pudo conectar con MySQL:", error.code);
    console.error(
      "Revisa que MySQL esté encendido y que el archivo .env tenga usuario, clave y base correctos."
    );
  }
});

module.exports = { pool };