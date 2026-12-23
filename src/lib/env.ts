/* Settings, read from the environment (.env on this PC; the AWS service's settings later). Nothing is written in the code. */
const flag = (v: string | undefined) => String(v || '').trim().toLowerCase() === 'true';

export const env = {
  get databaseUrl() { return process.env.DATABASE_URL || ''; },
  get dbSsl() { return flag(process.env.DB_SSL); },
  get demo() { return flag(process.env.DEMO_MODE); },
  get otpSender() { return (process.env.OTP_SENDER || 'demo').trim().toLowerCase(); },
  /* Amazon SES: the verified address the OTP email comes from */
  get sesFrom() { return (process.env.SES_FROM || '').trim(); },
  /* AWS End User Messaging SMS: the sender ID (or number or pool) and the DLT registration the message text belongs to */
  get smsOrigin() { return (process.env.SMS_ORIGIN || '').trim(); },
  get smsEntityId() { return (process.env.SMS_DLT_ENTITY_ID || '').trim(); },
  get smsTemplateId() { return (process.env.SMS_DLT_TEMPLATE_ID || '').trim(); },
  /* the SMS text, word for word as registered on DLT; {code} is replaced by the OTP */
  get smsText() { return process.env.SMS_TEXT || '{code} is your OTP to sign in to the Khelo India SGMS portal. It is valid for 5 minutes. Do not share it. Department of Sports'; },
  get idleMinutes() { return Math.max(5, +(process.env.SESSION_IDLE_MINUTES || 30) || 30); },
  get fileStore() { return (process.env.FILE_STORE || 'local').trim().toLowerCase(); },
  get fileDir() { return process.env.FILE_DIR || 'storage/uploads'; },
  get s3Bucket() { return process.env.S3_BUCKET || ''; },
  get s3Prefix() { return process.env.S3_PREFIX || 'uploads/'; },
  get awsRegion() { return process.env.AWS_REGION || 'ap-south-1'; },
  get maxUploadBytes() { return Math.max(1, +(process.env.MAX_UPLOAD_MB || 10) || 10) * 1048576; }
};
