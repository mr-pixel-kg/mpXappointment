<template>
  <div class="workersSettingsContainer">
    <createWorker/>
    <ListWorkers/>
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

<style>

.workersSettingsContainer{
  gap: 10px;
  width: 100%;
  display: flex;
  flex-direction: row;
  justify-content: center;

}
</style>


