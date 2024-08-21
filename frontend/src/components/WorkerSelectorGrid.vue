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
        <p>{{ worker.email }}</p>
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
      // Format the username to lowercase and replace spaces with hyphens
      const formattedUsername = username.toLowerCase().replace(/ /g, "-");
      // Use the Vue Router instance to navigate
      this.$router.push(`/${formattedUsername}`);
    }
  },
};
</script>

<style scoped>
.workers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.worker-card {
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
  text-align: center;
  padding: 16px;
}

.worker-pfp {
  width: 100%;
  height: auto;
  border-radius: 50%;
}

.worker-info {
  margin-top: 8px;
}
</style>
