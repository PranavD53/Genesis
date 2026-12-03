/**
 * Brevo transactional email (via the server).
 * OTP / verification emails are generated and sent entirely server-side by /api/auth/request-otp.
 * Alert emails can only be sent to the signed-in user's own address.
 */
import { apiFetch } from './http';
import { getServerStatus } from './serverStatus';

export const isBrevoConfigured = (): boolean => Boolean(getServerStatus()?.email);

export async function sendAlertEmailViaBrevo(
  _recipientEmail: string,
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
  try {
    await apiFetch('/api/email/alert', {
      body: {
        ventureName,
        alert: {
          severity: alert.severity,
          category: alert.category,
          headline: alert.headline,
          relevanceImpact: alert.relevanceImpact,
          suggestedAction: alert.suggestedAction,
          sourceUrl: alert.sourceUrl
        }
      },
      timeoutMs: 12000
    });
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to dispatch email via Brevo' };
  }
}
