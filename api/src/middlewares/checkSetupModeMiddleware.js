function checkSetupModeMiddleware(req, res, next) {
    if (process.env.SETUP_MODE === 'true') {
        next();
    } else {
        res.status(403).json({ message: 'Setup mode is not enabled' });
    }
}

module.exports = checkSetupModeMiddleware;
