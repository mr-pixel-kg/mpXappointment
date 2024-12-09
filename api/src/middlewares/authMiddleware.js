const {verify} = require("jsonwebtoken");

exports.adminAuth = async (req, res, next) => {
    let token = req.headers['token'] || req.headers['authorization'];
    if (!token) {
        return res.status(403).json({ message: 'No token provided' });
    }

    verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err || decoded.password !== process.env.ADMIN_PASSWORD || decoded.username !== process.env.ADMIN_USERNAME)  {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        req.user = decoded;
        next();
    });
}


