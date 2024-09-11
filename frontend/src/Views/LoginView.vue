<template>
  <div class="login-container">
    <h2>Login</h2>
    <form @submit.prevent="handleLogin">
      <div>
        <label for="username">Username</label>
        <input autocomplete="username" type="text" v-model="username" id="username" required />
      </div>
      <div>
        <label for="password">Password</label>
        <input autocomplete="password" type="password" v-model="password" id="password" required />
      </div>
      <div>
        <button type="submit">Login</button>
      </div>
      <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
    </form>
  </div>
</template>

<script>
import authService from "@/services/authService";
import { useRouter } from "vue-router";

export default {
  data() {
    return {
      username: "",
      password: "",
      errorMessage: null,
    };
  },
  setup() {

    const router = useRouter();
    return {router};
  },
  async mounted() {
    const check = await authService.checkAuth();
    if (check.success) {
      await this.router.push("/admin");
    }
  },
  methods: {
    async handleLogin() {
      this.errorMessage = null;
      try {
        const response = await authService.login(this.username, this.password);
        if (response.success) {
          await this.router.push("/admin");
        } else {
          this.errorMessage = "Invalid username or password.";
        }
      } catch (error) {
        this.errorMessage = "An error occurred during login.";
        console.error(error);
      }
    },
  },
};
</script>

<style scoped>
.login-container {
  margin: 50px auto;
  width: 300px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  border: 1px solid #ccc;
  border-radius: 8px;
  background-color: #f9f9f9;
}

label {
  display: block;
  margin-bottom: 8px;
}

input {
  width: 100%;
  padding: 8px;
  box-sizing: border-box;
  margin-bottom: 16px;
  border: 1px solid #ccc;
  border-radius: 4px;
}

button {
  width: 100%;
  padding: 10px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

button:hover {
  background-color: #45a049;
}

.error-message {
  color: red;
  margin-top: 10px;
  font-size: small;
  text-align: center;
}
</style>
