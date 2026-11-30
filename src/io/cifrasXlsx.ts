// mixed-use-mvp: el Excel de cifras (Archivo › Exportar › Excel de cifras, y dentro del Paquete completo): tres hojas,
// «Resumen» (las cifras de la Vista general, una columna por opción), «Calificación» (cada palanca y sus variables con
// su puntaje, por opción) y «Departamentos» (una fila por departamento). Lee `cifrasDelProyecto`.
import type { Project } from '../model/schema.ts'
import { cifrasDelProyecto, type Cifras } from '../modules/residential/engine/cifras.ts'
import { PALANCA_ES } from '../modules/residential/engine/calificacion/reglas.ts'
import { xlsxBytes, type Celda, type Hoja } from './xlsx.ts'

const r1 = (v: number) => Math.round(v * 10) / 10
const r2 = (v: number) => Math.round(v * 100) / 100
const pct = (v: number | null) => (v === null ? null : r1(v * 100))

function resumen(cs: Cifras[]): Hoja {
  const fila = (k: string, f: (c: Cifras) => Celda): Celda[] => [k, ...cs.map(f)]
  const tipos = cs[0]?.tipos ?? []
  const rows: Celda[][] = [
    ['Concepto', ...cs.map((c) => c.optionName)],
    fila('Calificación total', (c) => c.calificacion.puntaje),
    fila('Departamentos', (c) => c.deptos),
    fila('Área construida (m²)', (c) => r1(c.construida)),
    fila('Área vendible (m²)', (c) => r1(c.vendible)),
    fila('Niveles', (c) => c.niveles),
    ...tipos.map((t, i) => fila(`Departamentos ${t.name}`, (c) => c.tipos[i]?.count ?? 0)),
    ...tipos.map((t, i) => fila(`Mezcla ${t.name} (%)`, (c) => pct(c.tipos[i]?.mezcla ?? 0))),
    ...tipos.map((t, i) => fila(`Mezcla objetivo ${t.name} (%)`, (c) => pct(c.tipos[i]?.objetivo ?? 0))),
    ...tipos.map((t, i) => fila(`Precio promedio ${t.name} ($)`, (c) => (c.tipos[i]?.precioUnidad == null ? null : Math.round(c.tipos[i].precioUnidad!)))),
    fila('Cajones requeridos', (c) => Math.round(c.cajonesRequeridos)),
    fila('Cajones en sótanos', (c) => c.cajones),
    fila('Sótanos', (c) => c.sotanos),
    fila('Ingreso ($)', (c) => Math.round(c.ingreso)),
    fila('Costo ($)', (c) => Math.round(c.costo)),
    fila('Margen (%)', (c) => pct(c.margen)),
    fila('Precio promedio por departamento ($)', (c) => (c.precioUnidad === null ? null : Math.round(c.precioUnidad))),
    fila('Precio promedio por m² vendible ($)', (c) => (c.precioM2 === null ? null : Math.round(c.precioM2))),
  ]
  return { name: 'Resumen', rows, bold: [0], widths: [38, ...cs.map(() => 18)] }
}

function calificacion(cs: Cifras[]): Hoja {
  const rows: Celda[][] = [['Opción', 'Palanca', 'Variable', 'Valor', 'Unidad', 'Puntaje (−2 a 2)', 'Peso', 'Por qué']]
  const bold = [0]
  for (const c of cs) {
    bold.push(rows.length)
    rows.push([c.optionName, 'Calificación total', null, null, null, c.calificacion.puntaje === null ? null : r2(c.calificacion.puntaje), null, null])
    for (const l of c.calificacion.palancas) {
      bold.push(rows.length)
      rows.push([c.optionName, PALANCA_ES[l.palanca], null, null, null, l.rating, l.peso, null])
      for (const tz of l.trazas) rows.push([c.optionName, PALANCA_ES[l.palanca], tz.variable.label, tz.valor === null ? null : r2(tz.valor), tz.variable.unit, tz.rating, null, tz.porque])
    }
  }
  return { name: 'Calificación', rows, bold, widths: [18, 22, 32, 14, 10, 16, 8, 50] }
}

function departamentos(cs: Cifras[]): Hoja {
  const rows: Celda[][] = [['Opción', 'Edificio', 'Piso', 'Tipología', 'Área (m²)', 'Precio ($)']]
  for (const c of cs) for (const u of c.unidades) rows.push([c.optionName, u.edificio, u.piso, u.tipo, r2(u.area), Math.round(u.precio)])
  return { name: 'Departamentos', rows, bold: [0], widths: [18, 18, 8, 16, 12, 16] }
}

/** Las tres hojas del Excel de cifras. */
export function hojasCifras(p: Project): Hoja[] {
  const cs = cifrasDelProyecto(p)
  return [resumen(cs), calificacion(cs), departamentos(cs)]
}

/** El Excel de cifras como bytes de un .xlsx. */
export const cifrasXlsx = (p: Project): Uint8Array => xlsxBytes(hojasCifras(p))
