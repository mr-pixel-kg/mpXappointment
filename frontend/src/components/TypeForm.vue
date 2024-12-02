<template>
  <div class="type-form-container">
    <p>Wählen Sie bitte eine Art, wie Sie mit mir sprechen möchten:</p>
    <div class="options">
      <label v-for="option in options" :key="option.id">
        <input
            type="radio"
            v-model="selectedType"
            :value="option.id"
        />
        {{ option.label }}
      </label>
    </div>
  </div>
</template>

<script>
export default {
  props: {
  },
  data() {
    return {
      selectedType: null,
      options: [
        { id: 'teams', label: 'Microsoft Teams' },
        { id: 'zoom', label: 'Zoom' },
        { id: 'telefon', label: 'Telefon' },
      ],
    };
  },
  methods: {
    updateSelectedType() {
      this.$emit('updateType', this.selectedType);
    }
  },
  watch: {
    selectedType() {
      this.updateSelectedType();
    },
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
</style>
