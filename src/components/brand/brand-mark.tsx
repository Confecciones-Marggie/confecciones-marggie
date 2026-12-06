import { cn } from "@/lib/utils";

/**
 * Marca provisional de Confecciones Marggie (tema neutro): monograma «CM» en
 * un círculo del color principal, y el nombre escrito con la fuente de la app.
 * Todo con tokens del tema, así sigue al modo oscuro. Cuando haya logo real,
 * se reemplaza aquí (y los íconos de public/icons) sin tocar las pantallas.
 */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-primary font-bold tracking-tight text-primary-foreground",
        className
      )}
    >
      CM
    </span>
  );
}

/** El nombre completo: «Confecciones» pequeño arriba y «Marggie» grande. */
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex flex-col items-center leading-none text-foreground", className)}>
      <span className="text-[11px] font-semibold tracking-[0.3em] text-muted-foreground uppercase">Confecciones</span>
      <span className="mt-1.5 text-3xl font-bold tracking-tight">Marggie</span>
    </span>
  );
}
