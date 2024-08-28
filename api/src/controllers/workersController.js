const workerService = require('../database/workerService');

// Get all workers
exports.getWorkers = async (req, res) => {
    try {
        const workers = await workerService.getAllWorkers();
        res.json({ workers });
    } catch (error) {
        console.error('Error retrieving workers:', error.message);
        res.status(500).json({ error: 'Error retrieving workers', details: error.message });
    }
};

// Get worker profile picture
exports.getWorkerPfp = async (req, res) => {
    const { id } = req.params;

    if (!id) {
        return res.status(400).json({ error: 'ID is required' });
    }

    try {
        const pfp = await workerService.getPfp(id);

        if (!pfp) {
            return res.status(404).json({ error: 'Profile picture not found' });
        }

        res.set('Content-Type', 'image/jpeg');
        res.send(pfp);
    } catch (error) {
        console.error('Error retrieving profile picture:', error.message);
        res.status(500).json({ error: 'Error retrieving profile picture', details: error.message });
    }
};




// Get worker by link
exports.getWorkerByLink = async (req, res) => {
    const { link } = req.params;

    if (!link) {
        return res.status(400).json({ error: 'Link is required' });
    }

    try {
        const worker = await workerService.getByLink(link);

        if (!worker) {
            return res.status(404).json({ error: 'Worker not found' });
        }

        res.json({ worker });
    } catch (error) {
        console.error('Error retrieving worker by link:', error.message);
        res.status(500).json({ error: 'Error retrieving worker by link', details: error.message });
    }
};
