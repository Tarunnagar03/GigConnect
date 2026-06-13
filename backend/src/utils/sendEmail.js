import nodemailer from 'nodemailer';

const sendEmail = async ({ to, subject, html }) => {
  // In development — just log the email (no real SMTP needed)
  if (process.env.NODE_ENV !== 'production') {
    console.log('\n📧 ─── EMAIL (Dev Mode — not actually sent) ───────────────');
    console.log(`   To:      ${to}`);
    console.log(`   Subject: ${subject}`);
    // Extract the reset link from html for easy dev access
    const linkMatch = html.match(/href="([^"]+)"/);
    if (linkMatch) console.log(`   Link:    ${linkMatch[1]}`);
    console.log('─────────────────────────────────────────────────────────\n');
    return;
  }

  // Production — send real email
  const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'GigConnect <noreply@gigconnect.com>',
    to,
    subject,
    html,
  });
};

export default sendEmail;
