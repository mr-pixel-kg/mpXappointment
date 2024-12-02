<template>
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"
        rel="stylesheet"/>
  <div class="settings-page">
    <h1 class="page-title">Settings</h1>
    <form @submit.prevent="saveSettings" class="settings-form">
      <div class="input-group">
        <div class="field">
          <h2>General Settings</h2>

          <div class="form-group">
            <label for="timeSpan">Time Span (minutes)</label>
            <input
                id="timeSpan"
                v-model.number="config.timeSpan"
                type="number"
                min="1"
                step="1"
                placeholder="Enter time span"
                class="input-field"
            />
          </div>

          <div class="form-group">
            <label for="futureMin">Minimum Time before Booking (days)</label>
            <input
                id="futureMin"
                v-model.number="config.futureMin"
                type="number"
                min="0"
                step="1"
                placeholder="Enter minimum time"
                class="input-field"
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
                placeholder="Enter future limit"
                class="input-field"
            />
          </div>



          <div class="form-group">
            <label>Durations (minutes)</label>
            <div class="duration-container">
              <div v-for="(duration, index) in config.durations" :key="index" class="duration-input">
                <input
                    :id="'duration-' + index"
                    v-model="config.durations[index]"
                    type="number"
                    placeholder="Enter duration"
                    class="input-field duration-input-field"
                />
                <button type="button" @click="removeDuration(index)" class="remove-button">Remove</button>
              </div>
              <div class="flex gap-2">
                <button type="button" @click="addDuration" class="add-button">Add Duration</button>
                <button type="button" @click="resetDurations" class="reset-button">Reset All</button>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label>Meeting Types</label>
            <div class="type-container">
              <div v-for="(meeting, index) in config.meetingTypes" :key="index" class="type-input">
                <input
                    :id="'type-' + index"
                    v-model="config.meetingTypes[index].name"
                    type="text"
                    placeholder="Enter Type"
                    class="input-field type-input-field"
                />
                <button type="button" @click="removeType(index)" class="remove-button">Remove</button>
              </div>
              <div class="flex gap-2">
                <button type="button" @click="addType" class="add-button">Add Type</button>
                <button type="button" @click="resetTypes" class="reset-button">Reset All</button>
              </div>
            </div>
          </div>
        </div>





        <div class="field">
          <h2>Schedule Configuration</h2>
          <div v-for="day in ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']"
               :key="day"
               class="mb-6">
            <h3 class="day-title">
              <label>
                <input
                    type="checkbox"
                    :checked="!config.workday[day].disabled"
                @change="toggleClosed(day)"
                />
                {{ day }}
              </label>
            </h3>

            <div class="form-group">
              <div class="form-group-row">
                <input
                    :id="day + '-start'"
                    v-model="config.workday[day].startTime"
                    type="time"
                    placeholder="Start time"
                    class="input-field"
                    :disabled="config.workday[day].disabled"
                />
                <span class="text-gray-500">to</span>
                <input
                    :id="day + '-end'"
                    v-model="config.workday[day].endTime"
                    type="time"
                    placeholder="End time"
                    class="input-field"
                    :disabled="config.workday[day].disabled"
                />
                <span class="material-symbols-outlined cafe-icon">work</span>
              </div>
            </div>

            <div class="form-group">
              <div class="form-group-row">
                <input
                    :id="'lunch-' + day + '-start'"
                    v-model="config.lunchBreak[day].startTime"
                    type="time"
                    placeholder="Start time"
                    class="input-field"
                    :disabled="config.lunchBreak[day].disabled"
                />
                <span class="text-gray-500">to</span>
                <input
                    :id="'lunch-' + day + '-end'"
                    v-model="config.lunchBreak[day].endTime"
                    type="time"
                    placeholder="End time"
                    class="input-field"
                    :disabled="config.lunchBreak[day].disabled"
                />
                <span class="material-symbols-outlined cafe-icon">local_cafe</span>
              </div>
            </div>
          </div>


        </div>
      </div>

      <button type="submit" class="save-btn" :disabled="loadingSave">
        <span v-if="loadingSave" class="button-content">
          Saving...
          <div class="spinner-button"></div>
        </span>
        <span v-else>Save Changes</span>
      </button>
    </form>

    <PushMessages ref="notificationStack" />
  </div>
</template>

<script>
import configService from '@/services/configService';
import PushMessages from "@/components/PushMessages.vue";

