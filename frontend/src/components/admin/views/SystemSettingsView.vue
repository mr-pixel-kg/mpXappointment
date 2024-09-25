<template>
  <div class="upload-reset-container">

    <form @submit.prevent="handleFileUpload">
      <img class="icon-logo" src="@/assets/logo.png" alt="">
      <h3> mpXappointment Options</h3>

      <div class="file-input-container">
        <label for="file">Upload Database (.db) File:</label>
        <input type="file" id="file" @change="onFileChange" accept=".db" />
      </div>
      <div class="file-input-container-button">
        <button type="submit" class="upload-btn" :disabled="loadingUpload">
        <span v-if="loadingUpload" class="button-content">
          Uploading...
          <div class="spinner-button"></div>
        </span>
          <span v-else>Upload File</span>
        </button>
        <button @click="handleExport" class="export-btn" :disabled="loadingExport">
      <span v-if="loadingExport" class="btn button-content">
        Exporting...
        <div class="spinner-button"></div>
      </span>
          <span v-else>Export Database</span>
        </button>
      </div>

    </form>
    <div class="slack-database-container">
      <form @submit.prevent="handleSlackUpload">
        <h3>Slack Database Options</h3>


        <div class="file-input-container">
          <label for="slack-file">Upload Slack Database (.db) File:</label>
          <input type="file" id="slack-file" @change="onSlackFileChange" accept=".db" />
        </div>
        <div class="file-input-container-button">
          <button type="submit" class="upload-btn" :disabled="loadingSlackUpload">
          <span v-if="loadingSlackUpload" class="button-content">
            Uploading...
            <div class="spinner-button"></div>
          </span>
            <span v-else>Upload Slack File</span>
          </button>

      <button @click="handleSlackExport" class="export-btn" :disabled="loadingSlackExport">
        <span v-if="loadingSlackExport" class="btn button-content">
          Exporting...
          <div class="spinner-button"></div>
        </span>
        <span v-else>Export Slack Database</span>
      </button>
        </div>
      </form>


    </div>
    <div class="reset-container">
      <form>
        <h3>Factory Reset</h3>

        <div class="checkbox-group">
          <label>
            <input type="checkbox" v-model="deleteWorkers" />
            Delete Workers
          </label>
          <label>
            <input type="checkbox" v-model="deleteSettings" />
            Delete Settings
          </label>
          <label>
            <input type="checkbox" v-model="deleteSlack" />
            Delete Slack
          </label>
        </div>
        <button type="button" class="reset-btn" @click="showResetConfirmDialog" :disabled="loadingReset">
          <span v-if="loadingReset" class="btn button-content">
            Resetting...
            <div class="spinner-button"></div>
          </span>
          <span v-else>Perform Factory Reset</span>
        </button>
      </form>
    </div>





    <ConfirmModal
        :visible="showConfirmDialog"
        title="Confirm Factory Reset"
        message="Are you sure you want to perform a factory reset? This action cannot be undone."
        @confirm="confirmFactoryReset"
        @cancel="showConfirmDialog = false"
    />

    <PushMessages ref="notificationStack" />

  </div>
</template>

<script>
import databaseService from "@/services/systemService";
import ConfirmModal from "@/components/ConfirmModal.vue";
import PushMessages from "@/components/PushMessages.vue";
import slackService from "@/services/slackService";

