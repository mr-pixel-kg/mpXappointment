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
        <a class="worker-link"         @click="navigateToWorker(worker.username)"
        >{{ worker.link }} <span class="material-symbols-outlined">
open_in_new
</span></a>
        <div>{{ worker.email }}</div>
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
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: scroll;
  gap: 10px;
}

.username{
  font-weight: bold;
  font-size: 20px;
  margin-bottom: 0px;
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
  width: auto;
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
