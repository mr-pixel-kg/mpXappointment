<template>
  <div class="date-time-picker-container">
  <div class="date-picker-container">
    <DatePicker
        v-model="selectedDate"
        :inline="true"
        :disabled-dates="disableSpecificDates"
        :format="dateFormat"
        class="full-width-height"
        :enable-time-picker="false"
        auto-apply="true"

    />
  </div>
  <div class="time-picker-container">

    <button type="button"
        v-for="(time, index) in times"
        :key="index"
        :class="{'selected': selectedTimes.includes(time)}"
        @click="toggleTimeSelection(time)"
    >
      {{ time }}
    </button>
  </div>
  </div>
</template>

<script>
import DatePicker from '@vuepic/vue-datepicker';
import '@vuepic/vue-datepicker/dist/main.css';

export default {
  components: {
    DatePicker,
  },
  data() {
    return {
      selectedDate: null,
      selectedTimes: [],
      times: this.getTimes(),
      dateFormat: 'dd/MM/yyyy',
      disabledDays: [0, 6],
      disabledDatesArray: [
        new Date(2024, 7, 24),
        new Date(2024, 8, 5),
      ],
    };
  },
  computed: {
    disableSpecificDates() {
      return (date) => {
        if (this.disabledDays.includes(date.getDay())) {
          return true;
        }
        return this.disabledDatesArray.some(
            (d) => d.getTime() === date.getTime()
        );
      };
    },
  },
  methods: {
    getTimeSpan(){
      return process.env.VUE_APP_TIME_SPAN
    },
    getTimes() {

      return ["7:30", "8:00", "8:30", "9:00" ,"9:30", "10:00", "10:30", "11:00"];
    },
    toggleTimeSelection(time) {
      if (this.selectedTimes.includes(time)) {
        this.selectedTimes = this.selectedTimes.filter((t) => t !== time);
      } else {
        this.selectedTimes.push(time);
      }
    },
  },
};





</script>

<style>
.date-picker-container {
  height: 100%;
}

.full-width-height {
  height: 100%;
}

@media (max-width: 768px) {
  .full-width-height {
    height: auto;
  }
}

.date-time-picker-container{
  display: flex;
  flex-direction: row;
  gap: 20px;
}

.time-picker-container{
  display: flex;
  width: 100%;
  gap: 5px;
  flex-direction: column;
  height: 290px;
  overflow: scroll;
}

.time-picker-container button {
  background: white;
  border: #2c3e50 solid 1px;
  border-radius: 4px;
  height: 100%;
  min-height: 30px;

  transition: 0.3s;
}

.time-picker-container button:hover {
  background-color: rgba(32, 127, 200, 0.14);


}

.time-picker-container button:active {
  background-color: #567994;
}



.time-picker-container button.selected {
  background-color: #006ff9;
  color: white;
}



</style>
