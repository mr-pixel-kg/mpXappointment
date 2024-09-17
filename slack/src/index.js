const slackService = require('./services/slackService');

(async () => {
    await slackService.fetchAndSaveUsers();

    console.log('All Users:', slackService.usersStore);
})();
