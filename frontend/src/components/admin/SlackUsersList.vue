<template>
  <div class="status-list">
    <h1>User Statuses</h1>
    <table>
      <thead>
      <tr>
        <th>User ID</th>
        <th>Username</th>
        <th>Email</th>
        <th>In Meeting</th>
        <th>Current Status Text</th>
        <th>Current Status Emoji</th>
      </tr>
      </thead>
      <tbody>
      <tr v-for="status in statuses" :key="status.userId">
        <td>{{ status.userId }}</td>
        <td>{{ status.username }}</td>
        <td>{{ status.email }}</td>
        <td>{{ status.inMeeting ? 'Yes' : 'No' }}</td>
        <td>{{ status.currentStatusText || 'No Status' }}</td>
        <td>{{ status.currentStatusEmoji || 'None' }}</td>
      </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
import slackService from '@/services/slackService';

export default {
  data() {
    return {
      statuses: [],
      loading: true,
      error: null,
    };
  },
  async created() {
    try {
      this.statuses = await slackService.fetchStatuses();
    } catch (error) {
      this.error = 'Failed to load user statuses.';
    } finally {
      this.loading = false;
    }
  },
};
</script>

<style scoped>
.status-list {
  padding: 20px;
  max-width: 800px;
  margin: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  border: 1px solid #ddd;
  padding: 8px;
}

th {
  background-color: #f4f4f4;
  text-align: left;
}

td {
  text-align: center;
}
</style>
