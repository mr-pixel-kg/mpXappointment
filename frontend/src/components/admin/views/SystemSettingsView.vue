<template>
  <div class="upload-reset-container">
    <h2>Upload Database and Factory Reset</h2>

    <form @submit.prevent="handleFileUpload">
      <div class="file-input-container">
        <label for="file">Upload Database (.db) File:</label>
        <input type="file" id="file" @change="onFileChange" accept=".db" />
      </div>
      <button type="submit" class="upload-btn">Upload File</button>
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
        <button type="submit" class="reset-btn">Perform Factory Reset</button>
      </form>
    </div>

    <button @click="handleExport" class="export-btn">Export Database</button>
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
    };
  },
  methods: {
    onFileChange(event) {
      this.selectedFile = event.target.files[0];
    },
    async handleFileUpload() {
      if (!this.selectedFile) {
        alert("Please select a file before uploading.");
        return;
      }

      try {
        await databaseService.importDatabase(this.selectedFile);
        alert("File uploaded successfully.");
      } catch (error) {
        console.error("Error uploading file:", error);
        alert("Failed to upload file.");
      }
    },
    async handleFactoryReset() {
      if (confirm("Are you sure you want to perform a factory reset? This action cannot be undone.")) {
        try {
          await databaseService.factoryReset({
            deleteWorkers: this.deleteWorkers,
            deleteSettings: this.deleteSettings,
          });
          alert("Factory reset completed successfully.");
        } catch (error) {
          console.error("Error performing factory reset:", error);
          alert("Failed to perform factory reset.");
        }
      }
    },
    async handleExport() {
      try {
        await databaseService.exportDatabase();
        alert("Database export initiated.");
      } catch (error) {
        console.error("Error exporting database:", error);
        alert("Failed to export database.");
      }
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

.upload-btn, .reset-btn {
  padding: 10px 20px;
  color: #fff;
  background-color: #007bff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  margin-top: 10px;
}

button:hover {
  background-color: #0056b3;
}

.reset-btn {
  background-color: #dc3545;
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

@media only screen and (max-width: 630px) {
  .upload-reset-container {
    width: 100%;
  }
}

.export-btn {
  padding: 10px 20px;
  color: #fff;
  background-color: #28a745;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  margin-top: 20px;
}

.export-btn:hover {
  background-color: #218838;
}
</style>
