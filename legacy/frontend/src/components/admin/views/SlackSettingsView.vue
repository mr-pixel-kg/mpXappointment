<template>

  <div class="SlackSettingsContainer">
    <SlackUsersList />
  </div>

</template>


<script>

import SlackUsersList from "@/components/admin/SlackUsersList.vue";

export default {
  name: 'GeneralSettingsView',

  components: {
    SlackUsersList,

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


.SlackSettingsContainer {
  max-width: 1200px;
  justify-content: center;
  margin: auto;
}




@media only screen and (max-width: 630px) {
  .SlackSettingsContainer {
    width: 100%;
  }

}
</style>


