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
      <a href="" class="trash-bin" @click.prevent="confirmDelete(worker.id)">
        <span class="material-symbols-outlined">
          delete
        </span>
      </a>
    </div>

    <ConfirmationDialog
        :visible="showConfirmDialog"
        title="Confirm Delete"
        message="Are you sure you want to delete this worker?"
        @confirm="deleteWorker(confirmedWorkerId)"
        @cancel="showConfirmDialog = false"
    />

    <PushMessages
        :visible="notification?.visible"
        :message="notification?.message"
        :type="notification?.type"
    />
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
      }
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
      this.notification = { visible: true, message, type };
      setTimeout(() => {
        this.notification.visible = false;
      }, 3000);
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

.trash-bin {
  padding: 5px;
  background-color: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.3s;
  font-size: medium;
  position: absolute;
  top: 10px;
  right: 10px;
  color: black;
}

.trash-bin:hover {
  color: red;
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
