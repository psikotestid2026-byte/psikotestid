import { signIn } from 'next-auth/react';
import { UserCheck, ClipboardList, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { CLINICIAN_PENDING_STATUS, isClinicianAdministered } from '@/lib/scoring/screening';
import { testDisplayName } from '@/lib/testDisplayNames';

interface WelcomeStageProps {
  customer: any;
  tests: any[];
  onNext: () => void;
  brandColor: string;
  sessionUser?: any;
  clinicianTests?: any[];
  /** Label for a participant who already has a row. Data Diri still opens once before the first question. */
  ctaLabel?: string;
  isStarting?: boolean;
}

function durationLabel(test: any): string {
  if (isClinicianAdministered(test)) return CLINICIAN_PENDING_STATUS;
  const seconds = Number(test?.duration_sec || 0);
  if (!Number.isFinite(seconds) || seconds <= 0) return 'Tanpa batas waktu';
  return `±${Math.round(seconds / 60)} Menit`;
}

export function WelcomeStage({ customer, tests, clinicianTests = [], onNext, brandColor, sessionUser, ctaLabel, isStarting }: WelcomeStageProps) {
  const listed = [...tests, ...clinicianTests];
  const handleGoogleLogin = () => {
    signIn('google', { callbackUrl: window.location.href });
  };

  return (
    <div className="flex flex-col items-center text-center max-w-lg w-full animate-fadeUp">
      <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6 shadow-xl" style={{ background: brandColor }}>
        <UserCheck className="w-10 h-10 text-white" />
      </div>
      <h1 className="text-3xl font-extrabold text-slate-900 mb-3 tracking-tight font-display">Selamat Datang</h1>
      <p className="text-slate-500 mb-8 leading-relaxed">Anda diundang untuk mengikuti rangkaian asesmen oleh <strong className="text-slate-800">{customer?.company_name}</strong>.</p>
      
      <Card className="w-full text-left mb-8">
        <h3 className="font-bold text-slate-800 mb-4 text-xs uppercase tracking-widest flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-brand-600" /> Rangkaian Tes
        </h3>
        <div className="space-y-2">
          {listed.map((t: any, i: number) => (
            <div key={t.id} className="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-lg text-white flex items-center justify-center font-bold text-xs shrink-0" style={{ backgroundColor: brandColor }}>{i + 1}</div>
                <div className="text-sm font-bold text-slate-800">{testDisplayName(t.code, t.name)}</div>
              </div>
              <div className={`text-[10px] font-bold text-right ${isClinicianAdministered(t) ? 'text-amber-700' : 'text-slate-400'}`}>
                {durationLabel(t)}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {sessionUser ? (
        <button 
          onClick={onNext} 
          disabled={isStarting}
          className="w-full text-white font-bold py-4 rounded-2xl text-base shadow-lg flex items-center justify-center gap-2 group transition-all hover:opacity-90 disabled:opacity-70" 
          style={{ backgroundColor: brandColor }}
        >
          {ctaLabel || 'Isi Data Diri & Mulai Asesmen'} <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      ) : (
        <button 
          onClick={handleGoogleLogin} 
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-2xl text-base shadow-lg flex items-center justify-center gap-2 group transition-all"
        >
          <img
            src="/icons/google-color.svg"
            className="w-5 h-5 bg-white p-0.5 rounded-full"
            alt="Google"
          />
          Mulai Asesmen (Login Google SSO) <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      )}
    </div>
  );
}
