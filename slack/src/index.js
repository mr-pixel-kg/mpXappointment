const cron = require('node-cron');
const slackService = require('./services/slackService');

cron.schedule('* * * * *', async () => {
    try {
        await slackService.checkAndUpdateUserStatuses();
        console.log('Slack status update process completed...');
    } catch (error) {
        console.error('Error updating Slack statuses:', error);
    }
});

console.log('Scheduled Slack status updates every minute...');
