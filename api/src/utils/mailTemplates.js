
const appointmentSummaryTemplate = (name, appointmentDate, duration) => {
    const formattedDateGerman = appointmentDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const formattedTimeGerman = appointmentDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    

return`

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Summary</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; }
        .header { text-align: center; padding-bottom: 20px; }
        .content { margin: 20px 0; }
        .content p { margin: 10px 0; }
        .footer { text-align: center; font-size: 0.8em; color: #888; margin-top: 20px; }
        .highlight { background-color: #f0f8ff; padding: 10px; border-radius: 5px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Termin Übersicht</h1>
        </div>
        <div class="content">
            <p>Hallo ${name},</p>
            <p>Sie haben einen termin vereinbart bei der Mr. Pixel KG, hier sind nochmal alle infos:</p>
            
            <div class="highlight">
                <p><strong>Datum:</strong> ${formattedDateGerman}</p>
                <p><strong>Uhrzeit:</strong> ${formattedTimeGerman} Uhr</p>
                <p><strong>Dauer:</strong> ${duration} min</p>
            </div>

            <p>Falls noch fragen bestehen, kontaktieren sie uns: info@mr-pixel.de.</p>
        </div>
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} mpXappointment. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
`};

module.exports = { appointmentSummaryTemplate };