// Íconos de la app (iPhone, Android, pestaña del navegador) con la marca PROVISIONAL de Marggie:
// el monograma «CM» en blanco sobre el color principal del tema (--primary de globals.css).
// Cuando haya logo real, se cambia este dibujo y se corre de nuevo:
//   node scripts/generate-icons.mjs
// El texto se dibuja con Inter Bold de la máquina que lo corre: si no la tiene, usa otra sans y
// conviene revisar el resultado (los PNG generados sí van al repositorio).
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const BG = "#0b72f9"; // ≈ oklch(0.5828 0.2188 258.88), el --primary del tema claro
const FG = "#ffffff";

/** Monograma de alto `fill` × tamaño, centrado. `radius` redondea el fondo (0 = cuadrado). */
export function iconSvg(size, fill = 0.36, radius = 0) {
  const fontSize = Math.round(size * fill);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${BG}"/><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-family="Inter, 'DejaVu Sans', Arial, sans-serif" font-weight="700" font-size="${fontSize}" letter-spacing="${-Math.round(fontSize * 0.04)}" fill="${FG}">CM</text></svg>`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const png = (size, fill) => sharp(Buffer.from(iconSvg(size, fill))).png({ compressionLevel: 9 }).toBuffer();
  const root = new URL("../", import.meta.url);
  await mkdir(new URL("public/icons/", root), { recursive: true });
  // iPhone: 180 (Apple recorta las esquinas solo).
  await writeFile(new URL("src/app/apple-icon.png", root), await png(180));
  // Android / instalación: 192 y 512; «maskable» con el monograma más chico (Android recorta un círculo).
  await writeFile(new URL("public/icons/icon-192.png", root), await png(192));
  await writeFile(new URL("public/icons/icon-512.png", root), await png(512));
  await writeFile(new URL("public/icons/icon-maskable-512.png", root), await png(512, 0.28));
  // Pestaña del navegador: PNG de 64 (la pestaña no necesita más) con esquinas redondeadas.
  await writeFile(new URL("src/app/icon.png", root), await sharp(Buffer.from(iconSvg(64, 0.4, 14))).png().toBuffer());
  console.log("Íconos generados.");
}
