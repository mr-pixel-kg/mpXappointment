import axios from "axios";
import authService from "./authService";
const getConfigs = async () => {
    try {
        const response = await axios.get(`${process.env.VUE_APP_API_URL}/config/list`);
        const data = response.data;

        return data.reduce((configs, item) => {
            configs[item.key] = item.value;
            return configs;
        }, {});
    } catch (error) {
        console.error('Error fetching configs:', error);
        return {};
    }
};

const saveConfigs = async (configs) => {
    try {
        await axios.post(`${process.env.VUE_APP_API_URL}/edit/config`, { configs},{
            headers: {
            Authorization: `${authService.getToken()}`,
        },});
    } catch (error) {
        console.error('Error saving configs:', error);
        throw error;
    }
};


export default {
    getConfigs,
    saveConfigs,
};