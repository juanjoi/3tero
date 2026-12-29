export type ConfirmRequest = {
  title: string
  text?: string
  /** Text of the button that goes ahead, such as Borrar. */
  action: string
  /** Red button, for what cannot be undone. */
  danger?: boolean
}

type Pending = ConfirmRequest & { resolve: (ok: boolean) => void }

const pending = shallowRef<Pending | null>(null)

/**
 * Asks before doing something, in the app's own small window instead of the
 * browser's: resolves to true if the action is confirmed. A new question
 * cancels the one still open.
 */
export function useConfirm() {
  function ask(request: ConfirmRequest): Promise<boolean> {
    pending.value?.resolve(false)
    return new Promise((resolve) => {
      pending.value = { ...request, resolve }
    })
  }

  function answer(ok: boolean) {
    const current = pending.value
    pending.value = null
    current?.resolve(ok)
  }

  return { pending: readonly(pending), ask, answer }
}
