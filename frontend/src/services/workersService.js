const getWorkersNames = async () => {
    try {
        const response = await fetch(`${process.env.VUE_APP_API_URL}/fetch/workers`);
        const data = await response.json();
        return data.workers.map(worker => worker.username.replace(/ /g, "-").toLowerCase());
    } catch (error) {
        console.error('Error fetching workers:', error);
        return [];
    }
};

export default {
    getWorkersNames
};