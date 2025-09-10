const { google, outlook, office365, yahoo, ics } = require("calendar-link");

const appointmentSummaryTemplate = (name, appointmentDate, duration, token, worker, type) => {
    const formattedDateGerman = appointmentDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const formattedTimeGerman = appointmentDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    const startDate = appointmentDate.toISOString();
    const endDate = new Date(appointmentDate.getTime() + duration * 60000).toISOString();

    const event = {
        title: "Termin bei mr. pixel KG",
        description: "Sie haben einen Termin bei der mr. pixel KG mit " + worker.username,
        start: startDate,
        end: endDate,
        timezone: "Europe/Berlin"
    };

    const googleLink = google(event);
    const outlookLink = outlook(event);
    const office365Link = office365(event);
    const yahooLink = yahoo(event);
    const icsLink = ics(event);

    const cancelUrl = `${process.env.BASE_URL}/cancel?token=${token}&workerEmail=${worker.email}`;


    return `
<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Summary</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">

    
</head>

<style>
body {
    padding: 20px;
    background-color: #f0f0f0;
}
@media (max-width: 500px) {
body {
    padding: 0;
    background: none;
}
}
</style>

<body style="font-family: Arial, sans-serif;font-size: large;margin: 0;">


    <div class="container" style="max-width: 600px;margin: auto;padding: 20px;border: 1px solid #ddd;background: #fff;border-radius: 0.5em;">
        <div class="header" style="text-align: center; padding-bottom: 10px; padding-top: 10px;">
            <div class="images-header" style="display: flex; justify-content: center; position: relative; margin-left: 10px; margin-right: 10px;">
                <img src="${process.env.API_URL}/fetch/pfp/${worker.id}" alt="${worker.username}" alt="Worker Profile Picture" style="max-width: 90px; min-width: 60px; width: 100%; border-radius: 10px; margin-top: auto; margin-bottom: auto; margin-right: -17px; margin-left: -17px; position: relative; z-index: 5;">
                <img class="logo" src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROksggm87g7dLUI7k-PX4Pcytw6jPXxSxWbw&s" alt="Logo" style="max-width: 150px; width: 100%; min-width: 80px; height: 100%; border-radius: 10px; z-index: 10;">
            </div>
        </div>


        <div class="content" style="margin: 20px 0;">
            <p style="margin: 10px 0;">👋 Hallo <strong>${name}</strong>,</p>
            <p style="margin: 10px 0;">Sie haben einen Termin vereinbart bei der <strong>mr. pixel KG</strong> mit <strong>${worker.username}</strong>, hier sind nochmal alle Infos:</p>
            
            <div class="highlight" style="background-color: #f0f8ff;padding: 10px;border-radius: 5px;padding-left: 20px;">
                <p style="margin: 10px 0;"><strong>Datum:</strong> ${formattedDateGerman}</p>
                <p style="margin: 10px 0;"><strong>Uhrzeit:</strong> ${formattedTimeGerman} Uhr</p>
                <p style="margin: 10px 0;"><strong>Dauer:</strong> ${duration} min</p>
                <p style="margin: 10px 0;"><strong>Typ:</strong> ${type}</p>
            </div>
            
            <div class="button-container" style="text-align: center;margin: 20px 0;">
                <a href="${cancelUrl}" class="button" style="display: inline-block;padding: 10px 20px;font-size: 16px;color: #fff;background-color: #007bff;border-radius: 5px;text-decoration: none;text-align: center;">Termin stornieren</a>
            </div>
            
            <div class="calendar-links">
                <p style="margin: 10px 0;"><strong>Kalender hinzufügen:</strong></p>
                <div><a href="${googleLink}" target="_blank" style="display: flex;align-items: center;margin: 5px 0;text-decoration: none;color: #333;"><i class="fab fa-google" style="-moz-osx-font-smoothing: grayscale;-webkit-font-smoothing: antialiased;font-style: normal;font-variant: normal;line-height: 1;text-rendering: auto;font-family: &quot;Font Awesome 6 Brands&quot;;font-weight: 400;margin-right: 10px;"></i> Google Kalender</a></div>
                <div><a href="${outlookLink}" target="_blank" style="display: flex;align-items: center;margin: 5px 0;text-decoration: none;color: #333;"><i class="fab fa-microsoft" style="-moz-osx-font-smoothing: grayscale;-webkit-font-smoothing: antialiased;font-style: normal;font-variant: normal;line-height: 1;text-rendering: auto;font-family: &quot;Font Awesome 6 Brands&quot;;font-weight: 400;margin-right: 10px;"></i> Outlook Kalender</a></div>
                <div><a href="${office365Link}" target="_blank" style="display: flex;align-items: center;margin: 5px 0;text-decoration: none;color: #333;"><i class="fab fa-microsoft" style="-moz-osx-font-smoothing: grayscale;-webkit-font-smoothing: antialiased;font-style: normal;font-variant: normal;line-height: 1;text-rendering: auto;font-family: &quot;Font Awesome 6 Brands&quot;;font-weight: 400;margin-right: 10px;"></i> Office 365 Kalender</a></div>
                <div><a href="${yahooLink}" target="_blank" style="display: flex;align-items: center;margin: 5px 0;text-decoration: none;color: #333;"><i class="fab fa-yahoo" style="-moz-osx-font-smoothing: grayscale;-webkit-font-smoothing: antialiased;font-style: normal;font-variant: normal;line-height: 1;text-rendering: auto;font-family: &quot;Font Awesome 6 Brands&quot;;font-weight: 400;margin-right: 10px;"></i> Yahoo Kalender</a></div>
                <div><a href="${icsLink}" target="_blank" style="display: flex;align-items: center;margin: 5px 0;text-decoration: none;color: #333;"><i class="fas fa-calendar-alt" style="-moz-osx-font-smoothing: grayscale;-webkit-font-smoothing: antialiased;font-style: normal;font-variant: normal;line-height: 1;text-rendering: auto;font-family: &quot;Font Awesome 6 Free&quot;;font-weight: 900;margin-right: 10px;"></i> ICS Datei</a></div>
            </div>

            <p style="margin: 10px 0;">Falls noch Fragen bestehen, kontaktieren Sie uns: info@mr-pixel.de.</p>
        </div>
        <div class="footer" style="text-align: center;font-size: 0.8em;color: #888;margin-top: 20px;">
            <p>&copy; ${new Date().getFullYear()} mpXappointment. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
};


const appointmentCancellationTemplate = (name, worker, cancelDate) => {
    const formattedDateGerman = cancelDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const formattedTimeGerman = cancelDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    return `
<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Cancellation</title>
    
</head>
<style>
body {
    padding: 20px;
    background-color: #f0f0f0;
}
@media (max-width: 500px) {
body {
    padding: 0;
    background: none;
}
}
</style>
<body style="font-family: Arial, sans-serif;font-size: large;margin: 0;">
    <div class="container" style="max-width: 600px;margin: auto;padding: 20px;border: 1px solid #ddd;background: #fff;border-radius: 0.5em;">
        <div class="header" style="text-align: center;padding-bottom: 10px;padding-top: 10px;">
            <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROksggm87g7dLUI7k-PX4Pcytw6jPXxSxWbw&s" alt="Logo" style="max-width: 150px; width: 100%; min-width: 80px; height: auto; border-radius: 10px;">
        </div>

        <div class="content" style="margin: 20px 0;">
            <p style="margin: 10px 0;">👋 Hallo <strong>${name}</strong>,</p>
            <p style="margin: 10px 0;">Ihr Termin bei der <strong>mr. pixel KG</strong> mit <strong>${worker.username}</strong> wurde erfolgreich storniert. Hier sind die Details:</p>
            
            <div class="highlight" style="background-color: #f0f8ff;padding: 10px;border-radius: 5px;padding-left: 20px;">
                <p style="margin: 10px 0;"><strong>Stornierungsdatum:</strong> ${formattedDateGerman}</p>
                <p style="margin: 10px 0;"><strong>Stornierungsuhrzeit:</strong> ${formattedTimeGerman} Uhr</p>
            </div>
            
            <p style="margin: 10px 0;">Falls Sie Fragen haben oder einen neuen Termin vereinbaren möchten, kontaktieren Sie uns bitte unter: info@mr-pixel.de.</p>
        </div>
        <div class="footer" style="text-align: center;font-size: 0.8em;color: #888;margin-top: 20px;">
            <p>&copy; ${new Date().getFullYear()} mpXappointment. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
};




