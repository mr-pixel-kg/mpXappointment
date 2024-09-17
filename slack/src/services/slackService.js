const { WebClient } = require('@slack/web-api');

const token = process.env.SLACK_API_KEY;
const client = new WebClient(token);

let usersStore = {};

async function fetchAndSaveUsers() {
    try {
        const result = await client.users.list();
        saveUsers(result.members);
    } catch (error) {
        console.error('Error fetching users:', error);
    }
}

function saveUsers(usersArray) {
    usersArray.forEach(user => {
        const userId = user.id;
        usersStore[userId] = user;
        console.log(user);
    });
}

module.exports = {
    fetchAndSaveUsers,
    usersStore
};
