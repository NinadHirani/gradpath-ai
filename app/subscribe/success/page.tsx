import Link from 'next/link';
export default function SubscribeSuccessPage() {
  return (
    <main className="mx-auto max-w-md p-8 text-center">
      <h1 className="mb-4 text-2xl font-bold">Check your account</h1>
      <p className="mb-6">A checkout redirect does not confirm payment or access. Test-pass activation is confirmed by the server after payment verification.</p>
      <Link href="/" className="mr-4 underline">Go to your account</Link>
      <Link href="/pricing" className="underline">View plans</Link>
    </main>
  );
}
