import { BrandWordmark } from "./brand-mark";

/**
 * Pantalla de inicio (solo con la app instalada): la marca en el centro y una rayita que se mueve
 * mientras cargan los datos. Sin JavaScript. Las medidas están en `.startup-splash*` de globals.css.
 */
export function StartupSplash() {
  return (
    <div className="startup-splash" role="status" aria-label="Cargando Confecciones Marggie">
      <BrandWordmark />
      <div className="startup-splash-bar" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
