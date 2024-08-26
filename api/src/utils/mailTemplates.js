const { google, outlook, office365, yahoo, ics } = require("calendar-link");

const appointmentSummaryTemplate = (name, appointmentDate, duration, token, workerEmail) => {
    const formattedDateGerman = appointmentDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const formattedTimeGerman = appointmentDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    const startDate = appointmentDate.toISOString();
    const endDate = new Date(appointmentDate.getTime() + duration * 60000).toISOString();

    const event = {
        title: "Termin bei Mr. Pixel KG",
        description: "Test",
        start: startDate,
        end: endDate,
        timezone: "Europe/Berlin"
    };

    const googleLink = google(event);
    const outlookLink = outlook(event);
    const office365Link = office365(event);
    const yahooLink = yahoo(event);
    const icsLink = ics(event);

    // Create the cancellation URL
    const cancelUrl = `${process.env.BASE_URL}/cancel?token=${token}&workerEmail=${workerEmail}`;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Summary</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; }
        .header { text-align: center; padding-bottom: 20px; }
        .content { margin: 20px 0; }
        .content p { margin: 10px 0; }
        .footer { text-align: center; font-size: 0.8em; color: #888; margin-top: 20px; }
        .highlight { background-color: #f0f8ff; padding: 10px; border-radius: 5px; }
        .calendar-links a { display: flex; align-items: center; margin: 5px 0; text-decoration: none; color: #333; }
        .calendar-links a i { margin-right: 10px; }
        .button { display: inline-block; padding: 10px 20px; font-size: 16px; color: #fff; background-color: #007bff; border-radius: 5px; text-decoration: none; text-align: center; }
        .button:hover { background-color: #0056b3; }
        .button-container { text-align: center; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Termin Übersicht</h1>
        </div>
        <div class="content">
            <p>Hallo ${name},</p>
            <p>Sie haben einen Termin vereinbart bei der Mr. Pixel KG, hier sind nochmal alle Infos:</p>
            
            <div class="highlight">
                <p><strong>Datum:</strong> ${formattedDateGerman}</p>
                <p><strong>Uhrzeit:</strong> ${formattedTimeGerman} Uhr</p>
                <p><strong>Dauer:</strong> ${duration} min</p>
            </div>
            
            <!-- Centered Button Container -->
            <div class="button-container">
                <a href="${cancelUrl}" class="button">Termin stornieren</a>
            </div>
            
            <div class="calendar-links">
                <p><strong>Kalender hinzufügen:</strong></p>
                <a href="${googleLink}" target="_blank"><i class="fab fa-google"></i> Google Kalender</a>
                <a href="${outlookLink}" target="_blank"><i class="fab fa-microsoft"></i> Outlook Kalender</a>
                <a href="${office365Link}" target="_blank"><i class="fab fa-microsoft"></i> Office 365 Kalender</a>
                <a href="${yahooLink}" target="_blank"><i class="fab fa-yahoo"></i> Yahoo Kalender</a>
                <a href="${icsLink}" target="_blank"><i class="fas fa-calendar-alt"></i> ICS Datei</a>
            </div>

            <p>Falls noch Fragen bestehen, kontaktieren Sie uns: info@mr-pixel.de.</p>
        </div>
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} mpXappointment. All rights reserved.</p>
        </div>
    </div>
</body>
</html>

    `;
};

module.exports = { appointmentSummaryTemplate };
