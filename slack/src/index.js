const cron = require('node-cron');
const slackService = require('./services/slackService');



cron.schedule('* * * * *', async () => {
    try {
        await slackService.checkAndUpdateUserStatuses();
    } catch (error) {
        console.error('Error updating Slack statuses in main:', error);
    }
});

console.log('Scheduled Slack status updates every minute...');

