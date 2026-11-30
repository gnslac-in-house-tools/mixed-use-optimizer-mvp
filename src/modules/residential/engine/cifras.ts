// mixed-use-mvp: las cifras de una opción de diseño para presentarlas (la Vista cliente) y exportarlas (el Excel de
// cifras): `derivar` sumado sobre los edificios de la opción (lo que dice el Resumen «Uso mixto»), la mezcla y el precio
// por tipología, cada departamento con su piso, y la calificación por palancas. Puro.
import type { Id, Project } from '../../../model/schema.ts'
import { calificacionDe } from './calificacion/datos.ts'
import type { Calificacion } from './calificacion/calificar.ts'
import { paramsDe } from './defaults.ts'
import { derivar } from './derivar.ts'

export interface CifraTipo {
  id: string
  name: string
  color: string
  count: number
  /** la parte de los departamentos (0 a 1) */
  mezcla: number
  /** la mezcla objetivo (0 a 1) del primer edificio */
  objetivo: number
  area: number
  ingreso: number
  /** precio promedio por departamento y por m²; null sin departamentos */
  precioUnidad: number | null
  precioM2: number | null
}

export interface Depto {
  edificio: string
  piso: number
  tipo: string
  area: number
  precio: number
}

export interface Cifras {
  optionId: Id
  optionName: string
  edificios: number
  deptos: number
  construida: number
  vendible: number
  niveles: number
  cajonesRequeridos: number
  cajones: number
  sotanos: number
  ingreso: number
  costo: number
  /** (ingreso − costo) / ingreso; null sin ingreso */
  margen: number | null
  precioUnidad: number | null
  precioM2: number | null
  tipos: CifraTipo[]
  unidades: Depto[]
  calificacion: Calificacion
}

/** Las cifras de la opción; null si el proyecto no tiene uso mixto o la opción no tiene edificios que deriven. */
export function cifrasDeOpcion(p: Project, optionId: Id): Cifras | null {
  const o = p.options.find((x) => x.id === optionId)
  const tipos = p.residential?.tipos
  if (!o || !tipos) return null
  const ds = o.buildingIds.flatMap((b) => {
    const d = derivar(p, b, o.id)
    return d ? [{ b, d }] : []
  })
  if (!ds.length) return null
  const sum = (f: (d: (typeof ds)[number]['d']) => number) => ds.reduce((a, x) => a + f(x.d), 0)
  const deptos = sum((d) => d.totals.units)
  const vendible = sum((d) => d.totals.nsa)
  const ingreso = sum((d) => d.totals.revenue)
  const costo = sum((d) => d.totals.cost)
  const objetivo = paramsDe(p, ds[0].b).mezcla
  const sumaObj = Object.values(objetivo).reduce((a, b) => a + b, 0) || 1
  const nombreEdificio = (id: Id) => p.buildings.find((b) => b.id === id)?.name ?? id
  const nombreTipo = new Map(tipos.map((t) => [t.id, t.name]))
  const cifrasTipo = tipos.map((t, i): CifraTipo => {
    const count = sum((d) => d.totals.counts[i] ?? 0)
    const area = sum((d) => d.totals.areaT[i] ?? 0)
    const ing = sum((d) => d.totals.revT[i] ?? 0)
    return {
      id: t.id, name: t.name, color: t.color, count, area, ingreso: ing,
      mezcla: deptos ? count / deptos : 0,
      objetivo: (objetivo[t.id] ?? 0) / sumaObj,
      precioUnidad: count ? ing / count : null,
      precioM2: area ? ing / area : null,
    }
  })
  return {
    optionId: o.id,
    optionName: o.name,
    edificios: ds.length,
    deptos,
    construida: sum((d) => d.totals.gfa),
    vendible,
    niveles: Math.max(...ds.map((x) => x.d.niveles.length)),
    cajonesRequeridos: sum((d) => d.totals.req),
    cajones: sum((d) => d.estacionamiento.cajones),
    sotanos: Math.max(...ds.map((x) => x.d.estacionamiento.sotanos)),
    ingreso,
    costo,
    margen: ingreso ? (ingreso - costo) / ingreso : null,
    precioUnidad: deptos ? ingreso / deptos : null,
    precioM2: vendible ? ingreso / vendible : null,
    tipos: cifrasTipo,
    unidades: ds.flatMap(({ b, d }) =>
      d.unidades.map((u) => ({ edificio: nombreEdificio(b), piso: u.nivel, tipo: nombreTipo.get(u.unidad.type) ?? u.unidad.type, area: u.unidad.area, precio: u.precio })),
    ),
    calificacion: calificacionDe(p, o.id),
  }
}

/** Las cifras de cada opción del proyecto que tiene uso mixto, en el orden de las opciones. */
export function cifrasDelProyecto(p: Project): Cifras[] {
  return p.options.flatMap((o) => {
    const c = cifrasDeOpcion(p, o.id)
    return c ? [c] : []
  })
}
