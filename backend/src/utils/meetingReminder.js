import Meeting from '../models/Meeting.js';
import User from '../models/User.js';
import Gig from '../models/Gig.js';
import sendEmail from './sendEmail.js';

export const startMeetingReminderScheduler = () => {
  console.log('🗓️  Meeting reminder scheduler started (runs every 5 minutes)');
  
  // Run once immediately on start after 10 seconds, then every 5 minutes
  setTimeout(checkAndSendReminders, 10000);
  setInterval(checkAndSendReminders, 5 * 60 * 1000);
};

async function checkAndSendReminders() {
  try {
    const now = new Date();
    // Find all meetings starting within the next 75 minutes that are accepted and not missed
    const upcomingMeetings = await Meeting.find({
      status: 'accepted',
      isMissed: false,
      date: { $gt: now, $lte: new Date(now.getTime() + 75 * 60 * 1000) }
    })
    .populate('requesterId', 'name email')
    .populate('receiverId', 'name email')
    .populate('gigId', 'title');

    for (const meeting of upcomingMeetings) {
      const timeDiffMs = meeting.date.getTime() - now.getTime();
      const timeDiffMins = timeDiffMs / (60 * 1000);

      // 1-Hour Reminder (for meetings between 30 and 70 minutes away)
      if (timeDiffMins <= 65 && timeDiffMins > 30 && !meeting.reminder1HrSent) {
        await sendReminderEmail(meeting, '1 hour');
        meeting.reminder1HrSent = true;
        await meeting.save();
        console.log(`[Scheduler] 1-hour email reminder sent for meeting: ${meeting._id}`);
      }

      // 30-Minute Reminder (for meetings starting in 30 minutes or less)
      if (timeDiffMins <= 35 && timeDiffMins > 0 && !meeting.reminder30MinSent) {
        await sendReminderEmail(meeting, '30 minutes');
        meeting.reminder30MinSent = true;
        await meeting.save();
        console.log(`[Scheduler] 30-minute email reminder sent for meeting: ${meeting._id}`);
      }
    }
  } catch (err) {
    console.error('[Scheduler Error] Error in meeting reminder checker:', err);
  }
}

async function sendReminderEmail(meeting, timeframe) {
  const dateStr = new Date(meeting.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = new Date(meeting.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  
  const gigTitle = meeting.gigId?.title || 'Gig';
  const meetingTypeStr = meeting.type === 'video' ? 'Video Call' : meeting.type === 'in_person' ? 'In-Person Meeting' : 'Phone Call';
  
  const details = meeting.type === 'video' 
    ? `<p><strong>Video Link:</strong> <a href="${meeting.link}">${meeting.link}</a></p>`
    : meeting.type === 'in_person'
    ? `<p><strong>Location:</strong> ${meeting.location}</p>`
    : `<p><strong>Phone Number:</strong> ${meeting.location}</p>`;

  const htmlContent = `
    <div style="font-family: sans-serif; padding: 20px; background-color: #0d081c; color: #ffffff; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #7c3aed;">
      <h2 style="color: #c084fc;">Upcoming Meeting Reminder</h2>
      <p>Hello,</p>
      <p>This is a reminder that your meeting for the gig "<strong>${gigTitle}</strong>" is scheduled in <strong>${timeframe}</strong>.</p>
      
      <div style="background-color: rgba(255,255,255,0.05); padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid rgba(255,255,255,0.1);">
        <p style="margin-top: 0;"><strong>Meeting Details:</strong></p>
        <p><strong>Type:</strong> ${meetingTypeStr}</p>
        <p><strong>Time:</strong> ${dateStr} at ${timeStr}</p>
        ${details}
      </div>
      
      <p>Please make sure to join/arrive on time. If you need to reschedule, please suggest a new time in the chat.</p>
      <p style="color: #a78bfa; font-size: 0.85rem; margin-top: 30px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 10px;">Sent automatically by GigConnect Scheduler.</p>
    </div>
  `;

  // Send to requester
  if (meeting.requesterId?.email) {
    await sendEmail({
      to: meeting.requesterId.email,
      subject: `[GigConnect] Meeting Reminder: ${gigTitle} (in ${timeframe})`,
      html: htmlContent
    });
  }

  // Send to receiver
  if (meeting.receiverId?.email) {
    await sendEmail({
      to: meeting.receiverId.email,
      subject: `[GigConnect] Meeting Reminder: ${gigTitle} (in ${timeframe})`,
      html: htmlContent
    });
  }
}
