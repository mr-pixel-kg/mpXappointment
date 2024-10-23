const logger = require("../utils/logger");

const requiredSlackEnvVars = [
    'SLACK_PORT',
    'CLIENT_ID',
    'CLIENT_SECRET',
    'REDIRECT_URI'
];

const optionalSlackEnvVars = [
];

function validateSlackEnv() {
    const invalidVars = [];

    requiredSlackEnvVars.forEach((envVar) => {
        const value = process.env[envVar];

        if (!value) {
            logger.custom("red", "ENV", `Required Slack environment variable ${envVar} is missing.`);
            logger.custom("red", "EXIT", "Slack exited")
            process.exit(1);
        } else {
            validateSlackVar(envVar, value, invalidVars);
        }
    });

    optionalSlackEnvVars.forEach((envVar) => {
        const value = process.env[envVar];

        if (!value) {
            logger.custom("yellow", "ENV", `Optional environment variable ${envVar} is missing.`);
        } else {
            validateSlackVar(envVar, value, invalidVars);
        }
    });

    if (invalidVars.length > 0) {
        logger.error('Invalid Slack environment variables:', invalidVars.join(', '));
        process.exit(1);
    }
}

function validateSlackVar(envVar, value, invalidVars) {
    switch (envVar) {
        case 'SLACK_PORT':
            if (isNaN(value) || value < 1 || value > 65535) {
                invalidVars.push(`${envVar} should be a valid port number between 1 and 65535`);
            }
            break;
        case 'CLIENT_ID':
            if (!/^\d+\.\d+$/.test(value)) {
                invalidVars.push(`${envVar} should be a valid Slack Client ID`);
            }
            break;
        case 'CLIENT_SECRET':
            if (value.length < 32) {
                invalidVars.push(`${envVar} should be a valid Slack Client Secret of at least 32 characters`);
            }
            break;
        case 'REDIRECT_URI':
            try {
                new URL(value);
            } catch (_) {
                invalidVars.push(`${envVar} should be a valid URL`);
            }
            break;
    }
}

validateSlackEnv();
