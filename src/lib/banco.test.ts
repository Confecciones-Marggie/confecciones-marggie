import { readSheet } from "read-excel-file/node";
import { expect, it } from "vitest";
import writeExcelFile from "write-excel-file/node";

import { celdasAch, filasAch, nombreBanco, type PagoBanco } from "./banco";

const p = (x: Partial<PagoBanco>): PagoBanco => ({
  nombre: "Ana María", apellido: "Núñez de León", cedula: "8-123-456", idBeneficiario: null,
  banco: "Banco General", tipoCuenta: "ahorros", numeroCuenta: "0412345678901", netoCents: 11_730, ...x,
});

it("nombre: primer nombre y apellido, sin tildes ni Ñ, con sus partículas", () => {
  expect(nombreBanco("Ana María", "Núñez de León")).toBe("ANA NUNEZ");
  expect(nombreBanco("Lill Nairobi", "De la Rosa")).toBe("LILL DE LA ROSA");
});

it("quien no puede ir al archivo sale aparte; quien cobra 0 no sale", () => {
  const r = filasAch([p({}), p({ numeroCuenta: null }), p({ banco: "MultiBank" }), p({ numeroCuenta: "412345678901" }), p({ netoCents: 0 }), p({ idBeneficiario: "AT99", tipoCuenta: "corriente" })]);
  expect(r.filas.map((f) => [f.id, f.tipoCuenta])).toEqual([["8123456", "04"], ["AT99", "03"]]);
  expect(r.fuera.map((f) => f.motivo)).toEqual(["sin_cuenta", "otro_banco", "cuenta_mala"]);
});

it("el Excel: la cuenta conserva el cero del inicio y el monto es número", async () => {
  const { filas } = filasAch([p({}), p({ netoCents: 5_005 })]);
  const buf = await writeExcelFile(celdasAch(filas), { sheet: "TR_ACH" }).toBuffer();
  const rows = await readSheet(buf, "TR_ACH");
  expect(rows).toHaveLength(4);
  expect(rows[1]).toEqual(["8123456", "ANA NUNEZ", "71", "0412345678901", "04", 117.3, "C", "REF*TXT**Paga Planilla\\"]);
  expect(rows[3][5]).toBe(167.35);
});
