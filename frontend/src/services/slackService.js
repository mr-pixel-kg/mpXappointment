import axios from 'axios';
import Cookies from 'js-cookie';

export const fetchStatuses = async () => {
    try {
        const token = Cookies.get('token');

        const response = await axios.get(`${process.env.VUE_APP_SLACK_API}/statuses`, {
            headers: {
                Authorization: `${token}`,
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
        const token = Cookies.get('token');

        const response = await axios.delete(`${process.env.VUE_APP_SLACK_API}/${userId}`, {
            headers: {
                Authorization: `${token}`,
            },
        });

        return response.data;
    } catch (error) {
        console.error('Error deleting user', error);
        throw error;
    }
};



export default {
    fetchStatuses,
    revokeUser
};
