/**
 * Google Apps Script: hands labeled Gmail messages to the app every five minutes.
 *
 * 1. In Gmail, make a filter that puts the label below on the right emails.
 * 2. On script.google.com, paste this file and set the script properties ADDRESS (https://your-address/api/incoming-email)
 *    and SECRET (the same as INCOMING_EMAIL_SECRET).
 * 3. Add a time trigger for sendNewEmails, every five minutes.
 *
 * The app takes each message once, so sending it again does no harm. After an error the next run tries again for two days.
 */
const LABEL = 'loads';

function sendNewEmails() {
  const since = Date.now() - 2 * 24 * 60 * 60 * 1000;
  GmailApp.search(`label:${LABEL} newer_than:2d`)
    .flatMap((thread) => thread.getMessages())
    .filter((message) => message.getDate().getTime() > since)
    .forEach(send);
}

function send(message) {
  const settings = PropertiesService.getScriptProperties();
  const [, name = '', address] = message.getFrom().match(/^(?:"?([^"<]*?)"?\s*<)?([^<>\s]+)>?$/);
  const body = JSON.stringify({
    messageId: message.getHeader('Message-ID'),
    from: address,
    name,
    subject: message.getSubject(),
    text: message.getPlainBody(),
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const bytes = Utilities.computeHmacSha256Signature(`${timestamp}.${body}`, settings.getProperty('SECRET'), Utilities.Charset.UTF_8);
  const signature = bytes.map((byte) => (byte & 0xff).toString(16).padStart(2, '0')).join('');

  const answer = UrlFetchApp.fetch(settings.getProperty('ADDRESS'), {
    method: 'post',
    contentType: 'application/json',
    payload: body,
    headers: { 'x-timestamp': timestamp, 'x-signature': `sha256=${signature}` },
    muteHttpExceptions: true,
  });
  console.log(`${message.getSubject()}: ${answer.getResponseCode()} ${answer.getContentText()}`);
}
