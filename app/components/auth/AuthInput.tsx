"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface AuthInputProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  icon?: React.ReactNode;
  suffix?: React.ReactNode;
  /** For password fields — extra element in the label row (e.g., "Forgot password?" link) */
  labelAction?: React.ReactNode;
  error?: boolean;
}

/**
 * AuthInput — Reusable input component for auth pages.
 *
 * Matches the dark glassmorphism spec:
 *  - Dark input background with subtle border
 *  - Leading icon slot, optional suffix slot
 *  - Password type gets automatic show/hide toggle
 *  - Label with optional action element
 */
export default function AuthInput({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required,
  minLength,
  icon,
  suffix,
  labelAction,
  error,
}: AuthInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="auth-field-group">
      {labelAction ? (
        <div className="auth-field-label-row">
          <label htmlFor={id}>{label}</label>
          {labelAction}
        </div>
      ) : (
        <label htmlFor={id}>{label}</label>
      )}

      <div className={`auth-input-wrapper${error ? " error" : ""}`}>
        {icon && <span className="auth-input-icon">{icon}</span>}
        <input
          id={id}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
        />
        {isPassword && (
          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        )}
        {suffix && <span className="auth-input-suffix">{suffix}</span>}
      </div>
    </div>
  );
}
