import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { cifrasXlsx, hojasCifras } from '../../../io/cifrasXlsx.ts'
import { newProject } from '../../../typologies/index.ts'
import { derivar } from '../engine/derivar.ts'
import { cifrasDeOpcion, cifrasDelProyecto } from '../engine/cifras.ts'
import { proyectoReferencia } from '../engine/referencia.ts'

const p = proyectoReferencia()
const o = p.options[0]

describe('cifrasDeOpcion', () => {
  it('suma derivar sobre los edificios de la opción, como el Resumen', () => {
    const c = cifrasDeOpcion(p, o.id)!
    const ds = o.buildingIds.map((b) => derivar(p, b, o.id)!).filter(Boolean)
    expect(c.deptos).toBeGreaterThan(0)
    expect(c.deptos).toBe(ds.reduce((a, d) => a + d.totals.units, 0))
    expect(c.vendible).toBeCloseTo(ds.reduce((a, d) => a + d.totals.nsa, 0))
    expect(c.ingreso).toBeCloseTo(ds.reduce((a, d) => a + d.totals.revenue, 0))
    expect(c.margen).toBeCloseTo((c.ingreso - c.costo) / c.ingreso)
    expect(c.precioUnidad).toBeCloseTo(c.ingreso / c.deptos)
    expect(c.precioM2).toBeCloseTo(c.ingreso / c.vendible)
  })

  it('por tipología: cuenta, mezcla que suma 1 y precio promedio', () => {
    const c = cifrasDeOpcion(p, o.id)!
    expect(c.tipos.map((t) => t.id)).toEqual(p.residential!.tipos.map((t) => t.id))
    expect(c.tipos.reduce((a, t) => a + t.count, 0)).toBe(c.deptos)
    expect(c.tipos.reduce((a, t) => a + t.mezcla, 0)).toBeCloseTo(1)
    for (const t of c.tipos.filter((x) => x.count)) expect(t.precioUnidad).toBeCloseTo(t.ingreso / t.count)
  })

  it('cada departamento con su piso, tipología y área; y la calificación de la opción', () => {
    const c = cifrasDeOpcion(p, o.id)!
    expect(c.unidades.length).toBeGreaterThan(0)
    const nombres = new Set(p.residential!.tipos.map((t) => t.name))
    for (const u of c.unidades) {
      expect(nombres.has(u.tipo)).toBe(true)
      expect(u.area).toBeGreaterThan(0)
      expect(u.piso).toBeGreaterThan(0)
    }
    expect(c.calificacion.palancas).toHaveLength(5)
  })

  it('nada sin uso mixto', () => {
    const b = newProject('blank')
    expect(cifrasDeOpcion(b, b.options[0].id)).toBeNull()
    expect(cifrasDelProyecto(b)).toEqual([])
  })
})

describe('el Excel de cifras', () => {
  it('trae Resumen, Calificación y Departamentos; una fila por departamento', () => {
    const hs = hojasCifras(p)
    expect(hs.map((h) => h.name)).toEqual(['Resumen', 'Calificación', 'Departamentos'])
    expect(hs[0].rows[0]).toEqual(['Concepto', o.name])
    expect(hs[0].rows.map((r) => r[0])).toEqual(expect.arrayContaining(['Departamentos', 'Área construida (m²)', 'Área vendible (m²)', 'Ingreso ($)', 'Costo ($)', 'Margen (%)', 'Cajones requeridos']))
    expect(hs[1].rows.filter((r) => r[1] !== 'Calificación total' && r[2] === null)).toHaveLength(5)
    expect(hs[2].rows).toHaveLength(1 + cifrasDeOpcion(p, o.id)!.unidades.length)
  })

  it('es un .xlsx que se abre: un zip con el libro y sus tres hojas', () => {
    const z = unzipSync(cifrasXlsx(p))
    expect(strFromU8(z['xl/workbook.xml'])).toContain('name="Departamentos"')
    expect(z['xl/worksheets/sheet3.xml']).toBeDefined()
  })
})
