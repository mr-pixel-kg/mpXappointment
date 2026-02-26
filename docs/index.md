---
layout: page
search: false
---

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vitepress'

onMounted(() => {
  const router = useRouter()
  const lang = navigator.language?.toLowerCase() ?? ''
  const target = lang.startsWith('de') ? '/de/' : '/en/'
  router.go(target)
})
</script>
