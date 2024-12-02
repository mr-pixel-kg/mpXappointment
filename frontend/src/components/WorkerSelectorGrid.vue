<template>
  <div class="container">
    <div class="workers-grid">
      <div
          v-for="(worker, index) in workers"
          :key="worker.id"
          :class="'worker-card'"
          :style="{ animationDelay: `${index * 0.1}s` }"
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

  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 20px;
  justify-content: center;
  align-items: center;

}

@keyframes flyIn {
  from {
    transform: translateY(-5px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.worker-card {
  word-break: normal;
  max-width: 250px;
  margin: 0 auto;
  border: 1px solid #e1e1e1;
  border-radius: 10px;
  overflow: hidden;
  width: 100%;
  height: 100%;
  text-align: center;
  background-color: #fff;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  cursor: pointer;
  position: relative;
  animation: flyIn 0.3s ease-in forwards;
  opacity: 0;
}




.worker-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
}

.worker-pfp {
  will-change: transform;
  width: 100%;
  height: 200px;
  object-fit: cover;
  border-bottom: 1px solid #e1e1e1;
}

.worker-info {
  padding: 16px;

}

.worker-info h3 {
  margin: 0;
  font-size: 100%;
  color: #333;
  font-weight: 600;
}

.worker-info p {
  margin: 8px 0 0;
  color: #666;
  font-size: 0.8rem;
  overflow-wrap: break-word;
}


@media (max-width: 1110px) {
  .metrics-container {
    gap: 1.5em;
  }

  .metric-card {
    max-width: 100%;
  }
}


</style>
