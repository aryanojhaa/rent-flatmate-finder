const mailer = require('../config/mailer');

/**
 * Sends a notification email to the listing owner when a high compatibility match (>80) is found.
 * Non-blocking: Errors are caught internally; do NOT return or await inside HTTP request flows.
 */
const sendHighCompatibilityEmail = (ownerEmail, ownerName, tenantName, listingLocation, score) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@rentflatmatefinder.com',
    to: ownerEmail,
    subject: `🔥 High Compatibility Tenant Match Found! (${score}%)`,
    text: `Hello ${ownerName},\n\nA tenant named "${tenantName}" is highly compatible with your listing at "${listingLocation}".\n\nCompatibility Score: ${score}%\n\nLog in to review the details and start chat if interested!\n\nBest,\nRent & Flatmate Finder Team`,
  };

  // Trigger send asynchronously (do not return promise or await inside controller)
  mailer.sendMail(mailOptions)
    .then((info) => {
      console.log(`[Email Service] High compatibility email sent successfully to ${ownerEmail}. MessageId: ${info.messageId}`);
    })
    .catch((error) => {
      console.error(`[Email Service] Failed to send high compatibility email to ${ownerEmail}:`, error.message);
    });
};

/**
 * Sends a notification email to the tenant when the owner updates the interest request.
 * Non-blocking.
 */
const sendInterestStatusEmail = (tenantEmail, tenantName, listingLocation, status) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@rentflatmatefinder.com',
    to: tenantEmail,
    subject: `Update on your Interest Request for listing at ${listingLocation}`,
    text: `Hello ${tenantName},\n\nThe owner of the listing at "${listingLocation}" has ${status} your interest request.\n\nStatus: ${status.toUpperCase()}\n\n${status === 'accepted' ? 'You can now enter the chat room and message the owner directly!' : 'Thank you for your interest. Keep looking for other matches!'}\n\nBest,\nRent & Flatmate Finder Team`,
  };

  // Trigger send asynchronously (do not return promise or await inside controller)
  mailer.sendMail(mailOptions)
    .then((info) => {
      console.log(`[Email Service] Interest status email sent successfully to ${tenantEmail}. MessageId: ${info.messageId}`);
    })
    .catch((error) => {
      console.error(`[Email Service] Failed to send interest status email to ${tenantEmail}:`, error.message);
    });
};

module.exports = {
  sendHighCompatibilityEmail,
  sendInterestStatusEmail,
};
