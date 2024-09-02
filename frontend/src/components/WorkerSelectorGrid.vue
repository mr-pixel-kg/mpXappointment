<template>
  <div class="container">
    <div class="workers-grid">
      <div
          v-for="worker in workers"
          :key="worker.id"
          class="worker-card"
          @click="navigateToWorker(worker.link)"
      >
        <img :src="worker.pfp" :alt="worker.username" class="worker-pfp" />
        <div class="worker-info">
          <h3>{{ worker.username }}</h3>
          <p>{{ worker.role }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import workerService from '@/services/workerService';

export default {
  data() {
    return {
      workers: [],
    };
  },
  async created() {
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
  methods: {
    navigateToWorker(link) {
      this.$router.push(`/${link}`);
    }
  },
};
</script>

<style scoped>
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;

  box-sizing: border-box;
}

.workers-grid {
  display: grid;

  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  justify-content: center;
  align-items: center;

}

.worker-card {
  max-width: 250px;
  margin: 0 auto;
  border: 1px solid #e1e1e1;
  border-radius: 10px;
  overflow: hidden;
  height: 100%;
  text-align: center;
  background-color: #fff;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  cursor: pointer;
  position: relative;
}

.worker-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
}

.worker-pfp {
  width: 100%;
  height: 250px;
  object-fit: cover;
  border-bottom: 1px solid #e1e1e1;
}

.worker-info {
  padding: 16px;

}

.worker-info h3 {
  margin: 0;
  font-size: 1.2rem;
  color: #333;
  font-weight: 600;
}

.worker-info p {
  margin: 8px 0 0;
  color: #666;
  font-size: 0.8rem;
  overflow-wrap: break-word;
}

</style>
