<template>
  <div class="worker-form">
    <h2>Create Worker</h2>

    <form @submit.prevent="submitForm" class="form-content">
      <div class="form-content">
        <div class="form-fields">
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
            <input type="email" id="email" v-model="worker.email" required />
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
            <input type="text" id="link" v-model="worker.link" required />
          </div>

          <div>
            <label for="role">Role:</label>
            <select id="role" v-model="selectedRole" @change="checkNewRoleOption">
              <option v-for="role in roles" :key="role" :value="role">{{ role }}</option>
              <option value="new">Create New Role</option>
            </select>
            <div style="height: 0; margin-top: 10px" v-if="isCreatingNewRole">
              <input type="text" id="newRole" v-model="newRole" placeholder="Enter new role" />
            </div>
          </div>

        </div>
        <button class="submit-btn" type="submit">Create Worker</button>
      </div>
    </form>


    <PushMessages
        :visible="notification?.visible"
        :message="notification?.message"
        :type="notification?.type"
    />
  </div>
</template>

<script>
import PushMessages from "@/components/PushMessages.vue";
import workerService from "@/services/workerService";

export default {
  components: {
    PushMessages
  },
  data() {
    return {
      worker: {
        username: "",
        email: "",
        link: "",
        image: null,
        role: "",
      },
      roles: [],
      selectedRole: "",
      newRole: "",
      isCreatingNewRole: false,
      notification: {
        visible: false,
        message: '',
        type: 'success'
      }
    };
  },
  async created() {
    try {
      const workersData = await workerService.fetchWorkers();
      const allRoles = new Set(workersData.workers.map(worker => worker.role));
      this.roles = Array.from(allRoles);
    } catch (error) {
      console.error("Error fetching workers or roles:", error);
    }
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
    checkNewRoleOption() {
      if (this.selectedRole === "new") {
        this.isCreatingNewRole = true;
        this.worker.role = "";
      } else {
        this.isCreatingNewRole = false;
        this.worker.role = this.selectedRole;
      }
    },
    async submitForm() {


      try {
        if (this.isCreatingNewRole && this.newRole) {
          this.worker.role = this.newRole;
        }

        const response = await workerService.createWorker(this.worker);

        if (response.status === 201) {
          this.showNotification("Worker created successfully.", "success");

          this.$emit('worker-created');
          this.resetForm();
        }
      } catch (error) {
        if (error.response) {
          this.showNotification(error.response.data.error || "An error occurred.", "error");
        } else if (error.request) {
          this.showNotification("No response from the server. Please try again.", "error");

        }
      }


    },

    resetForm() {
      this.worker.username = "";
      this.worker.email = "";
      this.worker.link = "";
      this.worker.image = null;
      this.worker.role = "";
      this.newRole = "";
      this.selectedRole = "";
      this.isCreatingNewRole = false;
      this.$refs.fileupload.value = null;
    },
    showNotification(message, type) {
      this.notification = { visible: true, message, type };
      setTimeout(() => {
        this.notification.visible = false;
      }, 3000);
    },

  },
};
</script>

<style scoped>
.worker-form {
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 8px;
  background-color: #f9f9f9;
  display: flex;
  flex-direction: column;
}

.form-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.form-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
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
.worker-form input[type="file"] {
  width: 100%;
  padding: 8px;
  box-sizing: border-box;
}

.worker-form select {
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
