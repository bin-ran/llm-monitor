<template>
  <div class="h-screen bg-bg" />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

onMounted(() => {
  const provider = typeof route.query.provider === 'string' ? route.query.provider : undefined
  void router.replace({
    path: '/',
    query: provider ? { provider, edit: '1' } : {},
  })
})
</script>
