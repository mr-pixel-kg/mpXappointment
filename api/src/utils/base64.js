const sharp = require('sharp');
exports.encoder = (file) => {

    return sharp(file).jpeg().toBuffer();

}