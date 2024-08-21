<template>
  <div class="identity-form">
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

    <FormKit label="Zusätzliche informationen" rows="6" type="textarea" outer-class="textarea" style="resize: none;" placeholder="Geben Sie uns weitere Details, die Sie für wichtig halten.">
    </FormKit>
    </div>
</template>
<style scoped>
.double{
  display: flex;
  flex-direction: row;
  gap: 10px;

}

.double > *{
  width: 100%;

}

.identity-form{
  padding-left: 1px;
  padding-right: 1px;
  height: 100%;
}




</style>


<script setup>

</script>