"use client";
import React from "react";

export default function BillingToggle({
  annual,
  onToggle,
}: {
  annual: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="billing-toggle-row">
      <span className={`toggle-label ${!annual ? "active" : ""}`}>Monthly</span>
      <button
        role="switch"
        aria-checked={annual}
        onClick={onToggle}
        className={`toggle-track ${annual ? "on" : ""}`}
        aria-label="Toggle billing cycle"
      >
        <span className="toggle-thumb" />
      </button>
      <span className={`toggle-label ${annual ? "active" : ""}`}>Annual</span>
      <span className="save-pill">Save 15%</span>
    </div>
  );
}
