<template>
  <div class="admin-container">
    <nav class="navbar">
      <div class="navbar-container">
        <router-link to="/admin/general">General Settings</router-link>
        <router-link to="/admin/workers">Workers</router-link>
        <router-link to="/admin/system">System</router-link>
      </div>
    </nav>


  <div class="container">
    <router-view/>
  </div>
  </div>
</template>


<script>


export default {
  name: 'AdminView',


}
</script>

<style scoped>
.container {
  min-width: min-content;
  width: 100%;
}


.navbar {
  padding: 10px;
  width: 100%;
}

.navbar-container {
  display: flex;
  justify-content: center;
}

.navbar a {
  text-decoration: none;
  color: #007bff;
  padding: 10px;

}


.admin-container {
  display: block;
  width: 100%;
}

.tabs button {
  padding: 10px 20px;
  cursor: pointer;
  background-color: #dfdfdf;
  border: none;
  outline: none;
  transition: background-color 0.3s ease;
}


</style>


