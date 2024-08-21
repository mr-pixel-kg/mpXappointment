const axios = require('axios');
const FormData = require('form-data');

exports.getWorkersNames = async () => {
    try {
        let data = new FormData();
        data.append('username', process.env.VUE_APP_USERNAME);
        data.append('password', process.env.VUE_APP_PASSWORD);

        let config = {
            method: 'get',
            maxBodyLength: Infinity,
            url: `${process.env.VUE_APP_API_URL}/fetch/workers`,
            data: data
        };

        const response = await axios.request(config);
        return JSON.stringify(response.data);
    } catch (error) {
        console.error(error);
        return null;
    }
};
