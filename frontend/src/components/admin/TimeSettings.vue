<template>
  <div class="settings-page">
    <h1>Settings</h1>
    <form @submit.prevent="saveSettings">
      <div class="input-group">
        <div class="field">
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
            <label for="futureMin">Minimum Time before booking (days)</label>
            <input
                id="futureMin"
                v-model.number="config.futureMin"
                type="number"
                min="0"
                step="1"
                placeholder="Enter minimum time before booking (days)"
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
        </div>

        <div class="field">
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

          <div class="form-group">
            <label for="durations">Durations</label>
            <div v-for="(duration, index) in config.durations" :key="index" class="duration-input">
              <input
                  :id="'duration-' + index"
                  v-model="config.durations[index]"
                  type="number"
                  placeholder="Enter duration"
              />
              <button type="button" @click="removeDuration(index)">Remove</button>
            </div>
            <button type="button" @click="addDuration">Add Duration</button>
          </div>

        </div>
      </div>

      <button @click="saveSettings" class="save-btn" :disabled="loadingSave">
      <span v-if="loadingSave" class="button-content">
        Saving...
        <div class="spinner-button"></div>
      </span>
        <span v-else>Save</span>
      </button>    </form>
  </div>

  <PushMessages ref="notificationStack" />

</template>

<script>
import configService from '@/services/configService';
import PushMessages from "@/components/PushMessages.vue";

export default {
  components: {PushMessages},
  data() {
    return {
      config: {
        timeSpan: null,
        workday: '',
        weekendDisable: false,
        lunchBreak: '',
        futureLimit: null,
        futureMin: null,
        durations: []
      },
      loadingSave: false,

    };
  },
  methods: {
    async fetchSettings() {
      try {
        const settings = await configService.getConfigs();
        this.config = { ...this.config, ...settings };
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      }
    },

    async saveSettings() {
      this.loadingSave = true;
      try {
        const configs = Object.keys(this.config).map(key => ({
          key,
          value: this.config[key]
        }));
        await configService.saveConfigs(configs);
        this.showNotification('Settings saved', 'success');
        console.log('Settings saved:', this.config);
        this.loadingSave = false;

      } catch (error) {
        console.error('Failed to save settings:', error);
        this.showNotification('Failed to save settings', 'error');

        this.loadingSave = false;
      }
    },

    addDuration() {
      this.config.durations.push('');
    },

    removeDuration(index) {
      this.config.durations.splice(index, 1);
    },
    showNotification(message, type) {
      this.$refs.notificationStack.pushNotification(message, type);
    },
  },
  created() {
    this.fetchSettings();
  }
}
</script>

<style scoped>
.field{
  width: 100%;
}

.input-group{
  display: flex;
  gap: 10px;
}

.form-group {
  width: 100%;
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

button{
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


.save-btn {
  padding: 10px 20px;
  color: #fff;
  background-color: #007bff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.save-btn:hover {
  background-color: #0056b3;
}

.duration-input {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 5px;
}


.spinner-button {
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  margin-left: 10px;
  animation: spin 1s linear infinite;
  box-sizing: border-box;
}

.button-content {
  display: flex;
  align-items: center;
}

</style>
