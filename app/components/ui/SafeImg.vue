<script setup lang="ts">
/**
 * An <img> that turns into the placeholder when it has no src or fails to load. A server-rendered
 * image can fail before the page is hydrated, when `@error` is not listening yet, so it is also
 * checked once mounted.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ src?: string | null, alt?: string, size?: 'sm' | 'md' | 'lg', label?: string, placeholder?: boolean }>(), { alt: '', size: 'md', placeholder: true })
const { usable, markBroken } = useBrokenImages()
const img = useTemplateRef<HTMLImageElement>('img')

onMounted(() => {
  const el = img.value
  if (el && el.complete && el.naturalWidth === 0) markBroken(props.src)
})
</script>

<template>
  <img v-if="usable(src)" ref="img" :src="src!" :alt="alt" v-bind="$attrs" @error="markBroken(src)">
  <CoverPlaceholder v-else-if="placeholder" :size="size" :label="label" v-bind="$attrs" />
</template>
