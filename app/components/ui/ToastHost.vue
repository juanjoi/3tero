<script setup lang="ts">
const { toasts, remove } = useToast()

async function run(id: number, action: ToastAction) {
  remove(id)
  action.onClick?.()
  if (action.to) await navigateTo(action.to)
}
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <div v-for="t in toasts" :key="t.id" class="toast" :class="t.color">
      <span class="text">
        <span class="title">{{ t.title }}</span>
        <span v-if="t.description" class="desc">{{ t.description }}</span>
      </span>
      <button
        v-for="a in t.actions ?? []"
        :key="a.label"
        type="button"
        class="btn btn-ghost action"
        @click="run(t.id, a)"
      >
        {{ a.label }}
      </button>
      <button type="button" class="btn btn-ghost btn-icon" aria-label="Cerrar aviso" @click="remove(t.id)">
        <Icon name="x" :size="18" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  inset: auto 0 max(1rem, env(safe-area-inset-bottom)) 0;
  z-index: 50;
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  padding: 0 0.5rem;
  pointer-events: none;
}
.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  max-width: 32rem;
  padding: 0.25rem 0.25rem 0.25rem 1rem;
  border-radius: 999px;
  background: #1c2333;
  color: #f8fafc;
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.3);
  animation: pop-in 0.18s ease-out;
}
.toast.error { background: #9a3412; }
.toast.warning { background: #854d0e; }
.text { display: grid; padding: 0.35rem 0; }
.title { font-weight: 700; }
.desc { font-size: 0.85rem; opacity: 0.85; }
.toast .btn { min-height: 40px; color: #f8fafc; }
.toast .btn:hover { background: rgb(255 255 255 / 0.1); }
.action { font-weight: 800; color: #93c5fd !important; }
</style>
