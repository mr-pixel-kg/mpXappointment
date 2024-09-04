const brevo = require('@getbrevo/brevo');

exports.sendEmail =  async (recipientEmail, htmlBody, subject) => {
    const { BREVO_API_KEY, BREVO_EMAIL, BREVO_SENDER_NAME } = process.env;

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
        name: BREVO_SENDER_NAME,
        email: BREVO_EMAIL
    };


    try {
        return await apiInstance.sendTransacEmail(sendSmtpEmail);
    } catch (error) {
        throw error.message;
    }
}

