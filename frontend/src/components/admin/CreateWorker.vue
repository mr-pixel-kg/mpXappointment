<template>
  <div class="worker-form">
    <h2>Create Worker</h2>
    <form @submit.prevent="submitForm">


      <div>
        <label for="username">Username:</label>
        <input

            type="text"
            id="username"
            v-model="worker.username"
            @blur="autoFillLink"
            required
        />
      </div>

      <div>
        <label for="email">Email:</label>
        <input
            type="email"
            id="email"
            v-model="worker.email"
            required
        />
      </div>

      <div>
        <label for="image">Image:</label>
        <input
            ref="fileupload"
            type="file"
            id="image"
            @change="handleFileUpload"
            required
        />
      </div>

      <div>
        <label for="link">Link:</label>
        <input
            type="text"
            id="link"
            v-model="worker.link"
            required
        />
      </div>


      <div>
        <label for="role">Rolle:</label>
        <input
            type="text"
            id="role"
            v-model="worker.role"
            required
        />
      </div>

      <button class="submit-btn" type="submit">Create Worker</button>
      <div class="message-box">
        <div v-if="successMessage" class="success-message">
          {{ successMessage }}
        </div>
        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>
      </div>
    </form>
  </div>
</template>

<script>
import axios from "axios";

export default {
  data() {
    return {
      worker: {
        username: "",
        email: "",
        link: "",
        image: null,
        role: null,
      },
      successMessage: "",
      errorMessage: "",
    };
  },
  methods: {
    handleFileUpload(event) {
      this.worker.image = event.target.files[0];
    },
    autoFillLink() {
      if (!this.worker.link) {
        this.worker.link = this.worker.username.toLowerCase().replace(/ /g, "-");
      }
    },
    async submitForm() {

      this.successMessage = "";
      this.errorMessage = "";

      try {
        const formData = new FormData();
        formData.append("username", this.worker.username);
        formData.append("email", this.worker.email);
        formData.append("link", this.worker.link);
        formData.append("image", this.worker.image);
        formData.append("role", this.worker.role);

        const response = await axios.post(
            `${process.env.VUE_APP_API_URL}/edit/worker/create`,
            formData,
            {
              headers: {
                "Content-Type": "multipart/form-data",
              },
            }
        );

        if (response.status === 200) {
          this.successMessage = "Worker created successfully.";
          this.resetForm();
        }
      } catch (error) {
        if (error.response) {
          this.errorMessage =
              error.response.data.error || "An error occurred.";
        } else if (error.request) {
          this.errorMessage = "No response from the server. Please try again.";
        }
      }
    },

    resetForm() {
      this.worker.username = "";
      this.worker.email = "";
      this.worker.link = "";
      this.worker.image = null;
      this.$refs.fileupload.value = null;
      location.reload();
    },
  },
};
</script>


<style scoped>

.success-message {
  overflow: hidden;
  text-align: center;
  color: green;
  font-size: medium;
  margin-top: 8px;
  margin-bottom: 0 !important;
}

.error-message {
  overflow: hidden;

  text-align: center;
  color: red;
  font-size: medium;

  margin-top: 8px;
  margin-bottom: 0 !important;

}

.worker-form {
  min-width: 350px;
  max-width: 400px;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 8px;
  background-color: #f9f9f9;
}

.worker-form div {
  margin-bottom: 15px;
}

.worker-form label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.worker-form input[type="text"],
.worker-form input[type="email"],
.worker-form input[type="url"],
.worker-form input[type="file"] {
  width: 100%;
  padding: 8px;
  box-sizing: border-box;
}

.worker-form button {
  padding: 10px 20px;
  color: #fff;
  background-color: #007bff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.worker-form button:hover {
  background-color: #0056b3;
}


.submit-btn {
  width: 100%;

}


</style>
