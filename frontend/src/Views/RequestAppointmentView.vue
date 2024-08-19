<template>
  <div class="container">
    <img class="logo" src="@/assets/mr%20pixel%20logo.png">
    <FormKit :actions="false" type="form">
      <FormKit tab-style="progress" type="multi-step">
        <FormKit name="Zeitpunkt" type="step">

          <div class="pre-form-container">
            <DateForm/>
          </div>
        </FormKit>
        <FormKit name="Ihre Informationen" type="step">
          <div class="pre-form-container">

            <identity-form/>

          </div>

        </FormKit>
        <FormKit name="Termin Vereinbaren" type="step">
          <div class="pre-form-container">

            <submit-appointment-form/>
          </div>

          <template #stepNext>
            <FormKit type="submit"/>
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
  }
}
</script>


<style scoped>

.logo {
  display: block;
  margin: auto;
  height: 130px;
  border-radius: 10px;
}
.pre-form-container{

  height: 170px;
  margin: 20px 0px 20px 0px;
}

.container {
  background-color: #fff;
  box-sizing: border-box;
  padding: 1.5em;
  width: 32em;
  margin: 1.5em auto;
  max-width: calc(100% - 3em);
  border-radius: 0.5em;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}
</style>