// Íconos de la app (iPhone, Android, pestaña del navegador) y logo de los correos,
// a partir de los trazos del logo vectorizado (src/components/brand/logo.json):
//   - íconos: la «M» del logo en blanco sobre el rojo de la marca;
//   - correo: el logo completo (CONFECCIONES negro + Marggie rojo) en PNG.
// Si cambia el logo, se actualiza logo.json y se corre de nuevo:
//   node scripts/generate-icons.mjs
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const BRAND = "#df0209"; // = --brand de globals.css (tema claro)
const root = new URL("../", import.meta.url);
const logo = JSON.parse(await readFile(new URL("src/components/brand/logo.json", root), "utf8"));
const M = logo.marggie[logo.mIndex];
const [mx, my, mw, mh] = logo.mBox;

/** La M centrada en un cuadro de `size`; `fill` = fracción del ancho que ocupa; `radius` redondea el fondo. */
function iconSvg(size, fill = 0.72, radius = 0) {
  const side = mw / fill;
  const vx = mx - (side - mw) / 2;
  const vy = my - (side - mh) / 2;
  const r = (radius / size) * side;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vx} ${vy} ${side} ${side}"><rect x="${vx}" y="${vy}" width="${side}" height="${side}" rx="${r}" fill="${BRAND}"/><path d="${M}" fill="#ffffff"/></svg>`;
}

/** Logo completo con sus colores, `width` px de ancho, fondo transparente. */
function wordmarkSvg(width) {
  const [x0, y0, x1, y1] = logo.viewBox;
  const pad = 4;
  const w = x1 - x0 + pad * 2;
  const h = y1 - y0 + pad * 2;
  const height = Math.round((width * h) / w);
  const paths = [
    ...logo.confecciones.map((d) => `<path d="${d}" fill="#111111"/>`),
    `<path d="${logo.confeccionesStroke.d}" fill="none" stroke="#111111" stroke-width="${logo.confeccionesStroke.width}"/>`,
    ...logo.marggie.map((d) => `<path d="${d}" fill="${BRAND}"/>`),
  ].join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x0 - pad} ${y0 - pad} ${w} ${h}">${paths}</svg>`;
}

const png = (svg) => sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
await mkdir(new URL("public/icons/", root), { recursive: true });
await mkdir(new URL("public/email/", root), { recursive: true });
// iPhone: 180, cuadrado (Apple recorta las esquinas solo).
await writeFile(new URL("src/app/apple-icon.png", root), await png(iconSvg(180)));
// Android / instalación: 192 y 512; «maskable» con la M más chica (Android recorta un círculo).
await writeFile(new URL("public/icons/icon-192.png", root), await png(iconSvg(192)));
await writeFile(new URL("public/icons/icon-512.png", root), await png(iconSvg(512)));
await writeFile(new URL("public/icons/icon-maskable-512.png", root), await png(iconSvg(512, 0.56)));
// Pestaña del navegador: 64 con esquinas redondeadas.
await writeFile(new URL("src/app/icon.png", root), await png(iconSvg(64, 0.8, 14)));
// Correos de invitación: se muestra a 200 px; el doble para pantallas retina.
await writeFile(new URL("public/email/marggie-logo.png", root), await png(wordmarkSvg(400)));
console.log("Íconos y logo de correo generados.");