export default {
  name: "UploadAndReset",
  components: {
    ConfirmModal,
    PushMessages
  },
  data() {
    return {
      selectedFile: null,
      slackFile: null,
      deleteWorkers: false,
      deleteSettings: false,
      deleteSlack: false,
      loadingUpload: false,
      loadingReset: false,
      loadingExport: false,
      loadingSlackUpload: false,
      loadingSlackExport: false,
      showConfirmDialog: false,
    };
  },
  methods: {
    onFileChange(event) {
      this.selectedFile = event.target.files[0];
    },
    onSlackFileChange(event) {
      this.slackFile = event.target.files[0];
    },
    async handleFileUpload() {
      if (!this.selectedFile) {
        this.showNotification("Please select a file before uploading.", "error");
        return;
      }

      this.loadingUpload = true;
      try {
        await databaseService.importDatabase(this.selectedFile);
        this.showNotification("Database uploaded successfully.", "success");
      } catch (error) {
        console.error("Error uploading file:", error);
        this.showNotification("Failed to upload database.", "error");
      } finally {
        this.loadingUpload = false;
      }
    },
    async handleSlackUpload() {
      if (!this.slackFile) {
        this.showNotification("Please select a Slack database file before uploading.", "error");
        return;
      }

      this.loadingSlackUpload = true;
      try {
        await slackService.importSlackDatabase(this.slackFile);
        this.showNotification("Slack database uploaded successfully.", "success");
      } catch (error) {
        console.error("Error uploading Slack file:", error);
        this.showNotification("Failed to upload Slack database.", "error");
      } finally {
        this.loadingSlackUpload = false;
      }
    },
    showResetConfirmDialog() {
      this.showConfirmDialog = true;
    },
    async confirmFactoryReset() {
      this.showConfirmDialog = false;
      this.loadingReset = true;
      try {
        await databaseService.factoryReset({
          deleteWorkers: this.deleteWorkers,
          deleteSettings: this.deleteSettings,
        });
        if (this.deleteSlack) {
          await slackService.factoryResetSlackDatabase()
        }
        this.showNotification("Factory reset completed successfully.", "success");
      } catch (error) {
        console.error("Error performing factory reset:", error);
        this.showNotification("Failed to perform factory reset.", "error");
      } finally {
        this.loadingReset = false;
      }
    },
    async handleExport() {
      this.loadingExport = true;
      try {
        await databaseService.exportDatabase();
        this.showNotification("Database export initiated", "success");
      } catch (error) {
        console.error("Error exporting database:", error);
        this.showNotification("Failed to export database", "error");
      } finally {
        this.loadingExport = false;
      }
    },
    async handleSlackExport() {
      this.loadingSlackExport = true;
      try {
        await slackService.exportSlackDatabase();
        this.showNotification("Slack database export initiated", "success");
      } catch (error) {
        console.error("Error exporting Slack database:", error);
        this.showNotification("Failed to export Slack database", "error");
      } finally {
        this.loadingSlackExport = false;
      }
    },
    showNotification(message, type) {
      this.$refs.notificationStack.pushNotification(message, type);
    },
  },
};
</script>



<style scoped>
.upload-reset-container {
  margin-top: 20px;
  margin-left: auto;
  margin-right: auto;
  width: min-content;
  text-align: center;
  display: flex;
  flex-direction: column;

}

.slack-database-container {
  margin-top: 30px;
}

h2, h3 {
  text-align: center;
  margin-bottom: 20px;
  justify-self: center;
}

.file-input-container {
  text-align: center;
  margin-bottom: 15px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
}

input[type="file"] {
  margin-top: 10px;
  padding: 5px;
  width: 100%;
}

.upload-btn, .reset-btn, .export-btn {
  width: 100%;

  padding: 10px 20px;
  color: #fff;
  background-color: #007bff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}



.upload-btn:hover, .reset-btn:hover, .export-btn:hover {
  background-color: #0056b3;
}

.upload-btn:disabled {
  background-color: #919191;
}

.reset-btn {
  background-color: #dc3545;

}

.reset-btn:disabled {
  background-color: #919191;
}

.reset-btn:hover {
  background-color: #c82333;
}

.reset-container {
  margin-top: 30px;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-bottom: 15px;
}

.checkbox-group label {
  margin-bottom: 5px;
}

.export-btn {
  background-color: #28a745;
}

.export-btn:hover {
  background-color: #218838;
}

.export-btn:disabled {
  background-color: #919191;
}

.button-content {
  display: flex;
  align-items: center;
}

.spinner-button {
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  margin-left: 10px;
  animation: spin 1s linear infinite;
  box-sizing: border-box;
}

.notification {
  position: fixed;
  top: 20px;
  right: 20px;
  padding: 10px 20px;
  border-radius: 5px;
  color: #fff;
  z-index: 1000;
}

.notification.success {
  background-color: #28a745;
}

.notification.error {
  background-color: #dc3545;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #fff;
  padding: 20px;
  border-radius: 5px;
  width: 80%;
  max-width: 500px;
  text-align: center;
  height: min-content;
  margin-top: 100px;
}

.modal-content h4 {
  margin-bottom: 15px;
}

.modal-content p {
  margin-bottom: 20px;
}

.confirm-btn, .cancel-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  margin: 5px;
}

form{
  background-color: white;
  padding: 20px;
  box-shadow: rgba(0, 0, 0, 0.24) 0px 3px 8px;
  border-radius: 5px;
  min-width: 400px;

}

.confirm-btn {
  background-color: #28a745;
  color: #fff;
}

.cancel-btn {
  background-color: #dc3545;
  color: #fff;
}


.upload-container{
  display: flex;
  flex-direction: row;
}

.confirm-btn:hover {
  background-color: #218838;
}

.cancel-btn:hover {
  background-color: #c82333;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media only screen and (max-width: 630px) {
  .upload-reset-container {
    width: 100%;
  }
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.5s;
}

.icon-logo{
  width: 20%;
}

.fade-enter, .fade-leave-to {
  opacity: 0;
}

.file-input-container-button{
  flex-direction: row;
  display: flex;
  gap: 10px;
}
</style>
