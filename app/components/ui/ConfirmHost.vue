<script setup lang="ts">
/** The small window that asks before doing something (see `useConfirm`). */
const { pending, answer } = useConfirm()

const confirmButton = ref<HTMLButtonElement>()
let returnFocus: HTMLElement | null = null

// The focus goes to the button that goes ahead, and back where it was on closing.
watch(pending, async (now, before) => {
  if (now && !before) {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    confirmButton.value?.focus()
  }
  else if (!now && before) {
    returnFocus?.focus()
    returnFocus = null
  }
})
</script>

<template>
  <div v-if="pending" class="backdrop" @click="answer(false)" />
  <Transition name="drop">
    <div
      v-if="pending"
      class="confirm"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      :aria-describedby="pending.text ? 'confirm-text' : undefined"
      @keydown.esc="answer(false)"
    >
      <p id="confirm-title" class="confirm-title">{{ pending.title }}</p>
      <p v-if="pending.text" id="confirm-text" class="confirm-text">{{ pending.text }}</p>
      <div class="confirm-buttons">
        <button type="button" class="btn btn-ghost" @click="answer(false)">Cancelar</button>
        <button
          ref="confirmButton"
          type="button"
          class="btn"
          :class="pending.danger ? 'btn-danger-solid' : 'btn-primary'"
          @click="answer(true)"
        >
          {{ pending.action }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.backdrop { position: fixed; inset: 0; z-index: 40; background: rgb(0 0 0 / 0.25); }
.confirm {
  position: fixed;
  z-index: 41;
  top: calc(4rem + env(safe-area-inset-top));
  left: 50%;
  width: min(22rem, calc(100vw - 1.5rem));
  transform: translateX(-50%);
  display: grid;
  gap: 0.6rem;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: var(--surface);
  box-shadow: 0 16px 40px rgb(0 0 0 / 0.22);
}
.confirm-title { font-weight: 800; overflow-wrap: anywhere; }
.confirm-text { color: var(--text-muted); font-size: 0.95rem; }
.confirm-buttons { display: flex; justify-content: flex-end; gap: 0.4rem; }
.confirm-buttons .btn { border-radius: 10px; }
.drop-enter-active,
.drop-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.drop-enter-from,
.drop-leave-to { opacity: 0; transform: translateX(-50%) translateY(-6px); }
</style>
