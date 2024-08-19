<template>
  <request-appointment-view/>
</template>

<script>
import RequestAppointmentView from "@/Views/RequestAppointmentView.vue";
export default {
  name: 'App',
  components: {
    RequestAppointmentView
  }
}

</script>


<style>
@import url('https://fonts.googleapis.com/css2?family=Alexandria:wght@100..900&display=swap');

#app {
  font-family: Alexandria, Arial, sans-serif;
  text-align: left;
  color: #2c3e50;
  margin-top: 60px;
  justify-content: center;
  align-items: center;
  display: flex;
}
</style>
