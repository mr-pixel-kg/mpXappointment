<template>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0" />

  <div class="workers-grid">
    <div
        v-for="worker in workers"
        :key="worker.id"
        class="worker-card"
    >
      <img :src="worker.pfp" :alt="worker.username" class="worker-pfp" />
      <div class="worker-info">
        <div class="username">{{ worker.username }}</div>
        <div>{{ worker.role }}</div>

        <a class="worker-link" @click="navigateToWorker(worker.username)">
          {{ worker.link }}
          <span class="material-symbols-outlined">
            open_in_new
          </span>
        </a>

        <div>{{ worker.email }}</div>
      </div>
      <div class="worker-actions">

        <a href="" class="edit-pen" @click.prevent="editWorker(worker)">
        <span class="material-symbols-outlined">
          edit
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
  <EditWorkerModal v-if="selectedWorker" :selectedWorker="selectedWorker" @worker-created="fetchWorkers"/>



</template>

<script>
import workerService from '@/services/workerService';
import ConfirmationDialog from '@/components/ConfirmModal.vue';
import PushMessages from '@/components/PushMessages.vue';
import EditWorkerModal from "@/components/admin/EditWorkerModal.vue";

export default {
  components: {
    EditWorkerModal,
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
      selectedWorker: null,
    };
  },
  async created() {
await this.fetchWorkers();
  },
  methods: {
    async fetchWorkers() {
      try {
        const workersData = await workerService.fetchWorkers();
        this.workers = await Promise.all(workersData.workers.map(async (worker) => {
          const pfp = await workerService.fetchProfilePicture(worker.id);
          return {...worker, pfp};
        }));
      } catch (error) {
        console.error('Error fetching workers or profile pictures:', error);
      }
    },
    navigateToWorker(username) {
      const formattedUsername = username.toLowerCase().replace(/ /g, "-");
      this.$router.push(`/${formattedUsername}`);
    },

    confirmDelete(workerId) {
      this.confirmedWorkerId = workerId;
      this.showConfirmDialog = true;
    },
    editWorker(worker) {
      console.log(worker)
      this.selectedWorker = worker;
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

.username{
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
  padding: 16px;
  height: 100px;
  gap: 20px;
  position: relative;
}

.worker-actions{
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

.trash-bin:visited .edit-pen:visited {
  color: black;
}

.trash-bin:hover {
  color: red;
}
.edit-pen:hover{
  color: blue;
}



.worker-pfp {
  height: 100%;
  border-radius: 10px;
}
.material-symbols-outlined{
  font-size: 15px;
}


.worker-link{
  cursor: pointer;
}

.worker-link:hover{
  color: rgb(44, 62, 80);
}


.worker-info{
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: rgba(44, 62, 80, 0.83);
}



</style>
