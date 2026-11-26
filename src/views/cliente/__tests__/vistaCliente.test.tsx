import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../../App.tsx'
import { proyectoReferencia } from '../../../modules/residential/engine/referencia.ts'
import { cifrasDeOpcion } from '../../../modules/residential/engine/cifras.ts'
import { useApp } from '../../../state/store.ts'
import { runCommand } from '../../commands/index.ts'
import { useVistaCliente } from '../clienteView.ts'

vi.mock('../../scene/Scene.tsx', () => ({ Scene: () => <div data-testid="scene" /> }))

beforeEach(() => {
  useVistaCliente.setState({ open: false })
  useApp.getState().open(proyectoReferencia())
})

const vista = () => screen.queryByRole('dialog', { name: 'Vista cliente' })

describe('Vista cliente', () => {
  it('el botón de la barra la abre: una tarjeta por opción con su calificación, sus 5 palancas, sus cifras y su mezcla', () => {
    render(<App />)
    expect(vista()).toBeNull()
    const boton = screen.getByRole('button', { name: 'Vista cliente' })
    expect(boton).toHaveAttribute('data-tour', 'vista-cliente')
    fireEvent.click(boton)
    const v = vista()!
    const p = useApp.getState().project
    const tarjetas = within(v).getAllByRole('article')
    expect(tarjetas).toHaveLength(p.options.length)
    const t = tarjetas[0]
    expect(within(t).getByRole('img', { name: /^Calificación total/ })).toBeInTheDocument()
    expect(within(within(t).getByRole('list', { name: 'Palancas' })).getAllByRole('listitem')).toHaveLength(5)
    const c = cifrasDeOpcion(p, p.options[0].id)!
    expect(within(t).getByText(c.deptos.toLocaleString('es-MX'))).toBeInTheDocument()
    for (const ty of c.tipos.filter((x) => x.count)) expect(within(t).getAllByText(ty.name).length).toBeGreaterThan(0)
    for (const ty of c.tipos.filter((x) => !x.count)) expect(within(t).queryByText(ty.name)).toBeNull()
    expect(within(t).getByRole('img', { name: /^Miniatura del edificio/ }).innerHTML).toContain('<svg')
  })

  it('Salir y Escape la cierran; Ver › Client view la abre también', () => {
    render(<App />)
    act(() => void runCommand('view.cliente'))
    expect(vista()).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la vista cliente' }))
    expect(vista()).toBeNull()
    act(() => void runCommand('view.cliente'))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(vista()).toBeNull()
  })
})
