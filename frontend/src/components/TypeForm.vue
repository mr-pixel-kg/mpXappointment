<template>
  <div class="type-form-container">
    <p>Wählen Sie bitte eine Art, wie Sie mit mir sprechen möchten:</p>
    <div v-if="loading" class="loading">Laden...</div>
    <div v-else-if="error" class="error">
      {{ error }}
    </div>
    <div v-else class="options">
      <label v-for="option in meetingTypes" :key="option.name">
        <input
            type="radio"
            v-model="selectedType"
            :value="option.name"
        />
        {{ option.name }}
      </label>
    </div>
  </div>
</template>

<script>
import configService from "@/services/configService";

export default {
  data() {
    return {
      selectedType: null,
      meetingTypes: [],
      loading: true,
      error: null
    };
  },
  async created() {
    try {
      const configs = await configService.getConfigs();

      if (Array.isArray(configs.meetingTypes) && configs.meetingTypes.length) {
        this.meetingTypes = configs.meetingTypes;
        this.selectedType = this.meetingTypes[0]?.name;
      } else {
        this.error = "Keine verfügbaren Meeting-Typen gefunden.";
      }
    } catch (err) {
      this.error = "Fehler beim Laden der Meeting-Typen.";
    } finally {
      this.loading = false;
    }
  },
  methods: {
    updateSelectedType() {
      this.$emit("updateType", this.selectedType);
    }
  },
  watch: {
    selectedType() {
      this.updateSelectedType();
    }
  }
};
</script>

<style scoped>
.type-form-container {
  margin: 10px 0;
}
.options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.loading, .error {
  color: #666;
  text-align: center;
  margin: 10px 0;
}
.error {
  color: red;
}
</style>