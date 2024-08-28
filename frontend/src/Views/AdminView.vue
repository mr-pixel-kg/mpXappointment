<template>
  <div class="container">
    <div class="tabs">
      <button :class="{'active-tab': activeTab === 'WorkerSettings'}" @click="activeTab = 'WorkerSettings'">Workers</button>
      <button :class="{'active-tab': activeTab === 'TimeSettings'}" @click="activeTab = 'TimeSettings'">Time Settings</button>
    </div>

    <div class="tab-content">
      <div class="workersSettingsContainer" v-if="activeTab === 'WorkerSettings'">
        <CreateWorker/>
        <ListWorkers/>
      </div>
      <div class="TimeSettingsContainer" v-if="activeTab === 'TimeSettings'">
        <TimeSettings />
      </div>
    </div>
  </div>
</template>


<script>
import CreateWorker from "@/components/admin/CreateWorker.vue";
import ListWorkers from "@/components/admin/ListWorkers.vue";
import TimeSettings from "@/components/admin/TimeSettings.vue";

export default {
  name: 'AdminView',

  components: {
    CreateWorker,
    ListWorkers,
    TimeSettings
  },

  data() {
    return {
      activeTab: 'TimeSettings'
    };
  }
}
</script>

<style scoped>
.container {
  min-width: min-content;
  width: 100%;
}



.tabs {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
  gap: 20px;
}

.tabs button {
  padding: 10px 20px;
  cursor: pointer;
  background-color: #dfdfdf;
  border: none;
  outline: none;
  transition: background-color 0.3s ease;
}

.tabs button.active-tab {
  background-color: #007bff;
  color: white;
}

.tab-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  justify-content: center;
}

.TimeSettingsContainer {
  width: 70%;
  justify-content: center;
  margin: auto;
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

@media only screen and (max-width: 630px) {
  .TimeSettingsContainer {
    width: 100%;
  }

}
</style>


