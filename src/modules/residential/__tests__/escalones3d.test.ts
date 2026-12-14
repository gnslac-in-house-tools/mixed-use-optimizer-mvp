// Con terreno, el detalle residencial en 3D se para en su escalón: cada pieza toma la altura del escalón que la
// contiene y una losa que cruza dos escalones se parte por sus huellas.
import { describe, expect, it } from 'vitest'
import type { DerivedMass, Earthwork } from '../../../engine/types.ts'
import { alturaEn, escalonesDe, partirPorEscalones } from '../views/escalones3d.ts'

const rect = (x0: number, y0: number, x1: number, y1: number) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]
const masa = (polygon: ReturnType<typeof rect>) => ({ polygon }) as unknown as DerivedMass
const plataforma = (id: string, step: boolean, level: number | null, massIds: string[]) => ({ id, step, buildingIds: ['b1'], massIds, level })
const tierra = (ps: ReturnType<typeof plataforma>[]) => ({ platforms: ps }) as unknown as Earthwork
const masses = { m1: masa(rect(0, 0, 10, 8)), m2: masa(rect(0, 22, 10, 30)), m3: masa(rect(0, 22, 10, 30)) }
const area = (pts: { x: number; y: number }[]) => Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p.x * q.y - q.x * p.y }, 0) / 2)

describe('los escalones del 3D residencial', () => {
  const up = (z: number) => z - 100
  const e = escalonesDe(tierra([plataforma('b1', false, 101, ['m1']), plataforma('s1', true, 105, ['m2', 'm3'])]), masses, 'b1', up)

  it('un escalón por plataforma escalón del edificio, a su altura, con la huella de sus masas', () => {
    expect(e).toHaveLength(1)
    expect(e[0].y).toBe(5)
    expect(e[0].huellas).toHaveLength(1)
  })

  it('sin terreno, sin escalones; los de otro edificio no cuentan', () => {
    expect(escalonesDe(null, masses, 'b1', up)).toEqual([])
    expect(escalonesDe(tierra([plataforma('s1', true, 105, ['m2'])]), masses, 'b1', null)).toEqual([])
    expect(escalonesDe(tierra([plataforma('s1', true, 105, ['m2'])]), masses, 'b2', up)).toEqual([])
  })

  it('un punto toma la altura del escalón que lo contiene; fuera de todos, la del edificio', () => {
    expect(alturaEn(e, 1, { x: 5, y: 26 })).toBe(5)
    expect(alturaEn(e, 1, { x: 5, y: 4 })).toBe(1)
    expect(alturaEn([], 1, { x: 5, y: 26 })).toBe(1)
  })

  it('una losa que cruza se parte: la parte en el escalón a su altura, el resto a la del edificio', () => {
    const partes = partirPorEscalones(rect(0, 0, 10, 30), [], e, 1)
    expect(partes.map((p) => p.y).sort()).toEqual([1, 5])
    expect(area(partes.find((p) => p.y === 5)!.outer)).toBeCloseTo(80)
    expect(area(partes.find((p) => p.y === 1)!.outer)).toBeCloseTo(220)
  })

  it('sin escalones, la pieza entera a la altura del edificio', () => {
    expect(partirPorEscalones(rect(0, 0, 10, 30), [], [], 2)).toEqual([{ outer: rect(0, 0, 10, 30), holes: [], y: 2 }])
  })
})
