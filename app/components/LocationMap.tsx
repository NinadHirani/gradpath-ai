import React from "react";

export default function LocationMap() {
  const address = "Ahmedabad, Gujarat, India";
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

  return (
    <div className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-6 md:p-8 shadow-sm space-y-4">
      <h3 className="font-serif text-xl font-semibold text-[var(--color-ink)] tracking-tight">
        Campus & Office Location
      </h3>
      <p className="text-xs md:text-sm text-[var(--color-body)] leading-relaxed">
        {address}
      </p>
      
      <div className="w-full h-64 rounded-xl overflow-hidden border border-[var(--color-hairline)]">
        <iframe
          title="GradPath AI Location Map"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
        ></iframe>
      </div>

      <div className="pt-1">
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
        >
          Get Directions on Google Maps <span>→</span>
        </a>
      </div>
    </div>
  );
}
