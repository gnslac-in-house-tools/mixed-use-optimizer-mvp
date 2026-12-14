// Con terreno, el detalle residencial en 3D se para en la plataforma de su edificio (como sus masas): cada pieza sube
// a la altura de la plataforma del edificio de su llave.
import { describe, expect, it } from 'vitest'
import { alturaDePieza } from '../views/Residencial3d.tsx'

describe('la altura de las piezas del 3D residencial', () => {
  it('cada pieza toma la de su edificio; gana el id más largo; sin edificio, 0', () => {
    const altura = alturaDePieza([
      { buildingId: 'a', y: 4 },
      { buildingId: 'a-b', y: 9 },
    ])
    expect(altura('a-l0-1')).toBe(4)
    expect(altura('a-b-u2-x')).toBe(9)
    expect(altura('c-l0-0')).toBe(0)
  })
  it('sin terreno todas quedan en 0', () => {
    expect(alturaDePieza([{ buildingId: 'a', y: 0 }])('a-c3')).toBe(0)
  })
})
