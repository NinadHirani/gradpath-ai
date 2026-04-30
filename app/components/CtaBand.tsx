import React from 'react';
import Link from 'next/link';

export default function CtaBand() {
  return (
    <section className="cta-band">
      <div className="container">
        <h2 className="display-lg">Ready to start studying smarter?</h2>
        <div className="cta-actions">
          <Link href="/pricing" className="btn-primary">
            Get Started
          </Link>
          <Link href="/about" className="btn-outline">
            Learn More
          </Link>
        </div>
      </div>
    </section>
  );
}
