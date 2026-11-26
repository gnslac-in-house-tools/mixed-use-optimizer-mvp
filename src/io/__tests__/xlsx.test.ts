import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { colName, xlsxBytes } from '../xlsx.ts'

const partes = (bytes: Uint8Array) => {
  const z = unzipSync(bytes)
  return Object.fromEntries(Object.entries(z).map(([k, v]) => [k, strFromU8(v)]))
}

describe('xlsxBytes', () => {
  it('nombra las columnas como Excel', () => {
    expect([colName(0), colName(25), colName(26), colName(27), colName(701)]).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ'])
  })

  it('escribe un libro con sus hojas, en orden, y las partes que Excel pide', () => {
    const p = partes(xlsxBytes([{ name: 'Resumen', rows: [['a']] }, { name: 'Calificación', rows: [] }, { name: 'Departamentos', rows: [] }]))
    expect(Object.keys(p)).toEqual(expect.arrayContaining(['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml', 'xl/worksheets/sheet3.xml']))
    expect(p['xl/workbook.xml']).toMatch(/<sheet name="Resumen" sheetId="1" r:id="rId1"\/>.*<sheet name="Calificación" sheetId="2" r:id="rId2"\/>.*<sheet name="Departamentos"/s)
    expect(p['[Content_Types].xml']).toContain('/xl/worksheets/sheet3.xml')
  })

  it('los textos van en línea y escapados; los números como números; null deja la celda vacía', () => {
    const p = partes(xlsxBytes([{ name: 'H', rows: [['Área <m²> & "más"', 12.5, null, 3]], bold: [0], widths: [30, 12] }]))
    const s = p['xl/worksheets/sheet1.xml']
    expect(s).toContain('<c r="A1" t="inlineStr" s="1"><is><t xml:space="preserve">Área &lt;m²&gt; &amp; &quot;más&quot;</t></is></c>')
    expect(s).toContain('<c r="B1" s="1"><v>12.5</v></c>')
    expect(s).not.toContain('r="C1"')
    expect(s).toContain('<c r="D1" s="1"><v>3</v></c>')
    expect(s).toContain('<col min="1" max="1" width="30" customWidth="1"/>')
  })

  it('un número no finito se escribe vacío, y el nombre de hoja se recorta a 31 sin caracteres prohibidos', () => {
    const p = partes(xlsxBytes([{ name: 'Una hoja con un nombre muy largo: [x]/y?', rows: [[NaN, Infinity]] }]))
    expect(p['xl/worksheets/sheet1.xml']).not.toContain('<v>')
    const nombre = /<sheet name="([^"]*)"/.exec(p['xl/workbook.xml'])![1]
    expect(nombre.length).toBeLessThanOrEqual(31)
    expect(nombre).not.toMatch(/[[\]:*?/\\]/)
  })
})
