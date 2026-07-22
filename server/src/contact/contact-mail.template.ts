import { SendContactDto } from './dto/send-contact.dto';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildContactEmailHtml(dto: SendContactDto): string {
  const name = escapeHtml(dto.name);
  const email = escapeHtml(dto.email);
  const message = escapeHtml(dto.message).replace(/\n/g, '<br>');
  const submittedAt = new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Warsaw' });

  return `<!doctype html>
<html>
  <body style="margin:0; padding:0; background-color:#f4f5f7; font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7; padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background-color:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.08);">
            <tr>
              <td style="background-color:#2b3a67; padding:24px 32px;">
                <span style="color:#ffffff; font-size:18px; font-weight:600;">Wydajnik — нове звернення</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                  <tr>
                    <td style="padding:4px 0; color:#6b7280; font-size:13px; width:90px;">Ім'я</td>
                    <td style="padding:4px 0; color:#111827; font-size:14px; font-weight:500;">${name}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0; color:#6b7280; font-size:13px;">Email</td>
                    <td style="padding:4px 0; color:#111827; font-size:14px; font-weight:500;">
                      <a href="mailto:${email}" style="color:#2b3a67; text-decoration:none;">${email}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0; color:#6b7280; font-size:13px;">Дата</td>
                    <td style="padding:4px 0; color:#111827; font-size:14px;">${submittedAt}</td>
                  </tr>
                </table>
                <div style="border-top:1px solid #e5e7eb; padding-top:20px;">
                  <p style="margin:0 0 8px; color:#6b7280; font-size:13px;">Повідомлення</p>
                  <p style="margin:0; color:#111827; font-size:15px; line-height:1.6;">${message}</p>
                </div>
              </td>
            </tr>
            <tr>
              <td style="background-color:#f9fafb; padding:16px 32px; text-align:center;">
                <span style="color:#9ca3af; font-size:12px;">Надіслано через контактну форму Wydajnik</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildContactEmailText(dto: SendContactDto): string {
  return `Ім'я: ${dto.name}\nEmail: ${dto.email}\n\n${dto.message}`;
}
