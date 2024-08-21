<template>
  <div class="container">
    <img class="logo" :src="require(`@/assets/pfps/${ $route.params.worker.toLowerCase() }.jpg`)"/>
    <h2 class="worker-name"> {{ $route.params.worker.replace(/-/g," ") }}</h2>
    <FormKit :actions="false" type="form">

      <FormKit outer-class="multi-step-container" tab-style="progress" type="multi-step">


        <FormKit name="Zeitpunkt" type="step">

          <div class="pre-form-container">
            <DateForm/>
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

            <identity-form/>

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

            <submit-appointment-form/>
          </div>


          <template #stepNext>

            <FormKit label="Senden"
                     outer-class="submit-button-form"
                     type="button"
                     @click="submitAppointment()"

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
import SubmitAppointmentForm from "@/components/SubmitAppointmentForm.vue"


export default {
  name: 'RequestAppointmentView',

  components: {
    IdentityForm,
    DateForm,
    SubmitAppointmentForm
  },
  methods: {
    submitAppointment() {
      console.log("submitAppointment");
    }
  },

}
</script>


<style scoped>

.worker-name{
  text-align: center;
}

.multi-step-container{
  margin-bottom: 0;
}



.multi-step-container > *{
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
  height: 320px;
  margin: 20px 0px 20px 0px;

}

.container {
  background-color: #fff;
  box-sizing: border-box;
  padding: 1.5em;
  width: 38em;
  margin: 1.5em auto;
  max-width: calc(100% - 3em);
  border-radius: 0.5em;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}
</style>