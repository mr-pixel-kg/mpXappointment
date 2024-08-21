const sqliteService = require('../services/sqliteService');

exports.getWorkers = (req, res) => {
    try {
        sqliteService.getAllWorkers((err, workers) => {
            if (err) {
                return res.status(500).json({ error: 'Error retrieving workers' });
            } else {
                res.json({
                    workers: workers,
                });
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};


exports.getWorkerPfp = (req, res) => {
    const id  = req.params.id;
    console.log(id);
    if (!id ) {
        return res.status(400).json({ error: 'ID is required' });
    }

    res.set('Content-Type', 'image/jpeg');

    sqliteService.getPfp(id, (err, pfp) => {
        if (err) {
            return res.status(500).json({ error: 'Error retrieving profile picture' });
        } else if (!pfp) {
            return res.status(404).json({ error: 'Profile picture not found' });
        } else {
            res.send(pfp);
        }
    });
};

exports.getWorkerByLink = (req, res) => {
    const link = req.params.link;

    if (!link) {
        return res.status(400).json({ error: 'Link is required' });
    }

    sqliteService.getByLink(link, (err, worker) => {
        if (err) {
            return res.status(500).json({ error: 'Error retrieving worker by link' });
        } else if (!worker) {
            return res.status(404).json({ error: 'Worker not found' });
        } else {
            res.json({ worker });
        }
    });
};
