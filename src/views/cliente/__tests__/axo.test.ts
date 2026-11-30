import { describe, expect, it } from 'vitest'
import { axoSvg } from '../axo.ts'

const cuadro = (x0: number, y0: number, x1: number, y1: number) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]

describe('axoSvg', () => {
  it('nada sin prismas', () => {
    expect(axoSvg([])).toBe('')
    expect(axoSvg([{ polygon: cuadro(0, 0, 1, 1), span: [3, 3], color: '#fff' }])).toBe('')
  })

  it('una caja: su tapa y las dos caras que se ven, igual en cualquier sentido de la planta', () => {
    const svg = axoSvg([{ polygon: cuadro(0, 0, 10, 20), span: [0, 30], color: '#abc' }])
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.match(/fill="#abc"/g)).toHaveLength(3)
    const alReves = axoSvg([{ polygon: cuadro(0, 0, 10, 20).reverse(), span: [0, 30], color: '#abc' }])
    expect(alReves).toBe(svg)
  })

  it('de abajo arriba: la masa más alta se pinta al final', () => {
    const svg = axoSvg([
      { polygon: cuadro(0, 0, 10, 10), span: [5, 10], color: '#222' },
      { polygon: cuadro(0, 0, 10, 10), span: [0, 5], color: '#111' },
    ])
    expect(svg.indexOf('#111')).toBeLessThan(svg.indexOf('#222'))
  })
})
