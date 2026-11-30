// mixed-use-mvp: la miniatura del edificio en la Vista cliente: cada masa como un prisma en axonometría isométrica, en
// SVG (sin three): las caras que miran al observador, de lejos a cerca y de abajo arriba. Puro.
import type { Point } from '../../model/schema.ts'

export interface Prisma {
  polygon: Point[]
  /** m: dónde empieza y acaba la masa */
  span: [number, number]
  color: string
}

const C = Math.cos(Math.PI / 6)
const S = Math.sin(Math.PI / 6)
/** El punto (x, y, z) en la pantalla: x a la derecha y abajo, y a la izquierda y abajo, z arriba. */
const proy = (x: number, y: number, z: number): [number, number] => [(x - y) * C, (x + y) * S - z]

const area2 = (p: Point[]) => p.reduce((a, v, i) => a + v.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * v.y, 0)

/** El SVG de los prismas, ajustado a su caja; vacío si no hay ninguno. */
export function axoSvg(prismas: Prisma[], pad = 6): string {
  const ps = prismas.filter((p) => p.polygon.length >= 3 && p.span[1] > p.span[0])
  if (!ps.length) return ''
  // la planta con y hacia arriba: se voltea para que el norte quede al fondo
  const flip = ps.map((p) => ({ ...p, polygon: p.polygon.map((v) => ({ x: v.x, y: -v.y })) }))
  const cen = (p: Point[]) => p.reduce((a, v) => a + v.x + v.y, 0) / p.length
  flip.sort((a, b) => a.span[0] - b.span[0] || cen(a.polygon) - cen(b.polygon))
  const caras: { d: string; fill: string; sombra: number }[] = []
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  const pt = (x: number, y: number, z: number) => {
    const [u, v] = proy(x, y, z)
    x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v)
    return `${u.toFixed(2)} ${v.toFixed(2)}`
  }
  for (const p of flip) {
    const poly = area2(p.polygon) < 0 ? [...p.polygon].reverse() : p.polygon // antihorario
    const [z0, z1] = p.span
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]
      // la normal hacia afuera de una arista antihoraria es (dy, −dx); se ve si apunta hacia el observador (x + y)
      const nx = b.y - a.y, ny = -(b.x - a.x)
      if (nx + ny <= 0) return
      caras.push({ d: `M${pt(a.x, a.y, z0)}L${pt(b.x, b.y, z0)}L${pt(b.x, b.y, z1)}L${pt(a.x, a.y, z1)}Z`, fill: p.color, sombra: nx > ny ? 0.3 : 0.15 })
    })
    caras.push({ d: `M${poly.map((v) => pt(v.x, v.y, z1)).join('L')}Z`, fill: p.color, sombra: 0 })
  }
  const w = x1 - x0 + pad * 2
  const h = y1 - y0 + pad * 2
  const paths = caras
    .map((c) => `<path d="${c.d}" fill="${c.fill}" stroke="rgba(0,0,0,0.35)" stroke-width="0.25" stroke-linejoin="round"/>` + (c.sombra ? `<path d="${c.d}" fill="#000" fill-opacity="${c.sombra}"/>` : ''))
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(x0 - pad).toFixed(1)} ${(y0 - pad).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet">${paths}</svg>`
}
