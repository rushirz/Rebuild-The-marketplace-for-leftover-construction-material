const nodemailer = require('nodemailer');

async function sendEmail(recipientEmail, subject, message) {
  try {
    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || 'rushirajzirape@gmail.com',
        pass: process.env.EMAIL_PASS || 'tork xcib oyqn grmp'
      }
    });

    // Email configuration
    const mailOptions = {
      from: process.env.EMAIL_USER || 'rushirajzirape@gmail.com',
      to: recipientEmail,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1f2a44;">REBUILD Marketplace</h2>
          <div style="background: #f5f7fa; padding: 20px; border-radius: 8px;">
            ${message}
          </div>
          <p style="color: #666; font-size: 14px; margin-top: 20px;">
            This is an automated message from REBUILD Marketplace.
          </p>
        </div>
      `
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully to:', recipientEmail);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
}

// Usage examples:

// Send welcome email
// sendEmail(
//   'user@example.com',
//   'Welcome to REBUILD Marketplace!',
//   '<p>Thank you for joining REBUILD Marketplace. Your account has been created successfully!</p>'
// );

// // Send OTP email
// sendEmail(
//   'user@example.com',
//   'Your OTP Code - REBUILD Marketplace',
//   `
//     <p>Your One-Time Password (OTP) for verification is:</p>
//     <h1 style="color: #1f2a44; font-size: 32px; text-align: center;">123456</h1>
//     <p>This OTP will expire in 10 minutes.</p>
//   `
// );


module.exports = {
    sendEmail
}