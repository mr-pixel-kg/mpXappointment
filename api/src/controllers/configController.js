const configService = require('../database/configService');

const convertValue = (value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    if (Number.isInteger(Number(value))) return parseInt(value);
    if (value.startsWith('[') && value.endsWith(']')) {
        try {
            return JSON.parse(value);
        } catch (err) {
            return value;
        }
    }
    return value;
};

exports.getConfig = async (req, res) => {
    const { key } = req.params;

    if (!key) {
        return res.status(400).json({ error: 'Config key is required' });
    }

    try {
        const value = await configService.getConfig(key);
        const convertedValue = convertValue(value);
        res.json({ key, value: convertedValue });
    } catch (err) {
        res.status(404).json({ error: 'Configuration not found', details: err.message });
    }
};

exports.listConfigs = async (req, res) => {
    try {
        const configs = await configService.listConfigs();
        const convertedConfigs = configs.map(config => ({
            key: config.key,
            value: convertValue(config.value)
        }));



        if (process.env.SETUP_MODE) {
            convertedConfigs.push({ key: 'setup_mode', value: convertValue(process.env.SETUP_MODE) });
        }

        res.json(convertedConfigs);
    } catch (err) {
        res.status(500).json({ error: 'Failed to retrieve configurations', details: err.message });
    }
};
