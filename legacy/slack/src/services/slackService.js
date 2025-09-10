const axios = require('axios');
const logger = require('../utils/logger');
const fetchSlackUserEmail = async (token, userId) => {
    try {
        const response = await axios.get('https://slack.com/api/users.info', {
            params: { user: userId },
            headers: { Authorization: `Bearer ${token}` }
        });
        return response.data.ok ? response.data.user.profile.email : null;
    } catch (error) {
        logger.error('Error fetching Slack user email: ' + error);
        return null;
    }
};

const fetchSlackUserId = async (token, userId) => {
    try {
        const response = await axios.get('https://slack.com/api/users.info', {
            params: { user: userId },
            headers: { Authorization: `Bearer ${token}` }
        });
        return response.data.ok ? response.data.user.profile : null;
    } catch (error) {
        logger.error('Error fetching Slack user email: ' + error);
        return null;
    }
}

const fetchCurrentSlackStatus = async (token) => {
    try {
        const response = await axios.get('https://slack.com/api/users.profile.get', {
            headers: { Authorization: `Bearer ${token}` }
        });
        return response.data.ok ? {
            statusText: response.data.profile.status_text,
            statusEmoji: response.data.profile.status_emoji,
        } : { statusText: '', statusEmoji: '' };
    } catch (error) {
        logger.error('Error fetching Slack user status: ' + error);
        return { statusText: '', statusEmoji: '' };
    }
};

const updateStatus = async (userId, token, statusText, statusEmoji) => {
    try {
        await axios.post('https://slack.com/api/users.profile.set', {
            profile: { status_text: statusText, status_emoji: statusEmoji }
        }, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
    } catch (error) {
        logger.error(`Error updating status for user ${userId}:`, error);
    }
};

module.exports = {
    fetchSlackUserEmail,
    fetchCurrentSlackStatus,
    fetchSlackUserId,
    updateStatus,
};
