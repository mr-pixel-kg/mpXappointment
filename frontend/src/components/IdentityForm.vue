<template>
  <div class="identity-form">
    <div class="double">
      <FormKit
          label="Vorname"
          type="text"
          v-model="identity.firstName"
          @input="emitIdentity"
      />
      <FormKit
          label="Nachname"
          type="text"
          v-model="identity.lastName"
          @input="emitIdentity"
      />
    </div>

    <FormKit
        label="Email"
        type="email"
        v-model="identity.email"
        @input="emitIdentity"
    />

    <FormKit
        label="Zusätzliche Informationen"
        rows="6"
        type="textarea"
        outer-class="textarea"
        style="resize: none;"
        placeholder="Geben Sie uns weitere Details, die Sie für wichtig halten."
        v-model="identity.additionalInfo"
        @input="emitIdentity"
    />
  </div>
</template>

<script>
export default {
  name: "IdentityForm",
  data() {
    return {
      identity: {
        firstName: "",
        lastName: "",
        email: "",
        additionalInfo: ""
      }
    };
  },
  methods: {
    emitIdentity() {
      this.$emit("updateIdentity", { ...this.identity });
    }
  }
};
</script>

<style scoped>
.double {
  display: flex;
  flex-direction: row;
  gap: 10px;
}

.double > * {
  width: 100%;
}

.identity-form {
  padding-left: 1px;
  padding-right: 1px;
  height: 100%;
}

@media (max-width: 600px) {
  .double {
    flex-direction: column;
  }


}


</style>
