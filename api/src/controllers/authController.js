const jwt = require('jsonwebtoken');
exports.login = (req, res) => {
    const { username, password } = req.body;

    if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
        const token = jwt.sign({ username, password }, process.env.JWT_SECRET, { expiresIn: '1h' });

        return res.status(200).json({ token });
    } else {
        return res.status(401).json({ message: 'Invalid credentials' });
    }
};

exports.check = (req, res) => {
    res.status(200).json({message: "token is valid"})
}