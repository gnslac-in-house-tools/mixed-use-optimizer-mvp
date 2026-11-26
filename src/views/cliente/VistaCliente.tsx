// mixed-use-mvp: la Vista cliente (Ver › Vista cliente, o el botón de la barra superior): una vista de solo lectura, a
// pantalla completa, para presentarle al cliente las opciones de diseño con su calificación total y sus 5 palancas, las
// cifras clave, la mezcla con el precio por tipología y una miniatura del edificio. Lee `cifrasDelProyecto` (lo mismo
// que el Excel de cifras); no cambia nada del proyecto. Escape o «Salir de la vista cliente» la cierran.
import { useEffect, useMemo, useRef } from 'react'
import type { Project } from '../../model/schema.ts'
import { cifrasDelProyecto, type Cifras } from '../../modules/residential/engine/cifras.ts'
import { massingDe } from '../../modules/residential/engine/derivar.ts'
import { PALANCA_ES } from '../../modules/residential/engine/calificacion/reglas.ts'
import { useApp } from '../../state/store.ts'
import { axoSvg } from './axo.ts'
import { closeVistaCliente, useVistaCliente } from './clienteView.ts'

const MX = 'es-MX'
const n0 = (v: number) => Math.round(v).toLocaleString(MX)
const millones = (v: number) => `$${(v / 1e6).toLocaleString(MX, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M`
const pesos = (v: number | null) => (v === null ? '—' : `$${n0(v)}`)
const precio = (v: number | null) => (v === null ? '—' : v >= 1e6 ? millones(v) : pesos(v))
const signo = (v: number) => (v > 0 ? `+${v.toLocaleString(MX, { maximumFractionDigits: 1 })}` : v < 0 ? `−${Math.abs(v).toLocaleString(MX, { maximumFractionDigits: 1 })}` : '0')

const VERDE = 'var(--status-within)'
const ROJO = 'var(--status-over)'
const tono = (r: number | null) => (r == null ? 'var(--ink-tertiary)' : r > 0 ? VERDE : r < 0 ? ROJO : 'var(--ink-secondary)')
const suave = (r: number | null) => (r == null || r === 0 ? 'var(--fill)' : `color-mix(in srgb, ${r > 0 ? VERDE : ROJO} 14%, transparent)`)
const estado = (r: number | null) => (r == null ? 'sin datos' : r > 0 ? 'compensa' : r < 0 ? 'penaliza' : 'neutral')

/** La miniatura de la opción: sus masas en axonometría, del color de su programa. */
function miniatura(p: Project, optionId: string): string {
  const o = p.options.find((x) => x.id === optionId)
  if (!o) return ''
  const color = new Map(p.programs.map((g) => [g.id, g.color]))
  const prog = new Map(p.masses.map((m) => [m.id, m.programId]))
  const ms = Object.values(massingDe(p, optionId).masses).filter((m) => !m.context && o.buildingIds.includes(m.buildingId))
  return axoSvg(ms.map((m) => ({ polygon: m.polygon, span: m.span, color: color.get(prog.get(m.id) ?? '') ?? '#c7c7cc' })))
}

function Cifra({ k, v, grande = false }: { k: string; v: string; grande?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-control bg-panel-sunken px-3 py-2">
      <dt className="truncate text-caption text-ink-secondary">{k}</dt>
      <dd className={`tabular-nums text-ink ${grande ? 'text-headline font-semibold' : 'text-body font-semibold'}`}>{v}</dd>
    </div>
  )
}

