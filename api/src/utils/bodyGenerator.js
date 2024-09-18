const escapeHtml = require('escape-html');


exports.generateAppointmentBody = (data, token, worker_email) => {
    let infoSections = '';
    const cancelUrl = `${process.env.BASE_URL}/cancel?token=${token}&workerEmail=${worker_email}`;

    for (const [key, value] of Object.entries(data)) {
        infoSections += `
            <tr>
                <td style="padding: 5px 8px; border-bottom: 1px solid #ddd;"><strong>${escapeHtml(key)}:</strong></td>
                <td style="padding: 5px 8px; border-bottom: 1px solid #ddd;">${escapeHtml(value)}</td>
            </tr>`;
    }


    const htmlBody = `
        <html>
        <head>
            <style>
                body, p, h2 {
                    margin: 0;
                    padding: 0;
                }
                body {
                    font-family: Arial, sans-serif;
                    font-size: 16px;
                    line-height: 1.6;
                    margin: 0;
                    padding: 0;
                    color: #333;
                    background-color: #f4f4f4;
                }
                .container {
                    width: 100%;
                    max-width: 600px;
                    margin: 20px auto;
                    padding: 20px;
                    background-color: #ffffff;
                    border-radius: 8px;
                    box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
                }
                h2 {
                    color: #007BFF;
                    font-size: 24px;
                    margin-bottom: 20px;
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
                .info table {
                    width: 100%;
                    border-collapse: collapse;
                }
                .info td {
                    vertical-align: top;
                    padding: 5px 8px;
                }
                .footer {
                    margin-top: 20px;
                    text-align: center;
                    font-size: 14px;
                    color: #777;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h2>Meeting Details</h2>
                <div class="info">
                    <table>
                        ${infoSections}
                    </table>
                </div>
                <div class="button-container" style="text-align: center;margin: 20px 0;">
                    <a href="${cancelUrl}">Termin stornieren</a>
                </div>
            
                <div class="footer">
                    <p>Created by mpXappointment</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return escapeHtml(htmlBody);
}

