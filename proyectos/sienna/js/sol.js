// Posición del sol: lo usan la página (sin cargar el 3D) y el visor.
const LAT = 20.52 * Math.PI / 180, GIRO = 86 * Math.PI / 180; // el norte queda 4° a la derecha del "arriba" del plano
const DECL = {jun: 23.44, equ: 0, dic: -23.44};
export {GIRO};
export function sol(h, f) {
  const D = DECL[f] * Math.PI / 180, H = (h - 12) * Math.PI / 12;
  const sa = Math.sin(LAT) * Math.sin(D) + Math.cos(LAT) * Math.cos(D) * Math.cos(H);
  const alt = Math.asin(sa);
  const az = Math.atan2(-Math.cos(D) * Math.sin(H), Math.sin(D) * Math.cos(LAT) - Math.cos(D) * Math.sin(LAT) * Math.cos(H));
  return {alt, az: (az + 2 * Math.PI) % (2 * Math.PI)};
}
export const orto = f => 12 - Math.acos(-Math.tan(LAT) * Math.tan(DECL[f] * Math.PI / 180)) * 12 / Math.PI;
