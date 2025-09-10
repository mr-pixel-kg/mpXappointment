<template>

    <div class="workersSettingsContainer">
      <CreateWorker @worker-created="handleWorkerCreated"/>
      <ListWorkers ref="listWorkers"/>
  </div>

</template>


<script>

import CreateWorker from "@/components/admin/CreateWorker.vue";
import ListWorkers from "@/components/admin/ListWorkers.vue";

export default {
  name: 'GeneralSettingsView',

  components: {
    CreateWorker,
    ListWorkers
  },
  methods: {
    handleWorkerCreated() {
      this.$refs.listWorkers.refreshWorkers();
    }
  }
}
</script>

<style scoped>


.tabs button {
  padding: 10px 20px;
  cursor: pointer;
  background-color: #dfdfdf;
  border: none;
  outline: none;
  transition: background-color 0.3s ease;
}





.workersSettingsContainer {
  margin-top: 20px;
  gap: 10px;
  width: 100%;
  height: 600px;
  display: flex;
  justify-content: center;
}

@media only screen and (max-width: 880px) {
  .workersSettingsContainer {
    flex-direction: column;
    height: 100%;
  }

}


</style>


