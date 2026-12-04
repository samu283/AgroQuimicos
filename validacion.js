// ============================================================
// validacion.js · SOLUCIÓN. Valida en el SERVIDOR lo que llega de la página.
// Nunca se confía en lo que envía el navegador: cualquiera puede saltarse el formulario.
// ============================================================

// campos: la lista de la tabla (tablas/NN-...js). body: lo que llegó en la petición.
// Devuelve { errores, valores }. Si errores queda vacío, valores está listo para guardar.
function validarCampos(campos, body, reglas) {
  const errores = {};
  const valores = {};

  // Solo se miran los campos de la configuración: lo demás que llegue se ignora.
  campos.forEach(function (campo) {
    const crudo = body[campo.nombre];
    const vacio = crudo === undefined || crudo === null || String(crudo).trim() === "";

    if (vacio) {
      if (campo.opcional) {
        valores[campo.nombre] = null;
      } else {
        errores[campo.nombre] = campo.etiqueta + " es obligatorio.";
      }
      return;
    }

    if (campo.tipo === "texto") {
      if (typeof crudo !== "string") {
        errores[campo.nombre] = campo.etiqueta + " debe ser texto.";
        return;
      }
      const texto = crudo.trim();
      if (campo.min && texto.length < campo.min) {
        errores[campo.nombre] = campo.etiqueta + ": escribe al menos " + campo.min + " letras.";
      } else if (campo.max && texto.length > campo.max) {
        errores[campo.nombre] = campo.etiqueta + ": máximo " + campo.max + " letras.";
      } else {
        valores[campo.nombre] = texto;
      }
    } else if (campo.tipo === "entero") {
      const texto = String(crudo).trim();
      if (!/^-?\d+$/.test(texto)){
        errores[campo.nombre] = campo.etiqueta + " debe ser un número entero.";
      } else {
        const numero = Number(texto)
       if ( campo.min !== undefined && numero < campo.min ) {
        errores[campo.nombre] = campo.etiqueta + ": mínimo " + campo.min + ".";
    } else if (campo.max !== undefined && numero > campo.max) {
      errores[campo.nombre] = campo.etiqueta + ": máximo " + campo.max + ".";
    } else {
      valores[campo.nombre] = numero;
    
       }
      }

      // TODO 1: validar un número entero
      //   - texto = String(crudo).trim()
      //   - debe cumplir /^-?\d+$/  (si no: "debe ser un número entero")
      //   - numero = Number(texto); revisa campo.min y campo.max
      //   - si todo está bien: valores[campo.nombre] = numero
      // Por ahora acepta cualquier cosa (¡inseguro!):
      
    } else if (campo.tipo === "opcion") {

      if (!campo.opciones.includes(crudo)) {
  errores[campo.nombre] = campo.etiqueta + ": elige una opción válida.";
} else {
  valores[campo.nombre] = crudo;
}

      // TODO 2: la opción debe estar en campo.opciones (pista: .includes)
      //   si no está: errores[campo.nombre] = campo.etiqueta + ": elige una opción válida."
      // Por ahora acepta cualquier cosa (¡inseguro!):
      
    }
  });

  if (typeof reglas === "function") reglas(valores, errores);
  return { errores, valores };
}

module.exports = { validarCampos };
