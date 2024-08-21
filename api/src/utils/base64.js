const fs = require('fs');

exports.base64_encoder = (file) =>{
    var bitmap = fs.readFileSync(file);
    return new Buffer(bitmap).toString('base64');
}
