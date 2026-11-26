// mixed-use-mvp: si la Vista cliente está abierta. Estado de vista de la sesión: ni en el proyecto ni en el historial.
import { create } from 'zustand'

export const useVistaCliente = create<{ open: boolean }>(() => ({ open: false }))

export const openVistaCliente = (): void => useVistaCliente.setState({ open: true })
export const closeVistaCliente = (): void => useVistaCliente.setState({ open: false })
export const toggleVistaCliente = (): void => useVistaCliente.setState({ open: !useVistaCliente.getState().open })
