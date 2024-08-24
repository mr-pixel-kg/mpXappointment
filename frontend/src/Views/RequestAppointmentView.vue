<template>
  <div class="container">
    <img class="logo" :src="worker.pfp" :alt="worker.username" />
    <div class="worker-name">{{ worker.username }}</div>
    <div class="worker-role">{{ worker.role }}</div>
    <FormKit :actions="false" type="form">
      <FormKit outer-class="multi-step-container" tab-style="progress" type="multi-step">
        <FormKit name="Zeitpunkt" type="step">
          <div class="pre-form-container">
            <DateForm :currentWorker="worker" @update-dateTime="handleSelectionUpdate" />
          </div>
          <template #stepNext="{ handlers }">
            <div class="button-container">
              <FormKit
                  data-next="true"
                  label="Weiter"
                  outer-class="next-button"
                  type="button"
                  @click="handlers.incrementStep(1)()"
              />
            </div>
          </template>
        </FormKit>
        <FormKit name="Ihre Informationen" type="step">
          <div class="pre-form-container">
            <IdentityForm @update-identity="handleIdentityUpdate" />
          </div>
          <template #stepNext="{ handlers }">
            <FormKit
                data-next="true"
                label="Weiter"
                outer-class="next-button"
                type="button"
                @click="handlers.incrementStep(1)()"
            />
          </template>
          <template #stepPrevious="{ handlers }">
            <FormKit
                type="button"
                @click="handlers.incrementStep(-1)()"
                label="Zurück"
            />
          </template>
        </FormKit>
        <FormKit name="Termin Vereinbaren" type="step">
          <div class="pre-form-container">
            <SubmitAppointmentForm />
          </div>
          <template #stepNext>
            <FormKit
                label="Senden"
                outer-class="submit-button-form"
                type="button"
                @click="submitAppointment"
            />
          </template>
          <template #stepPrevious="{ handlers }">
            <FormKit
                type="button"
                @click="handlers.incrementStep(-1)()"
                label="Zurück"
            />
          </template>
        </FormKit>
      </FormKit>
    </FormKit>
  </div>
</template>

<script>
import DateForm from "@/components/DateForm.vue";
import IdentityForm from "@/components/IdentityForm.vue";
import SubmitAppointmentForm from "@/components/SubmitAppointmentForm.vue";
import workerService from "@/services/workerService";
import requestService from "@/services/requestService";

export default {
  name: 'RequestAppointmentView',
  data() {
    return {
      worker: {},
      selectedDateTime: null,
      identityInfo: {
        firstName: '',
        lastName: '',
        email: '',
        additionalInfo: ''
      },
    };
  },
  components: {
    IdentityForm,
    DateForm,
    SubmitAppointmentForm
  },
  async created() {
    try {
      const workerData = await workerService.fetchWorker(this.$route.params.worker);
      const pfpResponse = await workerService.fetchProfilePicture(workerData.worker.id);
      this.worker = { ...workerData.worker, pfp: pfpResponse };
    } catch (error) {
      console.error('Error fetching worker or profile picture:', error);
    }
  },
  methods: {
    async submitAppointment() {
      console.log(this.worker);
      console.log(this.selectedDateTime);
      console.log(this.identityInfo.firstName);
      console.log(this.identityInfo.lastName);
      console.log(this.identityInfo.email);
      console.log(this.identityInfo.additionalInfo);
      if (!this.selectedDateTime) {
        console.error('No date and time selected');
        return;
      }

      const { date, duration } = this.selectedDateTime;

      try {
        const response = await requestService.requestAppointment({
          date,
          duration,
          worker_email: this.worker.email,
          ...this.identityInfo
        });

        console.log('Appointment submitted successfully:', response);
      } catch (error) {
        console.error('Error submitting appointment:', error);
      }
    },
    handleSelectionUpdate(jsonData) {
      this.selectedDateTime = jsonData;
    },
    handleIdentityUpdate(identityData) {
      this.identityInfo = identityData;
    }
  },
}
</script>


<style scoped>
.worker-name {
  text-align: center;
  font-weight: bold;
  font-size: 28px;
  margin-top: 15px;
}

.worker-role {
  text-align: center;
  font-size: large;
}

.multi-step-container {
  margin-bottom: 0;
}

.multi-step-container > * {
  margin-bottom: 0;
  max-width: 100% !important;
}

.submit-button-form > * > * {
  margin-right: 0 !important;
}

.button-container {
  display: flex;
  justify-content: flex-end;
  width: 100%;
}

.next-button > * > * {
  margin-right: 0 !important;
}

.logo {
  display: block;
  margin: auto;
  height: 130px;
  border-radius: 10px;
}

.pre-form-container {
  height: 375.5px;
  margin: 20px 0px 20px 0px;
}

.container {
  background-color: #fff;
  box-sizing: border-box;
  padding: 1.5em;
  width: 38em;
  margin: 20px auto;
  max-width: calc(100% - 3em);
  border-radius: 0.5em;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}
</style>
