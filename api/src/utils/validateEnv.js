const requiredEnvVars = [
    'BASE_URL',
    'API_URL',
    'API_PORT',
    'LOG_LEVEL',
    'SETUP_MODE',
    'EMAIL',
    'PASSWORD',
    'URL',
];

function validateEnv() {
    const missingVars = [];
    const invalidVars = [];

    requiredEnvVars.forEach((envVar) => {
        if (!process.env[envVar]) {
            missingVars.push(envVar);
        } else {
            switch (envVar) {
                case 'API_PORT':
                    if (isNaN(process.env[envVar])) {
                        invalidVars.push(`${envVar} should be a number`);
                    }
                    break;
                case 'LOG_LEVEL':
                    if (!['normal', 'debug', 'silent'].includes(process.env[envVar])) {
                        invalidVars.push(`${envVar} should be one of 'normal', 'debug', or 'silent'`);
                    }
                    break;
                case 'EMAIL':
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env[envVar])) {
                        invalidVars.push(`${envVar} should be a valid email address`);
                    }
                    break;
                case 'URL':
                    try {
                        new URL(process.env[envVar]);
                    } catch (_) {
                        invalidVars.push(`${envVar} should be a valid URL`);
                    }
                    break;
                case 'SETUP_MODE':
                    if (process.env[envVar] !== 'true' && process.env[envVar] !== 'false') {
                        invalidVars.push(`${envVar} should be either 'true' or 'false'`);
                    }
                    break;
            }
        }
    });

    if (missingVars.length > 0) {
        console.error('Missing environment variables:', missingVars.join(', '));
        process.exit(1);
    }

    if (invalidVars.length > 0) {
        console.error('Invalid environment variables:', invalidVars.join(', '));
        process.exit(1);
    }
}

validateEnv();
