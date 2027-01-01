// Datos de Sienna tomados del plano ARQ-01 y de la memoria descriptiva.
// Coordenadas de planta en metros: x desde el eje A (poniente) hacia el eje I; y desde el eje 1 (norte) hacia la calle de los locales (sur).
window.SIENNA = (() => {
  const USOS = {
    comercio: {n: 'Comercio', c: '#E4B740'},
    social: {n: 'Vida social', c: '#45C143'},
    descanso: {n: 'Descanso', c: '#8FB4E8'},
    agua: {n: 'Alberca y terraza', c: '#4DB8C7'},
    servicio: {n: 'Servicios', c: '#B9BDB4'},
    paso: {n: 'Circulación', c: '#E9E2D3'}
  };
  // [id, nombre, uso, x0, y0, x1, y1, medidas interiores, nota]
  const PB = [
    ['estac', 'Estacionamiento', 'servicio', 0, 0, 7.48, 5.93, '7.40 × 5.70 m', 'Dos autos, con portón de madera hacia la calle lateral.'],
    ['alberca', 'Alberca', 'agua', 7.48, 0, 15.78, 4.43, '6.20 × 3.10 m de espejo', 'Patio a doble altura, abierto al cielo. Fondo a −1.20 m.'],
    ['cocineta', 'Cocineta y estancia', 'social', 15.78, 0, 20, 8.08, '4.15 × 7.85 m', 'El área social de planta baja, junto a la alberca.'],
    ['corredor', 'Corredor', 'paso', 7.48, 4.43, 15.78, 5.93, '1.50 m de ancho', 'Une estacionamiento, alberca, escalera y estancia bajo una arcada.'],
    ['nucleo', 'Escalera principal y baño', 'paso', 7.48, 5.93, 15.78, 8.08, '4.00 × 2.00 m la escalera', 'El único acceso a la vivienda. Medio baño para la zona de alberca.'],
    ['terraza', 'Terraza', 'agua', 0, 5.93, 2.08, 13.6, '2.00 × 7.45 m', 'Mira a la calle lateral tras jardineras de piedra y herrería.'],
    ['local04', 'Local 04', 'comercio', 2.08, 5.93, 7.48, 13.6, '5.00 × 7.45 m', 'El más grande. Se abre a la terraza y al parque de enfrente.'],
    ['local03', 'Local 03', 'comercio', 7.48, 8.08, 11.63, 13.6, '4.00 × 5.30 m', 'Cortina de 3.00 m y baño propio.'],
    ['local02', 'Local 02', 'comercio', 11.63, 8.08, 15.78, 13.6, '4.00 × 5.30 m', 'Cortina de 3.00 m y baño propio.'],
    ['local01', 'Local 01', 'comercio', 15.78, 8.08, 20, 13.6, '4.00 × 5.30 m', 'Cortina de 3.00 m y baño propio.']
  ];
  const PA = [
    ['lavado', 'Lavado y alacena', 'servicio', -.5, 0, 2.08, 5.93, '2.35 × 5.70 m', 'Detrás de la cocina, con su propia puerta.'],
    ['cocina', 'Cocina y desayunador', 'social', 2.08, 0, 7.48, 5.93, '5.25 × 4.35 m', 'Abierta al comedor, con barra para cuatro.'],
    ['vacio', 'Vacío sobre la alberca', 'agua', 7.48, 0, 14.28, 4.43, 'Doble altura', 'El patio sube hasta la azotea y mete luz al centro de la casa.'],
    ['visitas', 'Recámara de visitas', 'descanso', 15.78, 0, 20, 3.58, '4.00 × 3.35 m', 'Aparte de las otras tres, junto a la escalera de servicio.'],
    ['escserv', 'Escalera de servicio', 'paso', 15.78, 3.58, 20, 5.93, 'Sube a la azotea', 'Quien da mantenimiento llega a la azotea sin entrar a la casa.'],
    ['social', 'Estancia, comedor y bar', 'social', 0, 5.93, 7.48, 13.6, '7.25 × 7.45 m', 'Un solo espacio en la esquina, con ventanas altas entre paños de piedra.'],
    ['recibidor', 'Recibidor y altar', 'paso', 7.48, 5.93, 11.63, 9.73, 'Llegada de la escalera', 'Aquí se decide: entrar a la casa o seguir a la azotea.'],
    ['distribuidor', 'Distribuidor', 'paso', 11.63, 4.43, 15.78, 12.53, '4.00 × 6.45 m', 'Separa el área social de las recámaras.'],
    ['rec01', 'Recámara 01', 'descanso', 7.48, 9.73, 11.63, 14.6, '4.00 × 4.65 m', 'Ventana con marco de madera hacia la calle.'],
    ['bano', 'Baño', 'servicio', 11.63, 12.53, 15.78, 14.6, '4.00 × 1.85 m', 'Compartido por las recámaras.'],
    ['rec03', 'Recámara 03', 'descanso', 15.78, 5.93, 20, 9.73, '4.00 × 3.65 m', 'Con clóset de piso a techo.'],
    ['rec02', 'Recámara 02', 'descanso', 15.78, 9.73, 20, 14.6, '4.00 × 4.65 m', 'Ventana con marco de madera hacia la calle.']
  ];
  const area = r => (r[5] - r[3]) * (r[6] - r[4]);
  return {
    USOS, PB, PA, area,
    LAT: 20.52, GIRO: 86, // latitud y giro del modelo respecto al norte
    NIVELES: [['Banqueta', 0], ['Planta baja', .15], ['Planta alta', 3.4], ['Azotea', 6.65], ['Pretil', 7.15], ['Cubo de azotea', 9.4]],
    CIFRAS: {terreno: 271.88, pb: 258.63, pa: 258.63, azotea: 10.75, total: 528.01, cos: .9512, cus: 1.942}
  };
})();