function Tarjeta({ c, project, i, total }: { c: Cifras; project: Project; i: number; total: number }) {
  const svg = useMemo(() => miniatura(project, c.optionId), [project, c.optionId])
  const puntaje = c.calificacion.puntaje
  const solo = total === 1
  return (
    <article
      aria-label={`Opción ${c.optionName}`}
      className={`flex min-w-0 flex-col gap-4 rounded-panel bg-panel p-4 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_24px_rgba(0,0,0,0.06)] sm:p-5 ${solo ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6' : ''}`}
    >
      <div className="flex min-w-0 flex-col gap-4">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-caption uppercase tracking-wide text-ink-tertiary">
              Opción {i + 1} de {total}
            </p>
            <h2 className="truncate text-title font-semibold text-ink">{c.optionName}</h2>
          </div>
          <div
            role="img"
            aria-label={`Calificación total ${puntaje === null ? 'sin datos' : signo(puntaje)}, ${estado(puntaje)}`}
            className="flex shrink-0 flex-col items-center rounded-panel px-3 py-1.5"
            style={{ background: suave(puntaje) }}
          >
            <span className="text-[2rem] font-semibold leading-none tabular-nums" style={{ color: tono(puntaje) }}>
              {puntaje === null ? '—' : signo(puntaje)}
            </span>
            <span className="mt-0.5 text-caption text-ink-secondary">Calificación</span>
          </div>
        </header>

        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-panel bg-panel-sunken">
          {svg ? (
            <div aria-label={`Miniatura del edificio de ${c.optionName}`} role="img" className="absolute inset-3 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <p className="grid h-full place-items-center text-caption text-ink-tertiary">Sin masas que dibujar</p>
          )}
        </div>

        <ul aria-label="Palancas" className="grid grid-cols-5 gap-1.5">
          {c.calificacion.palancas.map((l) => (
            <li
              key={l.palanca}
              aria-label={`${PALANCA_ES[l.palanca]}: ${l.rating == null ? 'sin datos' : signo(l.rating)}`}
              className="flex min-w-0 flex-col items-center justify-between gap-1 rounded-control px-1 py-2 text-center"
              style={{ background: suave(l.rating) }}
            >
              <span className="text-[0.6875rem] leading-tight text-ink-secondary">{PALANCA_ES[l.palanca]}</span>
              <span className="text-headline font-semibold tabular-nums" style={{ color: tono(l.rating) }}>
                {l.rating == null ? '—' : signo(l.rating)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <dl aria-label="Cifras clave" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Cifra k="Departamentos" v={n0(c.deptos)} grande />
          <Cifra k="m² vendibles" v={`${n0(c.vendible)} m²`} grande />
          <Cifra k="Margen" v={c.margen === null ? '—' : `${(c.margen * 100).toFixed(1)} %`} grande />
          <Cifra k="Precio prom. por depto." v={precio(c.precioUnidad)} />
          <Cifra k="Precio prom. por m²" v={pesos(c.precioM2)} />
          <Cifra k="Ingreso" v={millones(c.ingreso)} />
        </dl>

        <section aria-label="Mezcla por tipología" className="flex flex-col gap-2">
          <h3 className="text-label text-ink-secondary">Mezcla por tipología</h3>
          <div className="flex h-3 w-full overflow-hidden rounded-pill bg-fill" aria-hidden>
            {c.tipos.map((t) => (
              <span key={t.id} style={{ width: `${t.mezcla * 100}%`, background: t.color }} />
            ))}
          </div>
          <table className="w-full text-body tabular-nums">
            <thead>
              <tr className="text-caption text-ink-tertiary">
                <th className="py-1 text-left font-normal">Tipología</th>
                <th className="py-1 text-right font-normal">Deptos.</th>
                <th className="py-1 text-right font-normal">Mezcla</th>
                <th className="py-1 text-right font-normal">Precio prom.</th>
              </tr>
            </thead>
            <tbody>
              {c.tipos.filter((t) => t.count > 0).map((t) => (
                <tr key={t.id} className="border-t border-separator">
                  <td className="py-1.5">
                    <span className="flex items-center gap-2">
                      <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-pill" style={{ background: t.color }} />
                      {t.name}
                    </span>
                  </td>
                  <td className="py-1.5 text-right">{t.count}</td>
                  <td className="py-1.5 text-right">{Math.round(t.mezcla * 100)} %</td>
                  <td className="py-1.5 text-right">{precio(t.precioUnidad)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </article>
  )
}

export function VistaCliente() {
  const open = useVistaCliente((s) => s.open)
  const project = useApp((s) => s.project)
  const cifras = useMemo(() => (open ? cifrasDelProyecto(project) : []), [open, project])
  const salir = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    salir.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeVistaCliente()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open])

  if (!open) return null
  const mejor = cifras.length > 1 ? cifras.reduce((a, b) => ((b.calificacion.puntaje ?? -Infinity) > (a.calificacion.puntaje ?? -Infinity) ? b : a)) : null
  return (
    <div role="dialog" aria-modal="true" aria-label="Vista cliente" className="fixed inset-0 z-[70] overflow-y-auto bg-canvas font-sans text-ink">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-separator bg-canvas px-4 py-3 backdrop-blur sm:px-8">
        <div className="min-w-0">
          <p className="text-caption uppercase tracking-wide text-ink-tertiary">Vista cliente · solo lectura</p>
          <h1 className="truncate text-title font-semibold">{project.name}</h1>
        </div>
        <button
          ref={salir}
          type="button"
          aria-label="Salir de la vista cliente"
          onClick={closeVistaCliente}
          className="pressable flex shrink-0 items-center gap-1.5 rounded-pill bg-ink px-4 py-2 text-label text-on-ink hover:opacity-90"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
          <span>Salir</span>
        </button>
      </header>
      <main className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 sm:gap-6 sm:px-8 sm:py-6">
        {cifras.length === 0 ? (
          <p className="rounded-panel bg-panel p-6 text-body text-ink-secondary">Este proyecto aún no tiene departamentos que presentar: dibuja masas de vivienda en una opción de uso mixto.</p>
        ) : (
          <>
            <p className="text-body text-ink-secondary">
              {cifras.length === 1 ? '1 opción de diseño' : `${cifras.length} opciones de diseño`} · {n0(cifras.reduce((a, c) => a + c.deptos, 0))} departamentos en total
              {mejor && mejor.calificacion.puntaje !== null && (
                <>
                  {' · '}la mejor calificada: <strong className="font-semibold text-ink">{mejor.optionName}</strong>
                </>
              )}
            </p>
            <div className={`grid grid-cols-1 gap-4 sm:gap-6 ${cifras.length === 2 ? 'lg:grid-cols-2' : cifras.length > 2 ? 'lg:grid-cols-2 2xl:grid-cols-3' : ''}`}>
              {cifras.map((c, i) => (
                <Tarjeta key={c.optionId} c={c} project={project} i={i} total={cifras.length} />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
