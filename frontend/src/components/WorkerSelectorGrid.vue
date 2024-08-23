<template>
  <div class="workers-grid">
    <div
        v-for="worker in workers"
        :key="worker.id"
        class="worker-card"
        @click="navigateToWorker(worker.username)"
    >
      <img :src="worker.pfp" :alt="worker.username" class="worker-pfp" />
      <div class="worker-info">
        <h3>{{ worker.username }}</h3>
        <p>{{ worker.role }}</p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      workers: [],
    };
  },
  async created() {
    try {
      const workersResponse = await fetch(`${process.env.VUE_APP_API_URL}/fetch/workers`);
      const workersData = await workersResponse.json();

      this.workers = await Promise.all(workersData.workers.map(async (worker) => {
        const pfpResponse = `${process.env.VUE_APP_API_URL}/fetch/pfp/${worker.id}`;
        return {...worker, pfp: pfpResponse};
      }));
    } catch (error) {
      console.error('Error fetching workers or profile pictures:', error);
    }
  },
  methods: {
    navigateToWorker(username) {
      const formattedUsername = username.toLowerCase().replace(/ /g, "-");
      this.$router.push(`/${formattedUsername}`);
    }
  },
};
</script>

<style scoped>
.workers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, 220px);
  gap: 20px;
  padding: 20px;
  justify-content: center;

  align-items: start;
  width: 100%;
}

.worker-card {
  height: 320px;
  border: 1px solid #e1e1e1;
  border-radius: 10px;
  overflow: hidden;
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
}

.worker-info p {
  overflow-wrap: break-word;
}
</style>

