// Tabla de práctica de DomiBarrio: productos
module.exports = {
  base: "domibarrio",
  tabla: "productos",
  titulo: "Productos",
  campos: [
    { nombre: "negocio_id", etiqueta: "ID del negocio", tipo: "entero", min: 1 },
    { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", min: 3, max: 80 },
    { nombre: "precio", etiqueta: "Precio", tipo: "entero", min: 1 },
  ],
};
