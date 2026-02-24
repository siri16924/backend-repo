const nodemailer = require('nodemailer');

// Email configuration
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.log('❌ Email transporter error:', error.message);
    console.log('⚠️  Email notifications will be disabled. Please configure SMTP settings.');
  } else {
    console.log('✅ Email service is ready');
  }
});

/**
 * Send registration confirmation email
 */
const sendRegistrationConfirmation = async (registration) => {
  try {
    const { participant, event, ticketId, qrCode } = registration;

    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Event Management System'}" <${process.env.SMTP_USER}>`,
      to: participant.email,
      subject: `Registration Confirmed - ${event.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f7fafc; padding: 30px; border-radius: 0 0 10px 10px; }
            .ticket { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
            .info-row { margin: 10px 0; }
            .label { font-weight: bold; color: #667eea; }
            .footer { text-align: center; padding: 20px; color: #718096; font-size: 12px; }
            .button { background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Registration Confirmed!</h1>
            </div>
            <div class="content">
              <p>Dear ${participant.name},</p>
              <p>Your registration for <strong>${event.title}</strong> has been confirmed!</p>
              
              <div class="ticket">
                <h3>📝 Event Details</h3>
                <div class="info-row">
                  <span class="label">Event:</span> ${event.title}
                </div>
                <div class="info-row">
                  <span class="label">Date:</span> ${new Date(event.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
                <div class="info-row">
                  <span class="label">Time:</span> ${new Date(event.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div class="info-row">
                  <span class="label">Venue:</span> ${event.venue}
                </div>
                <div class="info-row">
                  <span class="label">Ticket ID:</span> ${ticketId}
                </div>
                ${event.isPaid ? `
                <div class="info-row">
                  <span class="label">Fee:</span> ₹${event.price}
                </div>
                ` : ''}
              </div>

              ${event.isPaid && registration.paymentStatus === 'PENDING' ? `
              <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
                <strong>⚠️ Payment Required</strong>
                <p>Please upload your payment proof to complete the registration process.</p>
              </div>
              ` : ''}

              ${qrCode ? `
              <div style="text-align: center; margin: 20px 0;">
                <h3>🎫 Your QR Code Ticket</h3>
                <p>Show this QR code at the event entrance:</p>
                <img src="${qrCode}" alt="QR Code" style="max-width: 200px; margin: 15px 0;" />
              </div>
              ` : ''}

              <div style="background: #e6f7ff; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #1890ff;">
                <strong>📱 Important Information:</strong>
                <ul style="margin: 10px 0;">
                  <li>Save this email for your records</li>
                  <li>Bring your QR code ticket to the event</li>
                  <li>Arrive 15 minutes early for check-in</li>
                  ${event.isPaid ? '<li>Keep your payment receipt handy</li>' : ''}
                </ul>
              </div>

              <p>Looking forward to seeing you at the event!</p>
              <p>Best regards,<br>${event.organizer?.name || 'Event Organizer'}</p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
              <p>&copy; ${new Date().getFullYear()} ${process.env.APP_NAME || 'Event Management System'}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Registration email sent to ${participant.email}`);
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending registration email:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send payment approval/rejection email
 */
const sendPaymentStatusEmail = async (registration, status) => {
  try {
    const { participant, event } = registration;
    const isApproved = status === 'APPROVED';

    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Event Management System'}" <${process.env.SMTP_USER}>`,
      to: participant.email,
      subject: `Payment ${isApproved ? 'Approved' : 'Rejected'} - ${event.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: ${isApproved ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'linear-gradient(135deg, #f56565 0%, #c53030 100%)'}; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f7fafc; padding: 30px; border-radius: 0 0 10px 10px; }
            .status-box { background: ${isApproved ? '#d4edda' : '#f8d7da'}; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${isApproved ? '#28a745' : '#dc3545'}; }
            .footer { text-align: center; padding: 20px; color: #718096; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${isApproved ? '✅ Payment Approved' : '❌ Payment Rejected'}</h1>
            </div>
            <div class="content">
              <p>Dear ${participant.name},</p>
              
              <div class="status-box">
                <h3>Payment Status Update</h3>
                <p>Your payment for <strong>${event.title}</strong> has been <strong>${isApproved ? 'approved' : 'rejected'}</strong>.</p>
              </div>

              ${isApproved ? `
                <p>🎉 Congratulations! Your registration is now fully confirmed. We look forward to seeing you at the event.</p>
                <div style="background: #e6f7ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <strong>Event Details:</strong><br>
                  📅 ${new Date(event.date).toLocaleDateString()}<br>
                  📍 ${event.venue}<br>
                  🎫 Ticket ID: ${registration.ticketId}
                </div>
              ` : `
                <p>Unfortunately, we could not verify your payment. Please:</p>
                <ul>
                  <li>Check that you uploaded the correct payment proof</li>
                  <li>Ensure the payment amount matches the registration fee</li>
                  <li>Contact the organizer if you believe this is an error</li>
                </ul>
                <p>You can resubmit your payment proof from your registration dashboard.</p>
              `}

              <p>Best regards,<br>${event.organizer?.name || 'Event Organizer'}</p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Payment status email sent to ${participant.email}`);
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending payment status email:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send event reminder email (24 hours before event)
 */
const sendEventReminder = async (registration) => {
  try {
    const { participant, event, ticketId } = registration;

    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Event Management System'}" <${process.env.SMTP_USER}>`,
      to: participant.email,
      subject: `Reminder: ${event.title} - Tomorrow!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f7fafc; padding: 30px; border-radius: 0 0 10px 10px; }
            .reminder-box { background: #fff3cd; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107; }
            .footer { text-align: center; padding: 20px; color: #718096; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⏰ Event Reminder</h1>
            </div>
            <div class="content">
              <p>Dear ${participant.name},</p>
              
              <div class="reminder-box">
                <h3>🎉 Your event is tomorrow!</h3>
                <p><strong>${event.title}</strong> is happening soon!</p>
              </div>

              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
                <h3>📝 Event Details</h3>
                <p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                <p><strong>Time:</strong> ${new Date(event.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
                <p><strong>Venue:</strong> ${event.venue}</p>
                <p><strong>Ticket ID:</strong> ${ticketId}</p>
              </div>

              <div style="background: #e6f7ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <strong>✅ Checklist:</strong>
                <ul>
                  <li>Don't forget your QR code ticket</li>
                  <li>Arrive 15 minutes early</li>
                  <li>Bring a valid ID if required</li>
                  <li>Check the weather and dress appropriately</li>
                </ul>
              </div>

              <p>We're excited to see you there!</p>
              <p>Best regards,<br>${event.organizer?.name || 'Event Organizer'}</p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Event reminder sent to ${participant.email}`);
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending event reminder:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send cancellation confirmation email
 */
const sendCancellationEmail = async (registration) => {
  try {
    const { participant, event, ticketId } = registration;

    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Event Management System'}" <${process.env.SMTP_USER}>`,
      to: participant.email,
      subject: `Registration Cancelled - ${event.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #718096 0%, #4a5568 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f7fafc; padding: 30px; border-radius: 0 0 10px 10px; }
            .footer { text-align: center; padding: 20px; color: #718096; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Registration Cancelled</h1>
            </div>
            <div class="content">
              <p>Dear ${participant.name},</p>
              
              <p>Your registration for <strong>${event.title}</strong> has been cancelled as requested.</p>

              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #718096;">
                <h3>Cancelled Registration Details</h3>
                <p><strong>Event:</strong> ${event.title}</p>
                <p><strong>Ticket ID:</strong> ${ticketId}</p>
                <p><strong>Original Date:</strong> ${new Date(event.date).toLocaleDateString()}</p>
              </div>

              ${event.isPaid && registration.paymentStatus === 'APPROVED' ? `
              <div style="background: #d4edda; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
                <strong>💰 Refund Information:</strong>
                <p>Your refund will be processed within 5-7 business days.</p>
              </div>
              ` : ''}

              <p>We hope to see you at our future events!</p>
              <p>Best regards,<br>${event.organizer?.name || 'Event Organizer'}</p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Cancellation email sent to ${participant.email}`);
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending cancellation email:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendRegistrationConfirmation,
  sendPaymentStatusEmail,
  sendEventReminder,
  sendCancellationEmail,
};
