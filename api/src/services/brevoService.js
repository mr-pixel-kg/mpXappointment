const brevo = require('@getbrevo/brevo');

exports.sendEmail =  async (recipientEmail, htmlBody, subject) => {
    const { BREVO_API_KEY, BREVO_EMAIL } = process.env;

    if (!BREVO_API_KEY || !BREVO_EMAIL) {
        throw new Error('BREVO_API_KEY and BREVO_EMAIL must be set in environment variables');
    }

    let apiInstance = new brevo.TransactionalEmailsApi();
    apiInstance.setApiKey(brevo.TransactionalEmailsApiApiKeys.apiKey, BREVO_API_KEY);

    let sendSmtpEmail = new brevo.SendSmtpEmail();

    sendSmtpEmail.to = [
        { email: recipientEmail }
    ];

    sendSmtpEmail.htmlContent = htmlBody;
    sendSmtpEmail.subject = subject;

    sendSmtpEmail.sender = {
        email: BREVO_EMAIL
    };


    try {
        return await apiInstance.sendTransacEmail(sendSmtpEmail);
    } catch (error) {
        console.error("Error response:", error.response ? error.response.body : error.message);
        throw error;
    }
}

