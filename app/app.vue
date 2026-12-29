<template>
  <div class="app">
    <NuxtPwaManifest />
    <header class="top">
      <TopBar />
    </header>
    <main class="main">
      <NuxtPage />
    </main>
    <ToastHost />
    <ConfirmHost />
  </div>
</template>

<style scoped>
.app {
  /* How tall the sticky header is, so rows that stick go under it. */
  --top-height: calc(var(--bar-height) + env(safe-area-inset-top));
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
.top {
  position: sticky;
  top: 0;
  z-index: 20;
  padding-top: env(safe-area-inset-top);
  background: var(--surface);
}
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
}
</style>
