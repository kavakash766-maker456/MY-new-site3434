"use client";
import React, { useState } from 'react';
import Button from './ui/Button';

export default function StripeCheckout({ jobId }: { jobId: string }) {
  const [loading, setLoading] = useState(false);
  async function handlePay() {
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/payments/create-session`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('access')}` }, body: JSON.stringify({ jobId }) });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert('Unable to start payment');
      }
    } catch (err) {
      console.error(err);
      alert('Payment failed');
    } finally { setLoading(false); }
  }
  return <Button onClick={handlePay}>{loading ? 'Processing...' : 'Fund Escrow (Test)'}</Button>;
}
