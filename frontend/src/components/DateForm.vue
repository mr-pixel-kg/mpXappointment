<template>
  <div class="date-form">
    <VueDatePicker v-model="date"
                   auto-apply></VueDatePicker>
  </div>

</template>

<script setup>
import { ref } from 'vue';
import VueDatePicker from '@vuepic/vue-datepicker';
import '@vuepic/vue-datepicker/dist/main.css'

const date = ref();
</script>

<style>
.date-form {
  display: grid;
  margin-top: auto;
  margin-right: auto;

}
</style>