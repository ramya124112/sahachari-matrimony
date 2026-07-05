import twilio from 'twilio';
import { config } from '../config';

let twilioClient: twilio.Twilio | null = null;

function getTwilioClient(): twilio.Twilio {
  if (!twilioClient) {
    if (!config.twilioSid || !config.twilioToken) {
      throw new Error('Twilio credentials not configured');
    }
    twilioClient = twilio(config.twilioSid, config.twilioToken);
  }
  return twilioClient;
}

export async function sendSms(to: string, body: string): Promise<void> {
  try {
    const client = getTwilioClient();
    await client.messages.create({
      body,
      from: config.twilioPhone,
      to,
    });
  } catch (error) {
    console.error('Failed to send SMS:', error);
    throw new Error('Failed to send SMS');
  }
}
