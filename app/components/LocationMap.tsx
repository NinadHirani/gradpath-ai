import React from "react";

export default function LocationMap() {
  const address = "TODO(gradpath): confirm office address (e.g. GTU Campus, Ahmedabad, Gujarat, India)";
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
        Our Location
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {address}
      </p>
      
      <div className="w-full h-64 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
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

      <div>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          Get Directions on Google Maps →
        </a>
      </div>
    </div>
  );
}
