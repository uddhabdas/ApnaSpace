'use client';

import { usePlatformCities } from '@/hooks/use-platform-cities';

type Props = {
  value: string;
  onChange: (name: string) => void;
  required?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
};

export function CitySelect({
  value,
  onChange,
  required,
  placeholder = 'Select city',
  className = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none',
  id,
  disabled,
}: Props) {
  const { cities, loading } = usePlatformCities();

  return (
    <select
      id={id}
      required={required}
      disabled={disabled || loading || cities.length === 0}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
    >
      <option value="">{loading ? 'Loading cities…' : placeholder}</option>
      {cities.map((c) => (
        <option key={c.id} value={c.name}>
          {c.name}
          {c.state ? `, ${c.state}` : ''}
        </option>
      ))}
    </select>
  );
}