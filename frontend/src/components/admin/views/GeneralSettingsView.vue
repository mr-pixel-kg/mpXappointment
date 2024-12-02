<template>

      <div class="TimeSettingsContainer">
        <TimeSettings />
      </div>

</template>


<script>

import TimeSettings from "@/components/admin/GeneralSettings.vue";

export default {
  name: 'GeneralSettingsView',

  components: {

    TimeSettings
  },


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

.tabs button.active-tab {
  background-color: #007bff;
  color: white;
}


.TimeSettingsContainer {
  width: 60%;
  justify-content: center;
  margin: auto;
}




@media only screen and (max-width: 630px) {
  .TimeSettingsContainer {
    width: 100%;
  }

}
</style>


