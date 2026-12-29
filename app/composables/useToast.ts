export type ToastAction = { label: string, onClick?: () => void, to?: string }
export type Toast = {
  id: number
  title: string
  description?: string
  color?: 'error' | 'warning'
  actions?: ToastAction[]
}
export type ToastInput = Omit<Toast, 'id'> & { icon?: string }

const toasts = ref<Toast[]>([])
let next = 1

/** Short notices at the bottom of the screen, optionally with an action such as Deshacer. */
export function useToast() {
  function remove(id: number) {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  function add({ icon: _icon, ...input }: ToastInput) {
    const toast = { id: next++, ...input }
    toasts.value = [...toasts.value.slice(-2), toast]
    setTimeout(() => remove(toast.id), input.actions?.length || input.description ? 6000 : 4000)
  }

  return { toasts: readonly(toasts), add, remove }
}
