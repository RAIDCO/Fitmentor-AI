// Utilidades puras de texto compartidas por las reglas de dominio.

// Minúsculas y sin acentos, para comparar palabras clave sin importar cómo se escriban.
export function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Número decimal escrito por una persona: dígitos con punto o coma opcional ("78,5", "78.5", "80").
// Rechaza notación científica, signos, espacios intermedios y textos como "1e2" o "--5".
const REGEX_DECIMAL = /^\d{1,4}([.,]\d{1,2})?$/;
const REGEX_ENTERO = /^\d{1,4}$/;

export function aNumero(valor) {
  const texto = String(valor ?? '').trim();
  if (!REGEX_DECIMAL.test(texto)) return NaN;
  return Number(texto.replace(',', '.'));
}

export function aEntero(valor) {
  const texto = String(valor ?? '').trim();
  if (!REGEX_ENTERO.test(texto)) return NaN;
  return Number(texto);
}

// Deja solo dígitos y un separador decimal mientras el usuario escribe.
export function limpiarDecimal(valor) {
  const soloValidos = String(valor ?? '').replace(/[^0-9.,]/g, '');
  const indice = soloValidos.search(/[.,]/);
  if (indice === -1) return soloValidos.slice(0, 4);
  const entero = soloValidos.slice(0, indice).slice(0, 4);
  const decimales = soloValidos.slice(indice + 1).replace(/[.,]/g, '').slice(0, 2);
  return `${entero}${soloValidos[indice]}${decimales}`;
}

export function limpiarEntero(valor, max = 4) {
  return String(valor ?? '').replace(/\D/g, '').slice(0, max);
}

// Distancia de edición (Levenshtein) para tolerar errores de escritura en el asesor.
export function distancia(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previa = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const actual = [i];
    for (let j = 1; j <= b.length; j++) {
      actual[j] = Math.min(previa[j] + 1, actual[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previa = actual;
  }
  return previa[b.length];
}

// Palabras del texto normalizado (sin signos de puntuación).
export function palabras(texto) {
  return normalizar(texto).split(/[^a-z0-9]+/).filter(Boolean);
}
