import axios from "axios";

const importDatabase = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await axios.post(`${process.env.VUE_APP_API_URL}/edit/import`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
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
        });

        return response.data;
    } catch (error) {
        console.error('Error performing factory reset:', error.response ? error.response.data : error.message);
        return {};
    }
};

export default {
    importDatabase,
    factoryReset
};
