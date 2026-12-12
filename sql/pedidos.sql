-- Ejecutar UNA vez en MySQL Workbench, después de tener la base domibarrio.
-- No borra datos: crea las tablas de pedidos y agrega los productos del menú.
SET NAMES utf8mb4;
USE domibarrio;

CREATE TABLE IF NOT EXISTS pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  direccion VARCHAR(255) NOT NULL,
  telefono VARCHAR(15) NOT NULL,
  notas VARCHAR(255),
  total INT NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'En preparación',
  creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS pedido_productos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  precio INT NOT NULL,
  cantidad INT NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
);

-- Productos que ya aparecen en el menú (solo los que falten en el negocio 1)
INSERT INTO productos (negocio_id, nombre, precio)
SELECT 1, n.nombre, n.precio FROM (
  SELECT 'Velas' AS nombre, 1200 AS precio
  UNION ALL SELECT 'Perfumes', 10000
  UNION ALL SELECT 'Nexgard', 53000
  UNION ALL SELECT 'Aceite de coco', 14000
  UNION ALL SELECT 'Flor de jamaica', 10000
  UNION ALL SELECT 'Manzanilla', 10000
  UNION ALL SELECT 'Bicarbonato', 3500
  UNION ALL SELECT 'Acido nitrico', 5000
  UNION ALL SELECT 'Amoniaco', 6000
) AS n
WHERE NOT EXISTS (
  SELECT 1 FROM productos p WHERE p.negocio_id = 1 AND p.nombre = n.nombre
);
