export const RESET_PASSWORD_EMAIL_SUBJECT = 'Wydajnik — скидання пароля';

export function buildResetPasswordEmailHtml(resetLink: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0; padding:0; background-color:#f4f5f7; font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7; padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background-color:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.08);">
            <tr>
              <td style="background-color:#2b3a67; padding:24px 32px;">
                <span style="color:#ffffff; font-size:18px; font-weight:600;">Wydajnik — скидання пароля</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 20px; color:#111827; font-size:15px; line-height:1.6;">Ми отримали запит на скидання пароля для вашого акаунту. Натисніть кнопку нижче, щоб встановити новий пароль.</p>
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="border-radius:8px; background-color:#2b3a67;">
                      <a href="${resetLink}" style="display:inline-block; padding:12px 24px; color:#ffffff; font-size:14px; font-weight:600; text-decoration:none;">Скинути пароль</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:20px 0 0; color:#6b7280; font-size:13px;">Посилання дійсне 30 хвилин. Якщо це були не ви — просто ігноруйте цей лист, пароль лишиться без змін.</p>
              </td>
            </tr>
            <tr>
              <td style="background-color:#f9fafb; padding:16px 32px; text-align:center;">
                <span style="color:#9ca3af; font-size:12px;">Wydajnik</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildResetPasswordEmailText(resetLink: string): string {
  return `Скидання пароля Wydajnik\n\nПерейдіть за посиланням, щоб встановити новий пароль (дійсне 30 хвилин):\n${resetLink}\n\nЯкщо це були не ви — просто ігноруйте цей лист.`;
}
