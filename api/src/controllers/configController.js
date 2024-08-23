const sqliteService = require("../services/sqliteService");


exports.updateConfigs = async (req, res) => {
    try {
        const { configs } = req.body;

        if (!Array.isArray(configs) || configs.length === 0) {
            return res.status(400).json({ error: 'No configurations provided' });
        }

        for (const config of configs) {
            if (!config.key || config.value === undefined) {
                return res.status(400).json({ error: 'Each configuration must have a key and value' });
            }
        }

        sqliteService.setConfigs(configs, (err) => {
            if (err) {
                return res.status(400).json({ error: 'Failed to update configurations', details: err });
            } else {
                res.json({ message: 'Configurations updated successfully' });
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};


exports.getConfig = async (req, res) => {
    try {
        const { key } = req.params;

        if (!key) {
            return res.status(400).json({ error: 'Config key is required' });
        }

        sqliteService.getConfig(key, (err, value) => {
            if (err) {
                return res.status(400).json({ error: 'Configuration not found' });
            } else {
                const convertedValue = value === 1 ? true : value === 0 ? false : value;
                res.json({ key, value: convertedValue });
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};


exports.deleteConfig = async (req, res) => {
    try {
        const { key } = req.params;

        if (!key) {
            return res.status(400).json({ error: 'Config key is required' });
        }

        sqliteService.deleteConfig(key, (err) => {
            if (err) {
                return res.status(400).json({ error: 'Failed to delete configuration' });
            } else {
                res.json({ message: 'Configuration deleted successfully' });
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};

exports.listConfigs = async (req, res) => {
    try {
        sqliteService.listConfigs((err, configs) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to retrieve configurations' });
            } else {
                const convertedConfigs = configs.map(config => ({
                    key: config.key,
                    value: config.value === "1" ? true : config.value === "0" ? false : config.value
                }));
                convertedConfigs.push({"key": "setup_mode", "value": process.env.SETUP_MODE})
                res.json(convertedConfigs);
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};
