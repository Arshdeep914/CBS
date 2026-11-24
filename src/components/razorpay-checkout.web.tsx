import { useEffect, useRef } from 'react';

import { useTheme } from '@/hooks/use-theme';
import type { GatewayPayment, GatewayResult } from '@/services/types';

type RazorpayCheckoutProps = {
  /** null closes checkout. */
  payment: GatewayPayment | null;
  onSuccess: (result: GatewayResult) => void;
  /** User closed checkout, or the payment failed. */
  onDismiss: (reason: 'cancelled' | 'failed') => void;
};

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; close(): void; on(event: 'payment.failed', cb: () => void): void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
let scriptPromise: Promise<RazorpayConstructor> | null = null;

/** Loads Razorpay's checkout.js once per page. */
function loadRazorpay(): Promise<RazorpayConstructor> {
  const existing = (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
  if (existing) return Promise.resolve(existing);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        const Razorpay = (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
        if (Razorpay) resolve(Razorpay);
        else reject(new Error('Razorpay did not load'));
      };
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('Razorpay did not load'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Website version of the payment step: Razorpay's own checkout pop-up, opened
 * straight on the page (the phone app hosts the same checkout in a WebView).
 * The order is created server-side first; this only takes the payment and
 * hands the signature back for the backend to verify.
 */
export function RazorpayCheckout({ payment, onSuccess, onDismiss }: RazorpayCheckoutProps) {
  const theme = useTheme();
  // latest callbacks without re-opening checkout when the parent re-renders
  const callbacks = useRef({ onSuccess, onDismiss });
  useEffect(() => {
    callbacks.current = { onSuccess, onDismiss };
  });

  useEffect(() => {
    if (!payment) return;
    let instance: RazorpayInstance | null = null;
    let settled = false;
    let cancelled = false;
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    loadRazorpay()
      .then((Razorpay) => {
        if (cancelled) return;
        instance = new Razorpay({
          key: payment.key,
          amount: Math.round(payment.amount * 100),
          currency: 'INR',
          name: 'TheBartanwala',
          description: payment.description,
          order_id: payment.orderId,
          prefill: payment.prefill,
          theme: { color: theme.primary },
          handler: (response: RazorpayResponse) =>
            settle(() =>
              callbacks.current.onSuccess({
                paymentId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id,
                signature: response.razorpay_signature,
              }),
            ),
          modal: {
            ondismiss: () => settle(() => callbacks.current.onDismiss('cancelled')),
          },
        });
        // Razorpay lets the customer retry inside its pop-up after a failure,
        // so a failure only ends checkout once they close it (handled by ondismiss)
        instance.on('payment.failed', () => {});
        instance.open();
      })
      .catch(() => settle(() => callbacks.current.onDismiss('failed')));

    return () => {
      cancelled = true;
      settled = true;
      try {
        instance?.close();
      } catch {
        // already closed
      }
    };
  }, [payment, theme.primary]);

  // Razorpay draws its own overlay
  return null;
}
