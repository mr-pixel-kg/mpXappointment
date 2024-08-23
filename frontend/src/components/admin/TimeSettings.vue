<template>
  <div class="settings-page">
    <h1>Settings</h1>
    <form @submit.prevent="saveSettings">
      <div class="form-group">
        <label for="timeSpan">Time Span (minutes)</label>
        <input
            id="timeSpan"
            v-model.number="config.timeSpan"
            type="number"
            min="1"
            step="1"
            placeholder="Enter time span"
        />
      </div>

      <div class="form-group">
        <label for="workday">Workday Hours</label>
        <input
            id="workday"
            v-model="config.workday"
            type="text"
            placeholder="Enter workday hours (e.g., 8:00-17:30)"
        />
      </div>

      <div class="form-group">
        <label for="weekendDisable">Disable Weekend</label>
        <input
            id="weekendDisable"
            v-model="config.weekendDisable"
            type="checkbox"
        />
      </div>

      <div class="form-group">
        <label for="lunchBreak">Lunch Break Hours</label>
        <input
            id="lunchBreak"
            v-model="config.lunchBreak"
            type="text"
            placeholder="Enter lunch break hours (e.g., 12:00-14:00)"
        />
      </div>

      <div class="form-group">
        <label for="futureLimit">Future Limit (days)</label>
        <input
            id="futureLimit"
            v-model.number="config.futureLimit"
            type="number"
            min="0"
            step="1"
            placeholder="Enter future limit in days"
        />
      </div>

      <button type="submit">Save</button>
    </form>
  </div>
</template>


<script>
import axios from 'axios';

export default {
  data() {
    return {
      config: {
        timeSpan: null,
        workday: '',
        weekendDisable: false,
        lunchBreak: '',
        futureLimit: null,
      }
    }
  },
  methods: {
    async fetchSettings() {
      try {
        const response = await axios.get(`${process.env.VUE_APP_API_URL}/config/list`);
        const settings = response.data;

        settings.forEach(({ key, value }) => {
          if (key in this.config) {
            this.config[key] = value;
          }
        });
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      }
    },

    async saveSettings() {
      try {
        const configs = Object.keys(this.config).map(key => ({
          key,
          value: this.config[key]
        }));

        await axios.post(`${process.env.VUE_APP_API_URL}/config/edit`, { configs });
        console.log('Settings saved:', this.config);
      } catch (error) {
        console.error('Failed to save settings:', error);
      }
    }
  },
  created() {
    this.fetchSettings();
  }
}
</script>

<style scoped>
.form-group {
  margin-bottom: 15px;
}

label {
  display: block;
  margin-bottom: 5px;
}

input[type="text"],
input[type="number"] {
  width: 100%;
  padding: 8px;
  box-sizing: border-box;
}

button {
  padding: 10px 20px;
  color: #fff;
  background-color: #007bff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

button:hover {
  background-color: #0056b3;
}
</style>
