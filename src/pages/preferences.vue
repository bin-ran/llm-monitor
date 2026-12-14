<template>
  <div class="h-screen bg-bg" />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

onMounted(() => {
  void router.replace({
    path: '/',
    query: { drawer: 'preferences' },
  })
})
</script>
