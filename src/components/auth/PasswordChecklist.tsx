import React from 'react';
import { Check } from 'lucide-react';

export interface PasswordRules {
  hasMinLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  isStrong: boolean;
}

export function checkPassword(password: string): PasswordRules {
  const rules = {
    hasMinLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)
  };
  return { ...rules, isStrong: Object.values(rules).every(Boolean) };
}

/** Live strength checklist shown under a new-password field. */
export const PasswordChecklist: React.FC<{ password: string }> = ({ password }) => {
  if (!password) return null;
  const r = checkPassword(password);
  const items: Array<[boolean, string, string?]> = [
    [r.hasMinLength, '8+ characters'],
    [r.hasUpper, '1 Uppercase'],
    [r.hasLower, '1 Lowercase'],
    [r.hasNumber, '1 Number'],
    [r.hasSpecial, '1 Special character (!@#$%)', 'col-span-2']
  ];
  return (
    <ul aria-label="Password requirements" className="grid grid-cols-2 gap-1.5 p-3 rounded-xl bg-white/5 light:bg-[#F7F1E5] text-xs mt-1.5">
      {items.map(([ok, label, extra]) => (
        <li key={label} className={`flex items-center gap-1.5 ${extra || ''} ${ok ? 'text-emerald-400' : 'text-[#A7A7AD]'}`}>
          {ok ? (
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-[#74747B]" aria-hidden="true" />
          )}
          {label}
          <span className="sr-only">{ok ? '(met)' : '(not met)'}</span>
        </li>
      ))}
    </ul>
  );
};
