const logger = require("../utils/logger");
const requiredEnvVars = [
    'BASE_URL',
    'API_URL',
    'API_PORT',
    'LOG_LEVEL',
    'EMAIL',
    'PASSWORD',
    'URL',
    'BREVO_API_KEY',
    'BREVO_EMAIL',
    'BREVO_SENDER_NAME',
    'ADMIN_USERNAME',
    'ADMIN_PASSWORD',
    'JWT_SECRET'
];

const optionalEnvVars = [
    'PULL_POLICY',
    'TZ',
    'FRONTEND_PORT',
    'DNS_SERVER',
    'SENTRY_DSN',
    'SLACK_PORT',
    'CLIENT_ID',
    'CLIENT_SECRET',
    'REDIRECT_URI',
    'VUE_APP_SLACK_API'
];

function validateEnv() {
    const missingVars = [];
    const invalidVars = [];

    requiredEnvVars.forEach((envVar) => {
        const value = process.env[envVar];

        if (!value) {
            missingVars.push(envVar);
        } else {
            validateVar(envVar, value, invalidVars);
        }
    });

    optionalEnvVars.forEach((envVar) => {
        const value = process.env[envVar];

        if (!value) {
            logger.custom("yellow", "ENV", `Optional environment variable ${envVar} is missing.`);
        } else {
            validateVar(envVar, value, invalidVars);
        }
    });

    if (missingVars.length > 0) {
        logger.error('Missing required environment variables:', missingVars.join(', '));
        process.exit(1);
    }

    if (invalidVars.length > 0) {
        logger.error('Invalid environment variables:', invalidVars.join(', '));
        process.exit(1);
    }
}

function validateVar(envVar, value, invalidVars) {
    switch (envVar) {
        case 'API_PORT':
        case 'SLACK_PORT':
        case 'FRONTEND_PORT':
            if (isNaN(value)) {
                invalidVars.push(`${envVar} should be a valid number`);
            }
            break;
        case 'LOG_LEVEL':
            if (!['normal', 'debug', 'silent'].includes(value)) {
                invalidVars.push(`${envVar} should be one of 'normal', 'debug', or 'silent'`);
            }
            break;
        case 'EMAIL':
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                invalidVars.push(`${envVar} should be a valid email address`);
            }
            break;
        case 'URL':
            try {
                new URL(value);
            } catch (_) {
                invalidVars.push(`${envVar} should be a valid URL`);
            }
            break;
        case 'TZ':
            if (!/^[A-Za-z_]+\/[A-Za-z_]+$/.test(value)) {
                invalidVars.push(`${envVar} should be a valid timezone (e.g., 'Europe/Berlin')`);
            }
            break;
        case 'REDIRECT_URI':
            try {
                new URL(value);
            } catch (_) {
                invalidVars.push(`${envVar} should be a valid redirect URI`);
            }
            break;
    }
}

validateEnv();
