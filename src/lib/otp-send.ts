/* Sending the OTP when DEMO_MODE is off. OTP_SENDER picks the service:
   - sms: AWS End User Messaging SMS, with the DLT registration Indian numbers need (entity ID, template ID, sender ID);
   - ses: Amazon SES email, to the email of the registration made with that mobile number.
   Access comes from the app's AWS role (or the usual AWS settings on this PC). The code itself is never logged. */
import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from './db';
import { env } from './env';
import { M, type Msg } from './messages';
import { Refused, refuse } from './http';

const fail = (m: Msg, status: number): never => refuse(m[0], m[1], status);

async function emailFor(mobile: string): Promise<string> {
  const [acct] = await db.select().from(schema.accounts).where(and(eq(schema.accounts.kind, 'applicant'), eq(schema.accounts.mobile, mobile))).limit(1);
  if (acct?.email) return acct.email;
  const [reg] = await db.select().from(schema.registrations).where(eq(schema.registrations.mobile, mobile)).orderBy(desc(schema.registrations.submittedAt)).limit(1);
  return String((reg?.record as any)?.email || '').trim();
}

async function bySms(mobile: string, code: string) {
  if (!env.smsOrigin || !env.smsEntityId || !env.smsTemplateId) fail(M.otpNotSet, 503);
  const { PinpointSMSVoiceV2Client, SendTextMessageCommand } = await import('@aws-sdk/client-pinpoint-sms-voice-v2');
  const client = new PinpointSMSVoiceV2Client({ region: env.awsRegion });
  await client.send(new SendTextMessageCommand({
    DestinationPhoneNumber: '+91' + mobile,
    OriginationIdentity: env.smsOrigin,
    MessageBody: env.smsText.replace('{code}', code),
    MessageType: 'TRANSACTIONAL',
    DestinationCountryParameters: { IN_ENTITY_ID: env.smsEntityId, IN_TEMPLATE_ID: env.smsTemplateId }
  }));
}

async function byEmail(mobile: string, code: string) {
  if (!env.sesFrom) fail(M.otpNotSet, 503);
  const to = await emailFor(mobile);
  if (!to) fail(M.otpNoEmail, 404);
  const { SESv2Client, SendEmailCommand } = await import('@aws-sdk/client-sesv2');
  const client = new SESv2Client({ region: env.awsRegion });
  const text = [
    `Your OTP to sign in to the Khelo India Sports Goods Manufacturing Scheme portal is ${code}.`,
    'It is valid for 5 minutes. Do not share it with anyone.',
    '',
    `खेलो इंडिया खेल सामग्री विनिर्माण स्कीम पोर्टल पर साइन इन करने के लिए आपका ओटीपी ${code} है।`,
    'यह 5 मिनट तक मान्य है। इसे किसी के साथ साझा न करें।',
    '',
    'Department of Sports, Government of India'
  ].join('\n');
  await client.send(new SendEmailCommand({
    FromEmailAddress: env.sesFrom,
    Destination: { ToAddresses: [to] },
    Content: { Simple: { Subject: { Data: 'OTP for the Khelo India SGMS portal / खेलो इंडिया SGMS पोर्टल के लिए ओटीपी', Charset: 'UTF-8' }, Body: { Text: { Data: text, Charset: 'UTF-8' } } } }
  }));
}

export async function sendOtp(mobile: string, code: string): Promise<void> {
  const how = env.otpSender;
  if (how !== 'sms' && how !== 'ses') fail(M.otpNotSet, 503);
  try {
    if (how === 'sms') await bySms(mobile, code); else await byEmail(mobile, code);
  } catch (e: any) {
    if (e instanceof Refused) throw e;
    console.error(`[otp] ${how} could not send to ******${mobile.slice(-4)}: ${e?.name || 'Error'} ${e?.message || ''}`);
    fail(M.otpNotSent, 502);
  }
}
