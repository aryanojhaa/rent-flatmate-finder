const nodemailer = require('nodemailer');

let transporter;

const isConfigured = () => {
  return (
    process.env.SMTP_USER &&
    process.env.SMTP_USER !== 'your_smtp_user' &&
    process.env.SMTP_PASS &&
    process.env.SMTP_PASS !== 'your_smtp_password'
  );
};

if (isConfigured()) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '2525', 10),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  console.log('Nodemailer SMTP configured.');
} else {
  // Fallback / Development transporter that logs to console
  transporter = {
    sendMail: async (mailOptions) => {
      console.log('----------------- MAIL LOG (MOCK) -----------------');
      console.log(`From: ${mailOptions.from || process.env.SMTP_FROM || 'noreply@rentflatmatefinder.com'}`);
      console.log(`To: ${mailOptions.to}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log(`Body:\n${mailOptions.text || mailOptions.html}`);
      console.log('---------------------------------------------------');
      return { messageId: `mock-id-${Date.now()}` };
    }
  };
  console.log('Nodemailer SMTP not fully configured. Using console log mock transporter.');
}

module.exports = transporter;
