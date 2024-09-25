import axios from 'axios';
import authService from "@/services/authService";

export const fetchStatuses = async () => {
    try {

        const response = await axios.get(`${process.env.VUE_APP_SLACK_API}/statuses`, {
            headers: {
                Authorization: `${authService.getToken()}`,
            },
        });

        return response.data;
    } catch (error) {
        console.error('Error fetching user statuses:', error);
        throw error;
    }
};

export const revokeUser = async (userId) => {
    try {

        const response = await axios.delete(`${process.env.VUE_APP_SLACK_API}/${userId}`, {
            headers: {
                Authorization: `${authService.getToken()}`,
            },
        });
        return response.data;
    } catch (error) {
        console.error('Error deleting user', error);
        throw error;
    }
};




const importSlackDatabase = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await axios.post(`${process.env.VUE_APP_SLACK_API}/import`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
                Authorization: `${authService.getToken()}`,
            }
        });

        return response.data;
    } catch (error) {
        console.error('Error importing Slack database:', error.response ? error.response.data : error.message);
        return {};
    }
};

const factoryResetSlackDatabase = async ({ deleteTokens }) => {
    try {
        const response = await axios.delete(`${process.env.VUE_APP_SLACK_API}/reset`, {
            data: {
                deleteTokens,
            },
            headers: {
                Authorization: `${authService.getToken()}`,
            }
        });

        return response.data;
    } catch (error) {
        console.error('Error performing factory reset on Slack database:', error.response ? error.response.data : error.message);
        return {};
    }
};

const exportSlackDatabase = async () => {
    try {
        const response = await axios.get(`${process.env.VUE_APP_SLACK_API}/export`, {
            responseType: 'blob',
            headers: {
                Authorization: `${authService.getToken()}`,
            }
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `SlackDatabase-${formatDate()}.db`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    } catch (error) {
        console.error('Error exporting Slack database:', error.response ? error.response.data : error.message);
    }
};

function formatDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const minute = String(now.getMinutes()).padStart(2, '0');
    return `${year}_${month}_${day}_${hour}-${minute}`;
}





export default {
    fetchStatuses,
    revokeUser,
    importSlackDatabase,
    factoryResetSlackDatabase,
    exportSlackDatabase,
};
