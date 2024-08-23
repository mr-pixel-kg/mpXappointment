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
        <a class="worker-link" @click="navigateToWorker(worker.username)">
          {{ worker.link }}
          <span class="material-symbols-outlined">
            open_in_new
          </span>
        </a>
        <div>{{ worker.email }}</div>
        <div>{{ worker.role }}</div>

      </div>
      <a href="" class="trash-bin" @click.prevent="confirmDelete(worker.id)">
        <span class="material-symbols-outlined">
          delete
        </span>
      </a>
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
        return { ...worker, pfp: pfpResponse };
      }));
    } catch (error) {
      console.error('Error fetching workers or profile pictures:', error);
    }
  },
  methods: {
    navigateToWorker(username) {
      const formattedUsername = username.toLowerCase().replace(/ /g, "-");
      this.$router.push(`/${formattedUsername}`);
    },

    async confirmDelete(workerId) {
      const confirmation = confirm("Are you sure you want to delete this worker?");
      if (confirmation) {
        await this.deleteWorker(workerId);
      }
    },
    async deleteWorker(workerId) {
      try {
        const deleteResponse = await fetch(`${process.env.VUE_APP_API_URL}/edit/worker/delete/${workerId}`, {
          method: 'DELETE',
        });

        if (deleteResponse.ok) {
          this.workers = this.workers.filter(worker => worker.id !== workerId);
        } else {
          console.error('Error deleting worker:', deleteResponse.statusText);
        }
      } catch (error) {
        console.error('Error deleting worker:', error);
      }
    }
  }
};
</script>

<style scoped>
.workers-grid {
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow: scroll;
  gap: 10px;
  min-width: max-content;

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
  width: auto;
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
