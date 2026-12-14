// Los escalones del 3D residencial (Decision "Platforms"): con terreno, un edificio se para en su plataforma y las masas
// que forman un escalón, en la suya (views/scene/laid.ts). El detalle residencial (losas, departamentos, núcleos,
// columnas) no son masas: cada pieza toma la altura del escalón cuya huella la contiene, y una losa que cruza de un
// escalón a otro se parte por sus huellas. Puro.
import type { Id, Point, Polygon } from '../../../model/schema.ts'
import type { DerivedMass, Earthwork } from '../../../engine/types.ts'
import { difference, intersection, union } from '../../../engine/geom/boolean.ts'
import { pointInPolygon } from '../../../engine/geom/polygon.ts'

/** Un escalón de un edificio en la escena: su altura sobre el 0 y la huella de sus masas. */
export interface Escalon {
  y: number
  huellas: Polygon[]
}

/** Los escalones de un edificio (sin terreno, o sin escalones: ninguno), con su altura en la escena por `up`. */
export function escalonesDe(earthwork: Earthwork | null, masses: Record<Id, DerivedMass>, buildingId: Id, up: ((z: number) => number) | null): Escalon[] {
  if (!earthwork || !up) return []
  return earthwork.platforms.flatMap((x) => {
    if (!x.step || x.level === null || !x.buildingIds.includes(buildingId)) return []
    const polys = x.massIds.map((id) => masses[id]?.polygon ?? []).filter((q) => q.length >= 3)
    if (!polys.length) return []
    const huellas = union(polys, []).flatMap((r) => r.slice(0, 1))
    return [{ y: up(x.level), huellas }]
  })
}

/** La altura de un punto: la del escalón cuya huella lo contiene; si ninguno, la del edificio (`base`). */
export function alturaEn(escalones: Escalon[], base: number, p: Point): number {
  return escalones.find((e) => e.huellas.some((h) => pointInPolygon(p, h)))?.y ?? base
}

/** El centro (promedio de vértices) de un contorno. */
export function centro(pts: Point[]): Point {
  return { x: pts.reduce((a, q) => a + q.x, 0) / pts.length, y: pts.reduce((a, q) => a + q.y, 0) / pts.length }
}

/**
 * Una pieza (contorno con sus huecos) partida por los escalones: la parte en la huella de cada uno, a su altura, y lo
 * que queda, a la del edificio. Sin escalones, la pieza entera.
 */
export function partirPorEscalones(outer: Point[], holes: Point[][], escalones: Escalon[], base: number): { outer: Point[]; holes: Point[][]; y: number }[] {
  if (!escalones.length) return [{ outer, holes, y: base }]
  const pieza = [outer, ...holes]
  const partes = (rs: Polygon[][], y: number) => rs.filter((r) => r[0]?.length >= 3).map((r) => ({ outer: r[0], holes: r.slice(1), y }))
  const out = escalones.flatMap((e) => partes(intersection(pieza, e.huellas), e.y))
  return [...out, ...partes(difference(pieza, escalones.flatMap((e) => e.huellas)), base)]
}
