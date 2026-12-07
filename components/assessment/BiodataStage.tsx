import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { profileFormErrors } from '@/lib/participantOpening';

interface BiodataStageProps {
  userName: string;
  setUserName: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  phoneNumber: string;
  setPhoneNumber: (val: string) => void;
  position: string;
  setPosition: (val: string) => void;
  companyName: string;
  setCompanyName: (val: string) => void;
  /** Issuing client company. Shown read-only when the session already belongs to one. */
  companyLocked?: boolean;
  dateOfBirth: string;
  setDateOfBirth: (val: string) => void;
  city: string;
  setCity: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  brandColor: string;
  submitLabel?: string;
  isSubmitting?: boolean;
}

const fieldClass =
  'w-full border border-slate-200 rounded-xl px-4 py-3.5 text-base text-slate-900 outline-none focus:ring-2 transition-all';

export function BiodataStage({
  userName,
  setUserName,
  email,
  setEmail,
  phoneNumber,
  setPhoneNumber,
  position,
  setPosition,
  companyName,
  setCompanyName,
  companyLocked = false,
  dateOfBirth,
  setDateOfBirth,
  city,
  setCity,
  onSubmit,
  brandColor,
  submitLabel,
  isSubmitting = false,
}: BiodataStageProps) {
  const [errors, setErrors] = useState<ReturnType<typeof profileFormErrors>>({});
  const ring = { '--tw-ring-color': brandColor } as React.CSSProperties;

  const draft = () => ({
    fullName: userName,
    email,
    phone: phoneNumber,
    position,
    company: companyName,
    birthDate: dateOfBirth,
    city,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = profileFormErrors(draft());
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit(e);
  };

  return (
    <div className="flex flex-col max-w-lg w-full animate-fadeUp">
      <div className="text-center mb-6 sm:mb-8">
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">Data Diri</h2>
        <p className="text-slate-500 text-sm mt-1 leading-relaxed">
          Mohon periksa dan lengkapi data diri Anda sebelum soal pertama. Data yang sudah tersimpan dapat Anda ubah.
          Langkah ini cukup sekali untuk seluruh sesi.
        </p>
      </div>
      <Card>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Field
            id="biodata-name"
            label="Nama"
            required
            error={errors.name}
            errorId="biodata-name-error"
          >
            <input
              id="biodata-name"
              type="text"
              autoComplete="name"
              required
              value={userName}
              onChange={(e) => {
                setErrors((prev) => ({ ...prev, name: undefined }));
                setUserName(e.target.value);
              }}
              maxLength={255}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'biodata-name-error' : undefined}
              className={fieldClass}
              style={ring}
              placeholder="Nama lengkap Anda"
            />
          </Field>

          <Field id="biodata-email" label="Email" required error={errors.email} errorId="biodata-email-error">
            <input
              id="biodata-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setErrors((prev) => ({ ...prev, email: undefined }));
                setEmail(e.target.value);
              }}
              maxLength={255}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'biodata-email-error' : undefined}
              className={fieldClass}
              style={ring}
              placeholder="nama@email.com"
            />
          </Field>

          <Field id="biodata-phone" label="No. Telepon" required error={errors.phone} errorId="biodata-phone-error">
            <input
              id="biodata-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={phoneNumber}
              onChange={(e) => {
                setErrors((prev) => ({ ...prev, phone: undefined }));
                setPhoneNumber(e.target.value);
              }}
              maxLength={24}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? 'biodata-phone-error' : undefined}
              className={fieldClass}
              style={ring}
              placeholder="Contoh: 081234567890 atau +6281234567890"
            />
          </Field>

          <Field id="biodata-position" label="Posisi (jika ada)" error={errors.position} errorId="biodata-position-error">
            <input
              id="biodata-position"
              type="text"
              autoComplete="organization-title"
              value={position}
              onChange={(e) => {
                setErrors((prev) => ({ ...prev, position: undefined }));
                setPosition(e.target.value);
              }}
              maxLength={255}
              aria-invalid={errors.position ? true : undefined}
              aria-describedby={errors.position ? 'biodata-position-error' : undefined}
              className={fieldClass}
              style={ring}
              placeholder="Opsional"
            />
          </Field>

          <Field
            id="biodata-company"
            label="Perusahaan"
            required
            error={errors.company}
            errorId="biodata-company-error"
            hint={companyLocked ? 'Diisi otomatis dari perusahaan penyelenggara sesi ini.' : undefined}
          >
            <input
              id="biodata-company"
              type="text"
              autoComplete="organization"
              required
              readOnly={companyLocked}
              aria-readonly={companyLocked || undefined}
              value={companyName}
              onChange={(e) => {
                if (companyLocked) return;
                setErrors((prev) => ({ ...prev, company: undefined }));
                setCompanyName(e.target.value);
              }}
              maxLength={255}
              aria-invalid={errors.company ? true : undefined}
              aria-describedby={errors.company ? 'biodata-company-error' : companyLocked ? 'biodata-company-hint' : undefined}
              className={`${fieldClass} ${companyLocked ? 'bg-slate-50 text-slate-600 cursor-not-allowed' : ''}`}
              style={ring}
              placeholder="Nama perusahaan Anda"
            />
          </Field>

          <Field
            id="biodata-birth-date"
            label="Tanggal Lahir"
            required
            error={errors.birthDate}
            errorId="biodata-birth-date-error"
            hint="Usia saat ini harus 10 sampai 100 tahun."
          >
            <input
              id="biodata-birth-date"
              type="date"
              autoComplete="bday"
              required
              value={dateOfBirth}
              onChange={(e) => {
                setErrors((prev) => ({ ...prev, birthDate: undefined }));
                setDateOfBirth(e.target.value);
              }}
              aria-invalid={errors.birthDate ? true : undefined}
              aria-describedby={errors.birthDate ? 'biodata-birth-date-error' : 'biodata-birth-date-hint'}
              className={fieldClass}
              style={ring}
            />
          </Field>

          <Field id="biodata-city" label="Kota Domisili" required error={errors.city} errorId="biodata-city-error">
            <input
              id="biodata-city"
              type="text"
              autoComplete="address-level2"
              required
              value={city}
              onChange={(e) => {
                setErrors((prev) => ({ ...prev, city: undefined }));
                setCity(e.target.value);
              }}
              maxLength={255}
              aria-invalid={errors.city ? true : undefined}
              aria-describedby={errors.city ? 'biodata-city-error' : undefined}
              className={fieldClass}
              style={ring}
              placeholder="Kota domisili Anda"
            />
          </Field>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full text-white font-bold py-4 rounded-2xl shadow-md mt-2 transition-all hover:opacity-90 disabled:opacity-70 text-base"
            style={{ backgroundColor: brandColor }}
          >
            {submitLabel || 'Simpan dan Lanjutkan'}
          </button>
        </form>
      </Card>
    </div>
  );
}

function Field({
  id,
  label,
  required,
  error,
  errorId,
  hint,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  errorId: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-slate-700 ml-1">
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-[11px] text-slate-400 ml-1">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs text-red-600 ml-1">
          {error}
        </p>
      ) : null}
    </div>
  );
}
