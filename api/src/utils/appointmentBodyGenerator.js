const escapeHtml = require('escape-html');

/**
 *
 * @param {Object} data
 * @returns {string}
 */
function generateEmailBody(data) {
    let infoSections = '';

    for (const [key, value] of Object.entries(data)) {
        infoSections += `<p><strong>${key}:</strong><br>${escapeHtml(value)}</p>`;
    }

    const htmlBody = `
        <html>
        <head>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    line-height: 1.6;
                    margin: 20px;
                    padding: 20px;
                    color: #333;
                }
                h2 {
                    color: #007BFF;
                }
                p {
                    margin: 0 0 10px;
                }
                .info {
                    background-color: #f9f9f9;
                    padding: 10px;
                    border-radius: 5px;
                    border: 1px solid #ddd;
                }
            </style>
        </head>
        <body>
            <h2>Meeting Details</h2>
            <div class="info">
                ${infoSections}
            </div>
            <p>Created by mpXappointment</p>
        </body>
        </html>
    `;

    return escapeHtml(htmlBody);
}

module.exports = generateEmailBody;
