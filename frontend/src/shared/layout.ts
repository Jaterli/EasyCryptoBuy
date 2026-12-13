// Medidas comunes de la maqueta: barra de navegación, contenido y pie
// usan el mismo ancho máximo y el mismo margen lateral, para que sus bordes coincidan.
// Úsalos juntos en el mismo elemento: maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX}
// (box-sizing: border-box, así el margen queda dentro del ancho máximo).
export const PAGE_MAX_W = "1280px";
export const PAGE_PX = { base: 4, md: 8 };
