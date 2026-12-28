import { redirect } from 'next/navigation';
/** Retire the legacy annual/recurring flow; the pricing page is the sole checkout entry. */
export default function CheckoutPage() { redirect('/pricing'); }
