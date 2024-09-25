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
        <th>Current Status</th>
      </tr>
      </thead>
      <tbody>
      <tr v-for="status in statuses" :key="status.userId">
        <td>{{ status.userId }}</td>
        <td>{{ status.username }}</td>
        <td>{{ status.email }}</td>
        <td :class="status.inMeeting ? 'in-meeting' : 'not-in-meeting'">
          {{ status.inMeeting ? 'Yes' : 'No' }}
        </td>
        <td>{{ convertEmoji(status.currentStatusEmoji || '') }} {{ status.currentStatusText || 'No Status' }}</td>
      </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
import EmojiConvertor from 'emoji-js';
import slackService from '@/services/slackService';

export default {
  data() {
    return {
      statuses: [],
      loading: true,
      error: null,
      emojiConvertor: null,
      intervalId: null,
    };
  },
  methods: {
    convertEmoji(emojiText) {
      return this.emojiConvertor.replace_colons(emojiText);
    },
    async fetchStatuses() {
      try {
        this.statuses = await slackService.fetchStatuses();
      } catch (error) {
        this.error = 'Failed to load user statuses.';
      }
    },
  },
  async created() {
    this.emojiConvertor = new EmojiConvertor();
    await this.fetchStatuses();
  },
  mounted() {
    this.intervalId = setInterval(this.fetchStatuses, 5000);
  },
  beforeUnmount() {
    clearInterval(this.intervalId);
  },
};
</script>

<style scoped>
.status-list {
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
  text-align: left;
}

.in-meeting {
  background-color: green;
  color: white;
}

.not-in-meeting {
  background-color: red;
  color: white;
}
</style>
