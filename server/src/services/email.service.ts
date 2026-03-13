import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'verification@newclient.com';
const APP_URL = (process.env.FRONTEND_URL || 'https://newclient.com').replace(/\/+$/, '');

/**
 * Send verification email to new user
 */
export const sendVerificationEmail = async (
  to: string,
  name: string,
  token: string
): Promise<void> => {
  const verificationLink = `${APP_URL}/verify-email?token=${token}`;

  try {
    await resend.emails.send({
      from: `Coach OS <${FROM_EMAIL}>`,
      to: [to],
      subject: 'Verify your Coach OS account',
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 560px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.07);">
      
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #2563eb, #4f46e5); padding: 32px 24px; text-align: center;">
        <h1 style="margin: 0; color: white; font-size: 24px; font-weight: 700;">Coach OS</h1>
      </div>
      
      <!-- Body -->
      <div style="padding: 32px 24px;">
        <h2 style="margin: 0 0 8px; color: #111827; font-size: 20px;">Welcome, ${name}!</h2>
        <p style="margin: 0 0 24px; color: #6b7280; font-size: 15px; line-height: 1.6;">
          Thank you for joining Coach OS. Please verify your email address to get started.
        </p>
        
        <div style="text-align: center; margin: 32px 0;">
          <a href="${verificationLink}" 
             style="display: inline-block; background: linear-gradient(135deg, #2563eb, #4f46e5); color: white; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 15px;">
            Verify Email Address
          </a>
        </div>
        
        <p style="margin: 0 0 16px; color: #6b7280; font-size: 13px; line-height: 1.5;">
          If the button doesn't work, copy and paste this link:
        </p>
        <p style="margin: 0 0 24px; color: #2563eb; font-size: 12px; word-break: break-all;">
          ${verificationLink}
        </p>
        
        <div style="border-top: 1px solid #e5e7eb; padding-top: 16px;">
          <p style="margin: 0; color: #9ca3af; font-size: 12px;">
            This link expires in 24 hours. If you didn't create an account, you can ignore this email.
          </p>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
      `,
    });

    console.log(`✅ Verification email sent to ${to}`);
  } catch (error) {
    console.error('❌ Failed to send verification email:', error);
    throw new Error('Failed to send verification email. Please try again.');
  }
};
