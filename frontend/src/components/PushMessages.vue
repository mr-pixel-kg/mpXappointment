<template>
  <transition name="fade">
    <div v-if="notification" class="notification" :class="notification.type">
      {{ notification.message }}
    </div>
  </transition>
</template>

<script>
export default {
  name: 'PushMessages',
  props: {
    notification: {
      type: Object,
      default: null
    }
  }
}
</script>

<style scoped>
.notification {
  position: fixed;
  top: 20px;
  right: 20px;
  padding: 10px 20px;
  border-radius: 5px;
  color: #fff;
  z-index: 1000;
}

.notification.success {
  background-color: #28a745;
}

.notification.error {
  background-color: #dc3545;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.5s;
}

.fade-enter, .fade-leave-to {
  opacity: 0;
}
</style>
