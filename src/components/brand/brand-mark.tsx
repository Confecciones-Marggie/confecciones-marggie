import { cn } from "@/lib/utils";
import logo from "./logo.json";

// Marca de Confecciones Marggie, dibujada con los trazos del logo vectorizado
// (logo.json). «CONFECCIONES» toma el color del texto (sigue al modo oscuro) y
// «Marggie» va en el rojo de la marca (--brand). Los íconos de la app salen de
// los mismos trazos: scripts/generate-icons.mjs.

const [x0, y0, x1, y1] = logo.viewBox;
const PAD = 2;
const WORDMARK_VIEWBOX = `${x0 - PAD} ${y0 - PAD} ${x1 - x0 + PAD * 2} ${y1 - y0 + PAD * 2}`;
const M_PATH = logo.marggie[logo.mIndex];
const [mx, my, mw, mh] = logo.mBox;

/**
 * Ícono de la marca: la «M» del logo en blanco sobre un cuadro rojo
 * redondeado (el mismo dibujo que el ícono de la app en el teléfono).
 */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  // Cuadro alrededor de la M, con aire: la M ocupa ~72 % del ancho.
  const side = mw / 0.72;
  const vx = mx - (side - mw) / 2;
  const vy = my - (side - mh) / 2;
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-[28%] bg-brand", className)}
    >
      <svg viewBox={`${vx} ${vy} ${side} ${side}`} width={size} height={size}>
        <path d={M_PATH} fill="white" />
      </svg>
    </span>
  );
}

/** El logo completo: «CONFECCIONES» arriba y «Marggie» en rojo. El ancho lo da `className` (ej. `w-56`). */
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      role="img"
      aria-label="Confecciones Marggie"
      className={cn("h-auto w-56 text-foreground", className)}
    >
      {logo.confecciones.map((d, i) => (
        <path key={`c${i}`} d={d} fill="currentColor" />
      ))}
      {/* La «S» final viene como trazo (línea), no como relleno. */}
      <path d={logo.confeccionesStroke.d} fill="none" stroke="currentColor" strokeWidth={logo.confeccionesStroke.width} />
      {logo.marggie.map((d, i) => (
        <path key={`m${i}`} d={d} className="fill-brand" />
      ))}
    </svg>
  );
}
