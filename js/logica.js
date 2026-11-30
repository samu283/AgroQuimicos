// ============================================================
// logica.js · Funciones que NO tocan el HTML. Completa los TODO.
// ============================================================

// TODO 1: valida lo escrito. Devuelve un objeto con los errores.
//   titulo   -> obligatorio, mínimo 3 letras (usa .trim())
//   categoria-> no puede ser ""
//   numero   -> debe ser un número mayor que 0
// Ejemplo de resultado: { titulo: "El nombre es obligatorio." }
// Si todo está bien devuelve {} (objeto vacío).

  
  function validar(valores) {
 const errores = {}; if (valores.titulo.trim() === "") errores.titulo = "El nombre es obligatorio.";
 else if (valores.titulo.trim().length < 3) errores.titulo = "Escribe al menos 3 letras."; 
 if (valores.categoria.trim() === "") errores.categoria = "Elige una categoria"; if 
  (isNaN(Number(valores.numero)) || Number(valores.numero) <= 0) errores.numero = "El valor debe ser mayor que 0.";  
 return errores;
}
 


// TODO 2: convierte lo escrito en un objeto con la misma forma que los de DATOS
// { id, titulo, categoria, subtitulo, etiqueta, numero }
function armarItem(valores, nuevoId) {
  return { id : nuevoId,  
           titulo : valores.titulo.trim(),  
           categoria : valores.categoria.trim(),  
           subtitulo : valores.subtitulo, 
           etiqueta: "Nuevo",
           numero: Number(valores.numero)
          };
  
}
// TODO 3: devuelve el id más grande de la lista + 1 (1 si la lista está vacía)
function siguienteId(lista) {
 if (lista.length === 0) return 1;
  return Math.max(...lista.map(d => d.id)) + 1 
}

// TODO 4: filtra por texto (en titulo, sin importar mayúsculas) y por categoría,
// y ordena por numero si orden es "menor" o "mayor". No modifiques la lista original.
function filtrar(lista, texto, categoria, orden) {
  
  let resultado =  lista.filter(d => d.titulo.toLowerCase().includes(texto.trim().toLowerCase()) )
  if (categoria !== ""  && categoria !== "todos"){ 
    resultado = resultado.filter(r => r.categoria === categoria); }
    if (orden === "menor"){resultado.sort ((a,b) => a.numero - b.numero );} 
    else if (orden === "mayor") {resultado.sort ((a,b) => b.numero - a.numero );}
    return resultado;
}

 
if (typeof module !== "undefined") {
  module.exports = { validar, armarItem, siguienteId, filtrar };
}
