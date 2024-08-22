<template>
  <div class="container">
    <div class="workersSettingsContainer">
      <createWorker/>
      <ListWorkers/>
    </div>
  </div>


</template>

<script>
import CreateWorker from "@/components/admin/CreateWorker.vue";
import ListWorkers from "@/components/admin/ListWorkers.vue"

export default {
  name: 'AdminView',

  components: {
    CreateWorker,
    ListWorkers,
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
  height: 480px;

}

.container{
  width: 60%;
}
</style>