export default {
  components: { PushMessages },
  data() {
    return {
      config: {
        timeSpan: null,
        workday: {
          Monday: { startTime: "08:00", endTime: "17:00", disabled: false },
          Tuesday: { startTime: "08:00", endTime: "17:00", disabled: false },
          Wednesday: { startTime: "08:00", endTime: "17:00", disabled: false },
          Thursday: { startTime: "08:00", endTime: "17:00", disabled: false },
          Friday: { startTime: "08:00", endTime: "15:00", disabled: false },
          Saturday: { startTime: "closed", endTime: "closed", disabled: true },
          Sunday: { startTime: "closed", endTime: "closed", disabled: true },
        },
        lunchBreak: {
          Monday: { startTime: "12:00", endTime: "13:00", disabled: false },
          Tuesday: { startTime: "12:00", endTime: "13:00", disabled: false },
          Wednesday: { startTime: "12:00", endTime: "13:00", disabled: false },
          Thursday: { startTime: "12:00", endTime: "13:00", disabled: false },
          Friday: { startTime: "12:00", endTime: "13:00", disabled: false },
          Saturday: { startTime: "closed", endTime: "closed", disabled: true },
          Sunday: { startTime: "closed", endTime: "closed", disabled: true },
        },
        weekendDisable: false,
        futureLimit: null,
        futureMin: null,
        meetingTypes: [],
        durations: []
      },
      loadingSave: false,
    };
  },
  methods: {
    toggleClosed(day) {
      if (this.config.workday[day].disabled === true) {
        this.config.workday[day].disabled = false;
        this.config.lunchBreak[day].disabled = false;

      } else {
        this.config.workday[day].disabled = true;
        this.config.lunchBreak[day].disabled = true;

      }
    },
    async fetchSettings() {
      try {
        this.config = await configService.getConfigs();
      } catch (error) {
        console.error('Failed to fetch settings:', error);
        this.showNotification('Failed to load settings', 'error');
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
        this.showNotification('Settings saved successfully', 'success');
      } catch (error) {
        console.error('Failed to save settings:', error);
        this.showNotification('Failed to save settings', 'error');
      } finally {
        this.loadingSave = false;
      }
    },
    addDuration() {
      this.config.durations.push('');
    },
    removeDuration(index) {
      this.config.durations.splice(index, 1);
    },
    resetDurations() {
      this.config.durations = [];
    },
    addType() {
      this.config.meetingTypes.push({name: ''});
    },
    removeType(index) {
      this.config.meetingTypes.splice(index, 1);
    },
    resetTypes() {
      this.config.meetingTypes = [];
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
.settings-page {
  padding: 20px;
  max-width: 800px;
  margin: auto;
}
.duration-input{
  display: flex;
  flex-direction: row;
  margin-bottom: 10px;
}

.type-input{
  display: flex;
  flex-direction: row;
  margin-bottom: 10px;
}
.page-title {
  text-align: center;
  margin-bottom: 30px;
}
.settings-form {
  background: #f9f9f9;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}
.day-title{
  margin-bottom: 10px !important;
  margin-top: 10px !important;
}
.input-group {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}
.field {
  flex: 1;
}
h2 {
  margin-bottom: 15px;
  font-size: 1.5em;
}
.form-group {
  margin-bottom: 10px;
}
.form-group-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}
.input-field {
  width: 100%;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 5px;
  box-sizing: border-box;
  transition: border-color 0.3s;
}
.input-field:focus {
  border-color: #007bff;
  outline: none;
}
button {
  padding: 10px 15px;
  color: #fff;
  background-color: #007bff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s;
}
button:hover {
  background-color: #0056b3;
}
.remove-button {
  padding: 5px 10px;
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
  background-color: #dc3545;
  border: none;
  color: white;
  cursor: pointer;
}
.remove-button:hover {
  background-color: #c82333;
}
.add-button, .reset-button {
  margin-top: 10px;
  padding: 5px 10px;
  border: none;
  border-radius: 5px;
  color: white;
}
.duration-input-field{
  border-bottom-right-radius: 0;
  border-top-right-radius: 0;
}
.type-input-field{
  border-bottom-right-radius: 0;
  border-top-right-radius: 0;
}
.add-button {
  background-color: #28a745;
}
.add-button:hover {
  background-color: #218838;
}
.reset-button {
  background-color: #ffc107;
  margin-left: 10px;
}
.reset-button:hover {
  background-color: #e0a800;
}
.save-btn {
  width: 100%;
  padding: 12px;
  color: #fff;
  background-color: #007bff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s;
}
.save-btn:disabled {
  background-color: #cccccc;
}
.spinner-button {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 3px solid rgba(255, 255, 255, 0.7);
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>