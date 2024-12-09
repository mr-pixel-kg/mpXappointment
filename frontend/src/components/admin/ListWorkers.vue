<template>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0" />

  <div class="workers-grid">
    <div
        v-for="worker in workers"
        :key="worker.id"
        class="worker-card"
    >
      <div class="worker-pfp-container">
        <img :src="worker.pfp" :alt="worker.username" class="worker-pfp" />
        <input v-if="worker.isEditing" type="file" @change="handleFileChange(worker, $event)" class="file-input" />
      </div>
      <div class="worker-info">
        <div v-if="!worker.isEditing" class="username">{{ worker.username }}</div>
        <div v-if="worker.isEditing">
          <input class="text-input" placeholder="Name" v-model="worker.username" type="text" />
        </div>

        <div v-if="!worker.isEditing">{{ worker.role }}</div>
        <div v-if="worker.isEditing">
          <input class="text-input" placeholder="Role" v-model="worker.role" type="text" />
        </div>

        <div v-if="!worker.isEditing">{{ worker.link }}
          <a class="worker-link" @click="navigateToWorker(worker.link)">
            <span class="material-symbols-outlined">
              open_in_new
            </span>
          </a>
        </div>
        <div v-if="worker.isEditing">
          <input class="text-input" placeholder="Link" v-model="worker.link" type="text" />
        </div>

        <div v-if="!worker.isEditing">{{ worker.email }}</div>
        <div v-if="worker.isEditing">
          <input class="text-input" placeholder="Email" v-model="worker.email" type="email" />
        </div>

      </div>
      <div class="worker-actions">
        <a href="" class="edit-pen" @click.prevent="toggleEdit(worker)">
          <span class="material-symbols-outlined">
            {{ worker.isEditing ? 'save' : 'edit' }}
          </span>
        </a>
        <a href="" class="trash-bin" @click.prevent="confirmDelete(worker.id)">
          <span class="material-symbols-outlined">
            delete
          </span>
        </a>
      </div>
    </div>

    <ConfirmationDialog
        :visible="showConfirmDialog"
        title="Confirm Delete"
        message="Are you sure you want to delete this worker?"
        @confirm="deleteWorker(confirmedWorkerId)"
        @cancel="showConfirmDialog = false"
    />

    <PushMessages ref="notificationStack" />

  </div>
</template>

<script>
import workerService from '@/services/workerService';
import ConfirmationDialog from '@/components/ConfirmModal.vue';
import PushMessages from '@/components/PushMessages.vue';

export default {
  components: {
    ConfirmationDialog,
    PushMessages
  },
  data() {
    return {
      workers: [],
      showConfirmDialog: false,
      confirmedWorkerId: null,
      notification: {
        visible: false,
        message: '',
        type: 'success'
      },
    };
  },
  async created() {
    await this.fetchWorkers();
  },
  methods: {
    confirmDelete(workerId) {
      this.confirmedWorkerId = workerId;
      this.showConfirmDialog = true;
    },
    async fetchWorkers() {
      try {
        const workersData = await workerService.fetchWorkers();
        this.workers = await Promise.all(workersData.workers.map(async (worker) => {
          const pfp = await workerService.fetchProfilePicture(worker.id);
          return { ...worker, pfp, isEditing: false };
        }));
      } catch (error) {
        console.error('Error fetching workers or profile pictures:', error);
      }
    },
    navigateToWorker(link) {

      this.$router.push(`/${link}`);
    },

    toggleEdit(worker) {
      if (worker.isEditing) {
        this.saveWorker(worker);
      } else {
        worker.isEditing = !worker.isEditing;
      }
    },
    async saveWorker(worker) {
      try {
        const updatedWorker = { ...worker };
        if (worker.image) {
          updatedWorker.image = worker.image;
        }
        await workerService.updateWorker(updatedWorker, worker.id);
        this.showNotification('Worker updated successfully.', 'success');
        worker.isEditing = false;
      } catch (error) {
        console.error('Error updating worker:', error);
        this.showNotification('Failed to update worker.', 'error');
      }
    },
    async deleteWorker(workerId) {
      try {
        await workerService.deleteWorker(workerId);
        this.workers = this.workers.filter(worker => worker.id !== workerId);
        this.showNotification('Worker deleted successfully.', 'success');
      } catch (error) {
        console.error('Error deleting worker:', error);
        this.showNotification('Failed to delete worker.', 'error');
      }
      this.showConfirmDialog = false;
    },

    showNotification(message, type) {
      this.$refs.notificationStack.pushNotification(message, type);
    },
    refreshWorkers() {
      this.fetchWorkers();
    },


    handleFileChange(worker, event) {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          worker.pfp = reader.result;
          worker.image = file;
        };
        reader.readAsDataURL(file);
      }
    }
  }
};
</script>

<style scoped>
.workers-grid {
  display: flex;
  flex-direction: column;
  overflow-y: scroll;
  overflow-x: hidden;
  gap: 10px;
}

.username {
  font-weight: bold;
  font-size: 20px;
  margin-bottom: 0;
  color: rgb(44, 62, 80);
}

.worker-card {
  display: flex;
  flex-direction: row;
  border: 1px solid #ddd;
  border-radius: 8px;
  text-align: left;
  height: 100px;
  gap: 20px;
  padding: 16px 60px 16px 16px;
  position: relative;
}

.worker-pfp-container {
  position: relative;
}

.worker-pfp {
  height: 100%;
  border-radius: 10px;
}

.file-input {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.worker-actions {
  position: absolute;
  top: 15px;
  gap: 5px;
  right: 15px;
  display: flex;
  width: min-content;
}

.trash-bin .edit-pen {
  padding: 5px;
  background-color: transparent;
  border: none;
  cursor: pointer;
  font-size: medium;
  color: black;
}

.trash-bin:hover {
  color: red;
}

.edit-pen:hover {
  color: blue;
}

.worker-link {
  cursor: pointer;
}



.worker-link:hover {
  color: rgb(44, 62, 80);
}

.worker-info {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: rgba(44, 62, 80, 0.83);
}

.material-symbols-outlined {
  font-size: 15px;
}

.text-input{
  width: 100%;
}
</style>
