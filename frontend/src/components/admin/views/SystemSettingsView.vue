<template>
  <div class="upload-reset-container">
    <h2>Upload Database and Factory Reset</h2>

    <form @submit.prevent="handleFileUpload">
      <div class="file-input-container">
        <label for="file">Upload Database (.db) File:</label>
        <input type="file" id="file" @change="onFileChange" accept=".db" />
      </div>
      <button type="submit" class="upload-btn" :disabled="loadingUpload">
        <span v-if="loadingUpload" class="btn button-content">
          Uploading...
          <div class="spinner-button"></div>
        </span>
        <span v-else>Upload File</span>
      </button>
    </form>

    <div class="reset-container">
      <h3>Factory Reset</h3>
      <form @submit.prevent="handleFactoryReset">
        <div class="checkbox-group">
          <label>
            <input type="checkbox" v-model="deleteWorkers" />
            Delete Workers
          </label>
          <label>
            <input type="checkbox" v-model="deleteSettings" />
            Delete Settings
          </label>
        </div>
        <button type="submit" class="reset-btn" :disabled="loadingReset">
          <span v-if="loadingReset" class="btn button-content">
            Resetting...
            <div class="spinner-button"></div>
          </span>
          <span v-else>Perform Factory Reset</span>
        </button>
      </form>
    </div>

    <button @click="handleExport" class="export-btn" :disabled="loadingExport">
      <span v-if="loadingExport" class="btn button-content">
        Exporting...
        <div class="spinner-button"></div>
      </span>
      <span v-else>Export Database</span>
    </button>

    <transition name="fade">
      <div v-if="notification" class="notification" :class="notification.type">
        {{ notification.message }}
      </div>
    </transition>
  </div>
</template>

<script>
import databaseService from "@/services/systemService";

export default {
  name: "UploadAndReset",
  data() {
    return {
      selectedFile: null,
      deleteWorkers: false,
      deleteSettings: false,
      loadingUpload: false,
      loadingReset: false,
      loadingExport: false,
      notification: null,
    };
  },
  methods: {
    onFileChange(event) {
      this.selectedFile = event.target.files[0];
    },
    async handleFileUpload() {
      if (!this.selectedFile) {
        this.showNotification("Please select a file before uploading.", "error");
        return;
      }

      this.loadingUpload = true;
      try {
        await databaseService.importDatabase(this.selectedFile);
        this.showNotification("File uploaded successfully.", "success");
      } catch (error) {
        console.error("Error uploading file:", error);
        this.showNotification("Failed to upload file.", "error");
      } finally {
        this.loadingUpload = false;
      }
    },
    async handleFactoryReset() {
      if (confirm("Are you sure you want to perform a factory reset? This action cannot be undone.")) {
        this.loadingReset = true;
        try {
          await databaseService.factoryReset({
            deleteWorkers: this.deleteWorkers,
            deleteSettings: this.deleteSettings,
          });
          this.showNotification("Factory reset completed successfully.", "success");
        } catch (error) {
          console.error("Error performing factory reset:", error);
          this.showNotification("Failed to perform factory reset.", "error");
        } finally {
          this.loadingReset = false;
        }
      }
    },
    async handleExport() {
      this.loadingExport = true;
      try {
        await databaseService.exportDatabase();
        this.showNotification("Database export initiated.", "success");
      } catch (error) {
        console.error("Error exporting database:", error);
        this.showNotification("Failed to export database.", "error");
      } finally {
        this.loadingExport = false;
      }
    },
    showNotification(message, type) {
      this.notification = {message, type};
      setTimeout(() => {
        this.notification = null;
      }, 3000);
    }
  },
};
</script>

<style scoped>
.upload-reset-container {
  margin-left: auto;
  margin-right: auto;
  width: 60%;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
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

.upload-btn:disabled {
  background-color: #919191;

}

.upload-btn:hover, .reset-btn:hover, .export-btn:hover {
  background-color: #0056b3;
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

.fade-enter, .fade-leave-to {
  opacity: 0;
}
</style>
