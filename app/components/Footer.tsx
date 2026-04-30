import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <div className="logo mb-125">
              <span className="logo-icon">🧠</span>
              <span className="logo-text">AI Academic Strategist</span>
            </div>
            <p className="body-sm text-tertiary">Your AI-powered academic companion.</p>
          </div>
          <div className="footer-col">
            <h4 className="caption-upper mb-075">Product</h4>
            <Link href="/" className="footer-link">Home</Link>
            <Link href="/pricing" className="footer-link">Pricing</Link>
            <Link href="/copilot" className="footer-link">Copilot</Link>
          </div>
          <div className="footer-col">
            <h4 className="caption-upper mb-075">Resources</h4>
            <Link href="/about" className="footer-link">About Us</Link>
            <Link href="/dashboard" className="footer-link">Dashboard</Link>
            <Link href="/pyq" className="footer-link">Past Papers</Link>
          </div>
          <div className="footer-col">
            <h4 className="caption-upper mb-075">Company</h4>
            <Link href="#" className="footer-link">Careers</Link>
            <Link href="#" className="footer-link">Blog</Link>
            <Link href="#" className="footer-link">Contact</Link>
          </div>
          <div className="footer-col">
            <h4 className="caption-upper mb-075">Legal</h4>
            <Link href="#" className="footer-link">Privacy Policy</Link>
            <Link href="#" className="footer-link">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
