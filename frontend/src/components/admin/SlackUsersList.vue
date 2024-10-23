<template>
  <div class="status-list">
    <h1>User Statuses</h1>
    <table>
      <thead>
      <tr>
        <th class="borderless"></th>
        <th>User ID</th>
        <th>Username</th>
        <th>Email</th>
        <th>Available</th>
        <th>Current Status</th>
        <th>Actions</th>
      </tr>
      </thead>
      <tbody>
      <tr
          v-for="status in statuses"
          :key="status.userId"
          :class="{ 'warning-row': status.username === 'unknown' }"
      >
        <td v-if="status.username === 'unknown'" class="borderless">⚠️</td>
        <td class="borderless" v-else></td>
        <td>{{ status.userId }}</td>
        <td>{{ status.username }}</td>
        <td>{{ status.email }}</td>
        <td :class="status.inMeeting ? 'not-available' : 'available'">
          {{ status.inMeeting ? 'No' : 'Yes' }}
        </td>
        <td>{{ convertEmoji(status.currentStatusEmoji || '') }} {{ status.currentStatusText || 'No Status' }}</td>
        <td>
          <button @click="confirmDelete(status.userId)">Delete</button>
        </td>
      </tr>
      </tbody>
    </table>
  </div>

  <ConfirmationDialog
      :visible="showConfirmDialog"
      title="Confirm Revoke"
      message="Are you sure you want to revoke the user's authorization for the Slack app? This action will remove their access, requiring them to reinstall the app to regain authorization."
      @confirm="deleteUser(confirmedUserId)"
      @cancel="showConfirmDialog = false"
  />
</template>
<script>
import EmojiConvertor from 'emoji-js';
import slackService from '@/services/slackService';
import { revokeUser } from '@/services/slackService';
import ConfirmationDialog from "@/components/ConfirmModal.vue";

export default {
  components: {ConfirmationDialog},
  data() {
    return {
      showConfirmDialog: false,
      confirmedUserId: null,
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
    confirmDelete(workerId) {
      this.confirmedUserId = workerId;
      this.showConfirmDialog = true;
    },
    async deleteUser(userId) {
      this.confirmedUserId = null;
      this.showConfirmDialog = false;
      if (userId) {
        try {
          await revokeUser(userId);
          this.statuses = this.statuses.filter(status => status.userId !== userId);
        } catch (error) {
          this.error = 'Failed to delete user.';
        }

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

button {
  background-color: red;
  color: white;
  border: none;
  padding: 6px 12px;
  cursor: pointer;
  border-radius: 4px;
}

button:hover {
  background-color: darkred;
}

.available {
  background-color: green;
  color: white;
}

.not-available {
  background-color: red;
  color: white;
}



.warning-row td {
  color: red;
}

.borderless{
  border: none;
  background: none;
}
</style>
