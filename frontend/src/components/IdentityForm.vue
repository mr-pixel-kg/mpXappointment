<template>
  <div class="double">

  <FormKit
  label="Vorname"
  type="text"
>

</FormKit>
  <FormKit
    label="Nachname"
    type="text"
  >
  </FormKit>
  </div>
<FormKit label="Email" type="email">

</FormKit>
</template>
<style scoped>
.double{
  display: flex;
  flex-direction: row;
  gap: 10px;
}



</style>