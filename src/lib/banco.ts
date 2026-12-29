import { cedulaSinGuiones } from "./personal";

/**
 * El archivo de pago masivo de Banco General (hoja TR_ACH; regla 53 y
 * docs/cuestionario-personal.md). Puro: arma las filas; el Excel se escribe
 * en el navegador.
 */

export const RUTA_BANCO_GENERAL = "71";
export const ADENDA = "REF*TXT**Paga Planilla\\";
export const TITULOS_ACH = ["ID BENEFICIARIO", "NOMBRE BENEFICIARIO", "RUTA BANCO", "CUENTA BANCO", "TIPO CUENTA", "MONTO", "TIPO TRANS.", "ADENDA"];

export interface PagoBanco {
  nombre: string;
  apellido: string;
  cedula: string;
  idBeneficiario: string | null;
  banco: string | null;
  tipoCuenta: string | null;
  numeroCuenta: string | null;
  netoCents: number;
}

export interface FilaAch {
  id: string;
  nombre: string;
  cuenta: string;
  tipoCuenta: "03" | "04";
  montoCents: number;
}

export type MotivoFuera = "sin_cuenta" | "otro_banco" | "cuenta_mala";

const PARTICULAS = new Set(["DE", "DEL", "LA", "LAS", "LOS"]);
/** El primer nombre o apellido, con sus partículas: «De la Rosa Pérez» → «DE LA ROSA». */
function primero(texto: string): string {
  const ws = texto.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().replace(/[^A-Z ]/g, " ").trim().split(/ +/);
  const fin = ws.findIndex((w) => !PARTICULAS.has(w));
  return ws.slice(0, fin < 0 ? ws.length : fin + 1).join(" ");
}

/** Como lo llevan hoy: primer nombre y primer apellido, en mayúsculas, sin tildes ni Ñ. */
export const nombreBanco = (nombre: string, apellido: string) => `${primero(nombre)} ${primero(apellido)}`.trim();

/** Los pagos → las filas del archivo; quien no puede ir se devuelve aparte con el motivo. */
export function filasAch(pagos: PagoBanco[]): { filas: FilaAch[]; fuera: { nombre: string; montoCents: number; motivo: MotivoFuera }[] } {
  const filas: FilaAch[] = [];
  const fuera: { nombre: string; montoCents: number; motivo: MotivoFuera }[] = [];
  for (const p of pagos) {
    if (p.netoCents <= 0) continue;
    const motivo: MotivoFuera | null = !p.numeroCuenta
      ? "sin_cuenta"
      : p.banco !== "Banco General"
        ? "otro_banco"
        : !/^\d{13}$/.test(p.numeroCuenta) || (p.tipoCuenta !== "ahorros" && p.tipoCuenta !== "corriente")
          ? "cuenta_mala"
          : null;
    if (motivo) {
      fuera.push({ nombre: `${p.apellido}, ${p.nombre}`, montoCents: p.netoCents, motivo });
      continue;
    }
    filas.push({
      id: p.idBeneficiario || cedulaSinGuiones(p.cedula),
      nombre: nombreBanco(p.nombre, p.apellido),
      cuenta: p.numeroCuenta!,
      tipoCuenta: p.tipoCuenta === "corriente" ? "03" : "04",
      montoCents: p.netoCents,
    });
  }
  return { filas, fuera };
}

/** Las celdas de la hoja: todo texto salvo el monto, y al final la suma. */
export function celdasAch(filas: FilaAch[]) {
  const texto = (value: string) => ({ value, type: String, format: "@" });
  const monto = (cents: number) => ({ value: cents / 100, type: Number, format: "0.00" });
  const total = filas.reduce((s, f) => s + f.montoCents, 0);
  return [
    TITULOS_ACH.map(texto),
    ...filas.map((f) => [texto(f.id), texto(f.nombre), texto(RUTA_BANCO_GENERAL), texto(f.cuenta), texto(f.tipoCuenta), monto(f.montoCents), texto("C"), texto(ADENDA)]),
    [null, null, null, null, null, { ...monto(total), formula: `SUM(F2:F${filas.length + 1})` }],
  ];
}
