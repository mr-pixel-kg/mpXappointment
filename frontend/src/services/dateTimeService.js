const getConfigs = async () => {
    try {
        const response = await fetch(`${process.env.VUE_APP_API_URL}/config/list`);
        const data = await response.json();

        return data.reduce((c, item) => {
            c[item.key] = item.value;
            return c;
        }, {});
    } catch (error) {
        console.error('Error fetching configs:', error);
        return {};
    }
};

export default {
    getConfigs
};
