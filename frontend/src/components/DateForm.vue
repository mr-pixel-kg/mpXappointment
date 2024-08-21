<template>
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"
        rel="stylesheet"/>
  <div class="date-time-picker-container">
    <div class="date-picker-container">
      <DatePicker
          v-model="selectedDate"
          :disabled-dates="disableSpecificDates"
          :enable-time-picker="false"
          :format="dateFormat"
          :inline="true"
          auto-apply="true"
          class="full-width-height"
          locale="de"

      />
    </div>
    <div class="time-picker-container">

      <button v-for="(time, index) in times"
              :key="index"
              :class="{'selected': selectedTimes.includes(time)}"
              :disabled="!time[1].available"
              type="button"
              @click="toggleTimeSelection(time)"
              class="time-picker-button"
      >


      <span v-if="time[1].break" class="material-symbols-outlined cafe-icon">local_cafe</span>

        {{ time[0] }}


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
      disabledDays: this.getDisabledDays(),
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
    getTimeSpan() {
      return process.env.VUE_APP_TIME_SPAN
    },
    convertMinsToHrsMins(minutes) {
      var h = Math.floor(minutes / 60);
      var m = minutes % 60;
      h = h < 10 ? '0' + h : h;
      m = m < 10 ? '0' + m : m;
      return h + ':' + m;
    },
    StandartTimeToMin(time) {
      var timeParts = time.split(":");
      return Number(timeParts[0]) * 60 + Number(timeParts[1]);
    },
    getTimes() {
      const DayTime = process.env.VUE_APP_TIME_WORKDAY.split("-");
      const DayTimeMin = this.StandartTimeToMin(DayTime[1]) - this.StandartTimeToMin(DayTime[0])
      const TimeSpanCountAppointments = DayTimeMin / process.env.VUE_APP_TIME_SPAN
      const LunchBreak = process.env.VUE_APP_TIME_LUNCHBREAK.split("-")
      var times = [];
      [...Array(TimeSpanCountAppointments)].map((_, i) => {
        let minTimes = this.StandartTimeToMin(DayTime[0]) + Number(i * process.env.VUE_APP_TIME_SPAN)
        if (minTimes < this.StandartTimeToMin(LunchBreak[0]) || minTimes > this.StandartTimeToMin(LunchBreak[1])) {
          times.push([this.convertMinsToHrsMins(minTimes), {"available": true}]);
        } else {
          times.push([this.convertMinsToHrsMins(minTimes), {"available": false, "break": true}]);
        }
      });
      return times;
    },
    toggleTimeSelection(time) {
      if (this.selectedTimes.includes(time)) {
        this.selectedTimes = this.selectedTimes.filter((t) => t !== time);
      } else {
        this.selectedTimes = []
        this.selectedTimes.push(time);
      }
    },
    getDisabledDays() {
      if (process.env.VUE_APP_WEEKEND_DISABLE === "true") {
        console.log(process.env.VUE_APP_WEEKEND_DISABLE)
        return [0, 6]
      } else {
        return []
      }
    }
  },
};


</script>

<style>
.time-picker-button {
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;


}



.cafe-icon {
  position: absolute;
  left: 7px;
  font-size: 20px !important;
}

.date-picker-container {
  height: 100%;
}

.date-time-picker-container {
  display: flex;
  flex-direction: row;
  gap: 20px;
}


.time-picker-container {
  display: flex;
  width: 100%;
  gap: 5px;
  flex-direction: column;
  height: 290px;
  overflow: scroll;

  padding-right: 10px;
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
