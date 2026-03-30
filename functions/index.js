const functions = require("firebase-functions");
const sgMail = require("@sendgrid/mail");

sgMail.setApiKey(functions.config().sendgrid.key);

exports.sendReminderEmail = functions.https.onCall(async (data, context) => {
  const msg = {
    to: data.email, 
    from: "mrbonface02@gmail.com", // Replace with your verified sender
    subject: data.subject,
    html: data.htmlBody,
  };

  try {
    await sgMail.send(msg);
    return {success: true, message: "Email sent successfully"};
  } catch (error) {
    console.error("SendGrid error:", error);
    return {success: false, message: error.message};
  }
});
