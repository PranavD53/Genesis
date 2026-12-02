/**
 * Brevo Transactional Email Service
 * Primary and ONLY source to send OTP verification codes, confirmation links, and live risk alerts.
 */

const BREVO_KEY =
  (import.meta.env.VITE_BREVO_API_KEY as string) ||
  (import.meta.env.BREVO_API_KEY as string) ||
  '';

const BREVO_SENDER_EMAIL =
  (import.meta.env.VITE_BREVO_SENDER_EMAIL as string) ||
  (import.meta.env.BREVO_SENDER_EMAIL as string) ||
  'sricharanpranav1@gmail.com';

export const isBrevoConfigured = (): boolean => {
  return typeof BREVO_KEY === 'string' && BREVO_KEY.trim().startsWith('xkeysib-');
};

async function dispatchBrevoPayload(payload: {
  senderName: string;
  toEmail: string;
  toName: string;
  subject: string;
  htmlContent: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  // 1. Prefer server proxy /api/email/send so Brevo uses verified sender + server key
  try {
    const proxyRes = await fetch('/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(7000)
    });
    if (proxyRes.ok) {
      const data = await proxyRes.json();
      if (data?.success) {
        return { success: true, messageId: data.messageId };
      }
      if (data?.error) {
        return { success: false, error: data.error };
      }
    }
  } catch {
    // Fall back to direct browser Brevo call if proxy route isn't running (e.g. static build)
  }

  if (!isBrevoConfigured()) {
    return {
      success: false,
      error: 'Brevo API key is not configured in .env (BREVO_API_KEY / VITE_BREVO_API_KEY).'
    };
  }

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_KEY.trim(),
        accept: 'application/json',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: {
          name: payload.senderName,
          email: BREVO_SENDER_EMAIL.trim()
        },
        to: [{ email: payload.toEmail.trim(), name: payload.toName }],
        subject: payload.subject,
        htmlContent: payload.htmlContent
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return { success: false, error: `Brevo error (${response.status}): ${errText}` };
    }

    const data = await response.json();
    return { success: true, messageId: data?.messageId };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to dispatch email via Brevo' };
  }
}

export async function sendAccessEmailViaBrevo(
  recipientEmail: string,
  otpCode: string,
  magicLink: string,
  recipientName: string = 'Founder'
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Your Genesis Access Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #050505; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #F5F5F5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #050505; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="540" style="max-width: 540px; background-color: #0B0B0D; border: 1px solid rgba(184, 167, 255, 0.25); border-radius: 24px; padding: 36px; text-align: center;">
          <tr>
            <td align="center">
              <h1 style="color: #F5F5F5; font-size: 22px; font-weight: 700; margin: 0 0 6px 0;">GENESIS</h1>
              <p style="color: #B8A7FF; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 24px 0; font-family: monospace;">Venture Intelligence Platform</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 0 10px 20px 10px;">
              <p style="color: #D1D1D6; font-size: 14px; line-height: 1.6; margin: 0;">
                Hello <strong>${recipientName}</strong>,<br>
                Here is your single-use 6-digit OTP verification code to access your Genesis workspace.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 10px 0 24px 0;">
              <div style="background-color: #121216; border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; padding: 20px 30px; display: inline-block;">
                <span style="font-size: 11px; text-transform: uppercase; color: #A7A7AD; letter-spacing: 2px; display: block; margin-bottom: 8px; font-family: monospace;">YOUR 6-DIGIT OTP CODE</span>
                <span style="font-size: 38px; font-weight: 800; letter-spacing: 10px; color: #B8A7FF; font-family: monospace; display: block;">${otpCode}</span>
              </div>
              <p style="color: #74747B; font-size: 11px; margin: 10px 0 0 0;">Valid for 15 minutes. Do not share this code.</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 10px 0 20px 0;">
              <a href="${magicLink}" target="_blank" style="display: inline-block; background: #B8A7FF; color: #050505; text-decoration: none; font-weight: 700; font-size: 14px; padding: 14px 32px; border-radius: 50px;">
                Confirm Access →
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return dispatchBrevoPayload({
    senderName: 'Genesis AI Platform',
    toEmail: recipientEmail,
    toName: recipientName,
    subject: `Your Genesis Verification OTP: ${otpCode}`,
    htmlContent
  });
}

/**
 * Send Continuous Venture Monitoring Risk Alert via Brevo
 */
export async function sendAlertEmailViaBrevo(
  recipientEmail: string,
  ventureName: string,
  alert: {
    severity?: string;
    category: string;
    headline: string;
    relevanceImpact: string;
    suggestedAction: string;
    sourceUrl?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  const severityLabel = (alert.severity || 'watch').toUpperCase();
  const badgeColor =
    severityLabel === 'CRITICAL' ? '#EF4444' : severityLabel === 'OPPORTUNITY' ? '#10B981' : '#B8A7FF';

  const htmlContent = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:30px 16px;background-color:#050505;color:#F5F5F5;font-family:Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#0B0B0D;border:1px solid rgba(184,167,255,0.25);border-radius:20px;padding:28px;">
    <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#B8A7FF;margin-bottom:8px;">
      GENESIS CONTINUOUS VENTURE MONITORING
    </div>
    <h2 style="margin:0 0 12px 0;font-size:20px;color:#FFFFFF;">${ventureName} — Live Signal Alert</h2>
    <div style="display:inline-block;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:bold;background:${badgeColor};color:#050505;margin-bottom:16px;">
      ${severityLabel} • ${alert.category}
    </div>
    <h3 style="margin:0 0 10px 0;font-size:16px;color:#F5F5F5;">${alert.headline}</h3>
    <p style="font-size:13px;line-height:1.6;color:#D1D1D6;margin:0 0 16px 0;">
      <strong>Venture Impact:</strong> ${alert.relevanceImpact}
    </p>
    <div style="padding:14px;border-radius:12px;background:#141418;border:1px solid rgba(255,255,255,0.1);font-size:13px;color:#B8A7FF;">
      <strong>Recommended Founder Action:</strong><br/>${alert.suggestedAction}
    </div>
    ${
      alert.sourceUrl
        ? `<p style="margin-top:16px;font-size:12px;"><a href="${alert.sourceUrl}" style="color:#B8A7FF;">Inspect Live Source →</a></p>`
        : ''
    }
  </div>
</body>
</html>`;

  return dispatchBrevoPayload({
    senderName: 'Genesis Monitoring',
    toEmail: recipientEmail,
    toName: 'Founder',
    subject: `[${severityLabel}] ${ventureName}: ${alert.headline}`,
    htmlContent
  });
}
