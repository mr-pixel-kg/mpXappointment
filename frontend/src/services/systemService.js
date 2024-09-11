import axios from "axios";
import authService from "@/services/authService";

const importDatabase = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await axios.post(`${process.env.VUE_APP_API_URL}/edit/import`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
                Authorization: `${authService.getToken()}`,
            }
        });

        return response.data;
    } catch (error) {
        console.error('Error importing database:', error.response ? error.response.data : error.message);
        return {};
    }
};

const factoryReset = async ({ deleteWorkers, deleteSettings }) => {
    console.log(deleteSettings);
    try {
        const response = await axios.post(`${process.env.VUE_APP_API_URL}/edit/reset`, {
            deleteWorkers,
            deleteSettings
        }, {
            headers: {
                Authorization: `${authService.getToken()}`,
            }
        });

        return response.data;
    } catch (error) {
        console.error('Error performing factory reset:', error.response ? error.response.data : error.message);
        return {};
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
const exportDatabase = async () => {
    try {
        const response = await axios.get(`${process.env.VUE_APP_API_URL}/edit/export`, {
            responseType: 'blob',

            headers: {
                Authorization: `${authService.getToken()}`,
            }
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `mpXappointment-${formatDate()}.db`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    } catch (error) {
        console.error('Error exporting database:', error.response ? error.response.data : error.message);
    }
};



export default {
    importDatabase,
    factoryReset,
    exportDatabase,
};
