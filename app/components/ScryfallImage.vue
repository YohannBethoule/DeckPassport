<script setup lang="ts">
const props = defineProps<{
  src?: string
  alt?: string
}>()

const emit = defineEmits<{
  error: []
}>()

const image = useTemplateRef<HTMLImageElement>('image')
const failed = ref(false)

function onError() {
  failed.value = true
  emit('error')
}

watch(() => props.src, () => {
  failed.value = false
})

onMounted(() => {
  if (props.src && image.value?.complete && image.value.naturalWidth === 0) onError()
})

defineExpose({ failed })
</script>

<template>
  <img
    :key="src"
    ref="image"
    :src="src"
    :alt="alt"
    @error="onError"
  >
</template>
