<template>
  <div class="container">
    <div class="workersSettingsContainer">
      <CreateWorker/>
      <ListWorkers/>
    </div>
    <TimeSettings/>
  </div>


</template>

<script>
import CreateWorker from "@/components/admin/CreateWorker.vue";
import ListWorkers from "@/components/admin/ListWorkers.vue"
import TimeSettings from "@/components/admin/TimeSettings.vue"

export default {
  name: 'AdminView',

  components: {
    CreateWorker,
    ListWorkers,
    TimeSettings
  },


}
</script>

<style scoped>

.workersSettingsContainer{
  margin-top: 20px;
  gap: 10px;
  width: 100%;
  display: flex;
  flex-direction: row;
  justify-content: center;
  height: 600px;

}

.container{
  min-width: min-content;
  width: 60%;
}
</style>


