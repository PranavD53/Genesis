/**
 * Razorpay Test & Production Checkout Service
 * Uses server endpoint /api/razorpay/create-order + Razorpay Checkout.js
 */

declare global {
  interface Window {
    Razorpay: any;
  }
}

const PUBLIC_RZP_KEY =
  import.meta.env.VITE_RAZORPAY_KEY_ID || import.meta.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';

export function isRazorpayConfigured(): boolean {
  return Boolean(PUBLIC_RZP_KEY && PUBLIC_RZP_KEY.startsWith('rzp_'));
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
  amountInInr: number;
  title: string;
  description: string;
  prefillEmail?: string;
  prefillName?: string;
}): Promise<{ status: 'paid' | 'cancelled' | 'error'; paymentId?: string; message?: string }> {
  const sdkLoaded = await loadRazorpayScript();
  if (!sdkLoaded || !window.Razorpay) {
    return { status: 'error', message: 'Razorpay Checkout SDK could not load.' };
  }

  let orderData: { orderId?: string; amount?: number; currency?: string; keyId?: string } = {};
  try {
    const orderRes = await fetch('/api/razorpay/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amountInInr: options.amountInInr,
        currency: 'INR',
        notes: { item: options.title }
      })
    });
    if (orderRes.ok) {
      orderData = await orderRes.json();
    }
  } catch (e) {
    console.warn('Order API fallback notice:', e);
  }

  const key = orderData.keyId || PUBLIC_RZP_KEY;
  if (!key) {
    return { status: 'error', message: 'Razorpay Key ID is missing.' };
  }

  return new Promise(resolve => {
    const rzp = new window.Razorpay({
      key,
      amount: orderData.amount || Math.round(options.amountInInr * 100),
      currency: orderData.currency || 'INR',
      name: 'Genesis Venture OS',
      description: options.description,
      ...(orderData.orderId ? { order_id: orderData.orderId } : {}),
      prefill: {
        name: options.prefillName || 'Founder',
        email: options.prefillEmail || ''
      },
      theme: { color: '#B8A7FF' },
      handler: (response: any) => {
        resolve({
          status: 'paid',
          paymentId: response?.razorpay_payment_id || `pay_${Date.now()}`
        });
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
