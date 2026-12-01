import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { openingFormErrors } from '@/lib/participantOpening';
import { CheckCircle2, Lock } from 'lucide-react';

interface BiodataStageProps {
  userName: string;
  setUserName: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  phoneNumber: string;
  setPhoneNumber: (val: string) => void;
  position: string;
  setPosition: (val: string) => void;
  dateOfBirth: string;
  setDateOfBirth: (val: string) => void;
  nik: string;
  setNik: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  brandColor: string;
  isGoogleVerified?: boolean;
  /** Mandatory-bundle participants already have a name and email. */
  showIdentity?: boolean;
  phoneLocked?: boolean;
  positionLocked?: boolean;
  birthDateLocked?: boolean;
  submitLabel?: string;
  isSubmitting?: boolean;
}

export function BiodataStage({
  userName,
  setUserName,
  email,
  setEmail,
  phoneNumber,
  setPhoneNumber,
  position,
  setPosition,
  dateOfBirth,
  setDateOfBirth,
  nik,
  setNik,
  onSubmit,
  brandColor,
  isGoogleVerified = true,
  showIdentity = true,
  phoneLocked = false,
  positionLocked = false,
  birthDateLocked = false,
  submitLabel,
  isSubmitting = false,
}: BiodataStageProps) {
  const [phoneError, setPhoneError] = useState('');
  const [positionError, setPositionError] = useState('');
  const [birthDateError, setBirthDateError] = useState('');
  const ring = { '--tw-ring-color': brandColor } as React.CSSProperties;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = openingFormErrors({
      phone: phoneNumber,
      position,
      birthDate: dateOfBirth,
      phoneLocked,
      positionLocked,
      birthDateLocked,
    });
    setPhoneError(errors.phone || '');
    setPositionError(errors.position || '');
    setBirthDateError(errors.birthDate || '');
    if (errors.phone || errors.position || errors.birthDate) return;
    onSubmit(e);
  };

  return (
    <div className="flex flex-col max-w-md w-full animate-fadeUp">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">
          {showIdentity ? 'Data Diri Peserta' : 'Data Sebelum Memulai'}
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          {showIdentity
            ? 'Lengkapi informasi data diri Anda sebelum memulai pengerjaan tes.'
            : 'Isi posisi, nomor telepon, dan tanggal lahir Anda. Data yang sudah tersimpan tidak perlu diisi ulang.'}
        </p>
      </div>
      <Card>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {showIdentity && (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between ml-1">
                  <label htmlFor="biodata-email" className="text-xs font-bold text-slate-500 uppercase">
                    Email Terverifikasi
                  </label>
                  {isGoogleVerified && (
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Google SSO Verified
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="biodata-email"
                    type="email"
                    required
                    readOnly={isGoogleVerified}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full border rounded-xl px-4 py-3.5 text-sm outline-none transition-all ${
                      isGoogleVerified ? 'bg-slate-50 text-slate-600 border-slate-200 cursor-not-allowed' : 'border-slate-200'
                    }`}
                    placeholder="nama@email.com"
                  />
                  {isGoogleVerified && <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="biodata-name" className="text-xs font-bold text-slate-500 uppercase ml-1">
                  Nama Lengkap
                </label>
                <input
                  id="biodata-name"
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3.5 text-sm outline-none focus:ring-2 transition-all"
                  style={ring}
                  placeholder="Nama Lengkap Sesuai KTP"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label htmlFor="biodata-phone" className="text-xs font-bold text-slate-500 uppercase ml-1">
              No. Telepon
            </label>
            <div className="relative">
              <input
                id="biodata-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required={!phoneLocked}
                readOnly={phoneLocked}
                aria-readonly={phoneLocked || undefined}
                aria-invalid={phoneError ? true : undefined}
                aria-describedby={phoneError ? 'biodata-phone-error' : undefined}
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneError('');
                  setPhoneNumber(e.target.value);
                }}
                maxLength={24}
                className={`w-full border rounded-xl px-4 py-3.5 text-sm outline-none focus:ring-2 transition-all ${
                  phoneLocked ? 'bg-slate-50 text-slate-600 border-slate-200 cursor-not-allowed pr-10' : 'border-slate-200'
                }`}
                style={ring}
                placeholder="Contoh: 081234567890 atau +6281234567890"
              />
              {phoneLocked && <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />}
            </div>
            {phoneLocked ? (
              <p className="text-[11px] text-slate-400 ml-1">Sudah tersimpan</p>
            ) : null}
            {phoneError ? (
              <p id="biodata-phone-error" className="text-xs text-red-600 ml-1">
                {phoneError}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="biodata-position" className="text-xs font-bold text-slate-500 uppercase ml-1">
              Posisi (Level Posisi)
            </label>
            <div className="relative">
              <input
                id="biodata-position"
                type="text"
                autoComplete="organization-title"
                required={!positionLocked}
                readOnly={positionLocked}
                aria-readonly={positionLocked || undefined}
                aria-invalid={positionError ? true : undefined}
                aria-describedby={positionError ? 'biodata-position-error' : undefined}
                value={position}
                onChange={(e) => {
                  setPositionError('');
                  setPosition(e.target.value);
                }}
                maxLength={255}
                className={`w-full border rounded-xl px-4 py-3.5 text-sm outline-none focus:ring-2 transition-all ${
                  positionLocked ? 'bg-slate-50 text-slate-600 border-slate-200 cursor-not-allowed pr-10' : 'border-slate-200'
                }`}
                style={ring}
                placeholder="Contoh: Supervisor Operasional"
              />
              {positionLocked && <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />}
            </div>
            {positionLocked ? (
              <p className="text-[11px] text-slate-400 ml-1">Sudah tersimpan</p>
            ) : null}
            {positionError ? (
              <p id="biodata-position-error" className="text-xs text-red-600 ml-1">
                {positionError}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="biodata-birth-date" className="text-xs font-bold text-slate-500 uppercase ml-1">
              Tanggal Lahir
            </label>
            <div className="relative">
              <input
                id="biodata-birth-date"
                type="date"
                autoComplete="bday"
                required={!birthDateLocked}
                readOnly={birthDateLocked}
                aria-readonly={birthDateLocked || undefined}
                aria-invalid={birthDateError ? true : undefined}
                aria-describedby={birthDateError ? 'biodata-birth-date-error' : undefined}
                value={dateOfBirth}
                onChange={(e) => {
                  if (birthDateLocked) return;
                  setBirthDateError('');
                  setDateOfBirth(e.target.value);
                }}
                className={`w-full border rounded-xl px-4 py-3.5 text-sm outline-none focus:ring-2 transition-all ${
                  birthDateLocked ? 'bg-slate-50 text-slate-600 border-slate-200 cursor-not-allowed pr-10' : 'border-slate-200'
                }`}
                style={ring}
              />
              {birthDateLocked && <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />}
            </div>
            {birthDateLocked ? (
              <p className="text-[11px] text-slate-400 ml-1">Sudah tersimpan</p>
            ) : (
              <p className="text-[11px] text-slate-400 ml-1">Usia saat ini harus 10 sampai 100 tahun.</p>
            )}
            {birthDateError ? (
              <p id="biodata-birth-date-error" className="text-xs text-red-600 ml-1">
                {birthDateError}
              </p>
            ) : null}
          </div>

          {showIdentity && (
            <div className="space-y-1.5">
              <label htmlFor="biodata-nik" className="text-xs font-bold text-slate-500 uppercase ml-1">
                No. Identitas / NIK / NIM (Opsional)
              </label>
              <input
                id="biodata-nik"
                type="text"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3.5 text-sm outline-none focus:ring-2 transition-all"
                style={ring}
                placeholder="Nomor KTP / NIK / Kartu Pelajar"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full text-white font-bold py-4 rounded-2xl shadow-md mt-4 transition-all hover:opacity-90 disabled:opacity-70"
            style={{ backgroundColor: brandColor }}
          >
            {submitLabel || 'Mulai Sesi Ujian Asesmen ➔'}
          </button>
        </form>
      </Card>
    </div>
  );
}
