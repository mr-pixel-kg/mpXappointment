<template>
  <div class="push-messages">
    <transition-group name="fade" tag="div">

      <div
          v-for="(notification, index) in notificationStack"
          :key="index"
          class="notification"
          :class="notification.type"
      >
        {{ notification.message }}
      </div>
    </transition-group>
  </div>

</template>
<script>
export default {
  data() {
    return {
      notificationStack: [],
    };
  },
  methods: {
    pushNotification(message, type = 'success') {
      const notification = { message, type };
      this.notificationStack.push(notification);

      setTimeout(() => {
        this.removeNotification(notification);
      }, 3000);
    },
    removeNotification(notification) {
      const index = this.notificationStack.indexOf(notification);
      if (index > -1) {
        this.notificationStack.splice(index, 1);
      }
    },
  },
};
</script>
<style scoped>
.notification {
  position: relative;
  padding: 10px 20px;
  border-radius: 5px;
  color: #fff;
  z-index: 1000;
  margin-top: 10px;
  opacity: 1;
}

.push-messages{
  position: fixed;
  right: 20px;
  top: 20px;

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
