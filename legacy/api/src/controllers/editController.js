const workerService = require('../database/workerService');
const base64 = require('../utils/base64');
const configService = require("../database/configService");
const logger = require("../utils/logger");

exports.createWorker = async (req, res) => {
    try {
        const { file } = req;
        const { link, username, email, role } = req.body;

        // Check if all required fields are present
        if (!username || !email || !file || !link || !role) {
            return res.status(400).json({ error: 'Required fields are missing' });
        }

        // Encode profile picture
        let pfp_base;
        try {
            pfp_base = await base64.encoder(file.buffer);
        } catch (encodingError) {
            return res.status(400).json({ error: 'Failed to encode profile picture', details: encodingError.message });
        }

        if (!pfp_base) {
            return res.status(400).json({ error: 'Profile picture encoding returned null or undefined' });
        }

        // Add worker to database
        try {
            const lastID = await workerService.addWorker(link, username, email, pfp_base, role);
            res.status(201).json({ message: 'Successfully created worker', workerId: lastID });
        } catch (err) {
            if (err.message.includes('Email already exists')) {
                return res.status(400).json({ error: 'Email already exists. Please use a different email.' });
            }
            if (err.message.includes('Link already exists')) {
                return res.status(400).json({ error: 'Link already exists. Please use a different link.' });
            }
            return res.status(500).json({ error: 'Failed to add worker', details: err.message });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};

exports.deleteWorker = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({ error: 'Worker ID is required' });
        }

        // Delete worker from database
        try {
            await workerService.deleteWorker(id);
            res.status(200).json({ message: 'Successfully deleted worker' });
        } catch (err) {
            return res.status(404).json({ error: 'Worker not found or failed to delete' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};


exports.updateConfigs = async (req, res) => {
    const { configs } = req.body;

    if (!Array.isArray(configs) || configs.length === 0) {
        return res.status(400).json({ error: 'No configurations provided' });
    }

    for (const config of configs) {
        if (!config.key || config.value === undefined) {
            return res.status(400).json({ error: 'Each configuration must have a key and value' });
        }
    }

    try {
        await configService.setConfigs(configs);
        res.json({ message: 'Configurations updated successfully' });
    } catch (err) {
        res.status(400).json({ error: 'Failed to update configurations', details: err.message });
    }
};

// not used
exports.deleteConfig = async (req, res) => {
    const { key } = req.params;

    if (!key) {
        return res.status(400).json({ error: 'Config key is required' });
    }

    try {
        await configService.deleteConfig(key);
        res.json({ message: 'Configuration deleted successfully' });
    } catch (err) {
        res.status(400).json({ error: 'Failed to delete configuration', details: err.message });
    }
};

exports.editWorker = async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    const { file } = req;
    let pfp_base;
    if (file) {
        try {
            pfp_base = await base64.encoder(file.buffer);
        } catch (encodingError) {
            return res.status(400).json({ error: 'Failed to encode profile picture', details: encodingError.message });
        }

        if (!pfp_base) {
            return res.status(400).json({ error: 'Profile picture encoding returned null or undefined' });
        }
    }

    if (!id) {
        return res.status(400).json({ error: 'ID is required' });
    }

    try {
        await workerService.editWorker(id, updateData, pfp_base);
        res.json({ message: 'Worker updated successfully' });
    } catch (error) {
        logger.error('Error editing worker:', error.message);
        res.status(500).json({ error: 'Error editing worker', details: error.message });
    }
};