const appointmentCancellationWorkerTemplate = (name, worker, cancelDate) => {
    const formattedDateGerman = cancelDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const formattedTimeGerman = cancelDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    return `
<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Cancellation</title>
    
</head>
<style>
body {
    padding: 20px;
    background-color: #f0f0f0;
}
@media (max-width: 500px) {
body {
    padding: 0;
    background: none;
}
}
</style>
<body style="font-family: Arial, sans-serif;font-size: large;margin: 0;">
    <div class="container" style="max-width: 600px;margin: auto;padding: 20px;border: 1px solid #ddd;background: #fff;border-radius: 0.5em;">
        <div class="header" style="text-align: center;padding-bottom: 10px;padding-top: 10px;">
            <img src="https://i.ibb.co/VmRYQD3/mpxappointment-logo2-1.jpg" alt="Logo" style="max-width: 150px; width: 100%; min-width: 80px; height: auto; border-radius: 10px;">
        </div>

        <div class="content" style="margin: 20px 0;">
            <p style="margin: 10px 0;">👋 Hey <strong>${worker.username}</strong>,</p>
            <p style="margin: 10px 0;">Dein Termin mit <strong>${name}</strong> wurde erfolgreich storniert. Hier sind die Details:</p>
            
            <div class="highlight" style="background-color: #f0f8ff;padding: 10px;border-radius: 5px;padding-left: 20px;">
                <p style="margin: 10px 0;"><strong>Kunde:</strong> ${name}</p>
                <p style="margin: 10px 0;"><strong>Stornierungsdatum:</strong> ${formattedDateGerman}</p>
                <p style="margin: 10px 0;"><strong>Stornierungsuhrzeit:</strong> ${formattedTimeGerman} Uhr</p>
            </div>
                    </div>
        <div class="footer" style="text-align: center;font-size: 0.8em;color: #888;margin-top: 20px;">
            <p>&copy; ${new Date().getFullYear()} mpXappointment. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
};


const appointmentSummaryWorkerTemplate = (name, appointmentDate, duration, token, worker, additionalInfo, type) => {
    const formattedDateGerman = appointmentDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const formattedTimeGerman = appointmentDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    let additionalInfoElement


    const cancelUrl = `${process.env.BASE_URL}/cancel?token=${token}&workerEmail=${worker.email}`;
    if (additionalInfo) {
        additionalInfoElement = `<p style="margin: 10px 0; word-break: break-word;"><strong>Zusätzliche Informationen:</strong><br>${additionalInfo}</p>`

    }else{
        additionalInfoElement = ""
    }

    return `
<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Summary</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">

    
</head>

<style>
body {
    padding: 20px;
    background-color: #f0f0f0;
}
@media (max-width: 500px) {
body {
    padding: 0;
    background: none;
}
}
</style>

<body style="font-family: Arial, sans-serif;font-size: large;margin: 0;">


    <div class="container" style="max-width: 600px;margin: auto;padding: 20px;border: 1px solid #ddd;background: #fff;border-radius: 0.5em;">
        <div class="header" style="text-align: center;padding-bottom: 10px;padding-top: 10px;">
            <img src="https://i.ibb.co/VmRYQD3/mpxappointment-logo2-1.jpg" alt="Logo" style="max-width: 150px; width: 100%; min-width: 80px; height: auto; border-radius: 10px;">
        </div>

        <div class="content" style="margin: 20px 0;">
            <p style="margin: 10px 0;">👋 Hey <strong>${worker.username}</strong>,</p>
            <p style="margin: 10px 0;">Ein neuer Termin wurde für dich vereinbart, hier sind alle Infos:</p>
            
            <div class="highlight" style="background-color: #f0f8ff;padding: 10px;border-radius: 5px;padding-left: 20px;">
                <p style="margin: 10px 0;"><strong>Kunde:</strong> ${name}</p>
                <p style="margin: 10px 0;"><strong>Datum:</strong> ${formattedDateGerman}</p>
                <p style="margin: 10px 0;"><strong>Uhrzeit:</strong> ${formattedTimeGerman} Uhr</p>
                <p style="margin: 10px 0;"><strong>Dauer:</strong> ${duration} min</p>
                <p style="margin: 10px 0;"><strong>Typ:</strong> ${type}</p>

                   ${additionalInfoElement}
            </div>
            
            <div class="button-container" style="text-align: center;margin: 20px 0;">
                <a href="${cancelUrl}" class="button" style="display: inline-block;padding: 10px 20px;font-size: 16px;color: #fff;background-color: #007bff;border-radius: 5px;text-decoration: none;text-align: center;">Termin stornieren</a>
            </div>
            <p style="margin: 10px 0;">Beim stornieren eines Termins wird der betroffene Kunde via mail benachrichtigt und der Termin vom System und deinem Kalender automatisch entfernt.</p>
        </div>
        <div class="footer" style="text-align: center;font-size: 0.8em;color: #888;margin-top: 20px;">
            <p>&copy; ${new Date().getFullYear()} mpXappointment. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
};


module.exports = { appointmentSummaryTemplate, appointmentCancellationTemplate, appointmentCancellationWorkerTemplate, appointmentSummaryWorkerTemplate };


