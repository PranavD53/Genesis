/**
 * Razorpay Checkout.
 * The server prices the item (/api/razorpay/create-order) and a payment only counts as "paid"
 * once the server has verified Razorpay's signature (/api/razorpay/verify).
 */
import { apiFetch } from './http';
import { getServerStatus } from './serverStatus';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export function isRazorpayConfigured(): boolean {
  return Boolean(getServerStatus()?.payments);
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise(resolve => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.getElementById('razorpay-checkout-js');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function initiateRazorpayPayment(options: {
  kind: 'plan' | 'expert';
  itemId: string;
  description: string;
  prefillEmail?: string;
  prefillName?: string;
  ventureId?: string | null;
  topic?: string;
}): Promise<{ status: 'paid' | 'cancelled' | 'error'; paymentId?: string; message?: string }> {
  const sdkLoaded = await loadRazorpayScript();
  if (!sdkLoaded || !window.Razorpay) {
    return { status: 'error', message: 'Razorpay Checkout SDK could not load.' };
  }

  let order: { orderId: string; amount: number; currency: string; keyId: string; label: string };
  try {
    order = await apiFetch('/api/razorpay/create-order', {
      body: { kind: options.kind, itemId: options.itemId, ventureId: options.ventureId, topic: options.topic }
    });
  } catch (err: any) {
    return { status: 'error', message: err?.message || 'Could not create a Razorpay order.' };
  }

  return new Promise(resolve => {
    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'Genesis Venture OS',
      description: options.description || order.label,
      order_id: order.orderId,
      prefill: {
        name: options.prefillName || 'Founder',
        email: options.prefillEmail || ''
      },
      theme: { color: '#B8A7FF' },
      handler: async (response: any) => {
        try {
          const verified = await apiFetch<{ verified: boolean; paymentId: string }>('/api/razorpay/verify', {
            body: {
              orderId: response?.razorpay_order_id || order.orderId,
              paymentId: response?.razorpay_payment_id,
              signature: response?.razorpay_signature
            }
          });
          resolve({ status: 'paid', paymentId: verified.paymentId });
        } catch (err: any) {
          resolve({ status: 'error', message: err?.message || 'Payment could not be verified.' });
        }
      },
      modal: {
        ondismiss: () => resolve({ status: 'cancelled' })
      }
    });

    rzp.on('payment.failed', (resp: any) => {
      resolve({
        status: 'error',
        message: resp?.error?.description || 'Payment failed'
      });
    });

    rzp.open();
  });
}
