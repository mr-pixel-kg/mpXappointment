<template>

  <div class="container">

    <header class="header">
      <img class="header-logo" src="@/assets/logo.png" alt="Mr. Pixel KG Logo" />
      <p class="header-text">Mit welchem Mitarbeiter möchten Sie einen Termin?</p>
    </header>
    <WorkerSelectorGrid />

  </div>
  <div v-if="isAdmin" class="admin-btn">
    <button @click="goToAdmin">Admin Panel</button>
  </div>
</template>

<script>
import WorkerSelectorGrid from "@/components/WorkerSelectorGrid.vue";
import { checkAuth } from "@/services/authService"

export default {
  name: 'WorkerSelectorView',

  components: {
    WorkerSelectorGrid
  },

  data() {
    return {
      isAdmin: false
    };
  },

  methods: {
    async checkUserAuth() {
      const response = await checkAuth();
      if (response.success) {
        this.isAdmin = true;
      }
    },
    goToAdmin() {
      this.$router.push('/admin');
    }
  },

  mounted() {
    this.checkUserAuth();
  }
}
</script>

<style scoped>
.container {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
  box-sizing: border-box;
}

.header {
  text-align: center;
  margin-bottom: 40px;
  padding: 20px 0;
  border-bottom: 1px solid #ddd;
}

.header-logo {
  width: 150px;
  height: auto;
  margin-bottom: 15px;
}

.header-text {
  font-size: 1.125rem;
  color: #333;
  font-weight: 300;
  line-height: 1.4;
  max-width: 80%;
  margin: 0 auto;
}

.admin-btn {
  margin-top: 20px;
  text-align: right;
  position: absolute;
  right: 20px;
}

.admin-btn button {
  background-color: #dfdfdf;
  border: none;
  padding: 10px 20px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.admin-btn button:hover {
  background-color: #ccc;
}

.admin-btn button:focus {
  outline: none;
}

</style>
