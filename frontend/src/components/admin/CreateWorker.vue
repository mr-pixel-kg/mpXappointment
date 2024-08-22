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
      <div class="message-box">
      <div v-if="successMessage" class="success-message">
        {{ successMessage }}
      </div>
      <div v-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </div>
      </div>
      <button class="submit-btn" type="submit">Create Worker</button>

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
      },
      successMessage: "",
      errorMessage: "erre",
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
      this.resetForm();

      this.successMessage = "";
      this.errorMessage = "";

      try {
        const formData = new FormData();
        formData.append("username", this.worker.username);
        formData.append("email", this.worker.email);
        formData.append("link", this.worker.link);
        formData.append("image", this.worker.image);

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
    },
  },
};
</script>


<style scoped>

.success-message {
  text-align: center;
  color: green;
  font-size: small;
}

.error-message {
  text-align: center;
  color: red;
  font-size: small;
}

.worker-form {
  max-width: 400px;
  margin: 0 auto;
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


.submit-btn{
width: 100%;

}


</style>
