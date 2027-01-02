'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { ScreeningResultCards } from '@/components/reports/ScreeningResultCards';
import { SswResultCards } from '@/components/reports/SswResultCards';
import { CLINICIAN_PENDING_STATUS, isClinicianAdministered, isHiddenSrqReportItem, screeningSummaryText } from '@/lib/scoring/screening';
import { formatRankedChoiceAnswer, sswSummaryText } from '@/lib/scoring/ssw';
import { mathEnduranceSummaryText } from '@/lib/scoring/mathEndurance';
import { MathEnduranceResultCards } from '@/components/reports/MathEnduranceResultCards';
import { testDisplayInitial, testDisplayName, testShortLabel } from '@/lib/testDisplayNames';
import { Badge } from '@/components/ui/Badge';
import { ActionPillLink } from '@/components/ui/Button';
import {
  ArrowLeft,
  Download,
  BrainCircuit,
  User,
  Mail,
  Calendar,
  CheckCircle,
  AlertTriangle,
  History,
  CheckCircle2,
  Clock,
  Building,
  FileQuestion,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { DiscThreeCharts } from '@/components/reports/DiscCharts';
import { CandidateInfoList } from '@/components/reports/CandidateInfoList';
import { DiscScoreResult } from '@/lib/scoring/disc';
import { findDiscTypeInfo, DISC_MAIN_TRAITS, DiscMainTrait } from '@/lib/scoring/disc_dictionary';
interface ParticipantDetailViewProps {
  participantData: any;
  participantId: number;
}

export function ParticipantDetailView({ participantData, participantId }: ParticipantDetailViewProps) {
  const candidate = participantData?.participant || {};
  const currentTestResults = participantData?.current_test_results || [];
  const assignedTests = participantData?.assigned_tests || [];
  const pendingClinician = assignedTests.filter((test: any) => {
    if (!isClinicianAdministered(test)) return false;
    return !currentTestResults.some((result: any) => String(result.test_code || '').toLowerCase() === String(test.test_code || '').toLowerCase());
  });
  const cumulativeHistory = participantData?.cumulative_history || [];
  const questionsByTest = participantData?.questions_by_test || {};

  const [activeTestAccordion, setActiveTestAccordion] = useState<number | null>(
    currentTestResults.length > 0 ? Number(currentTestResults[0].test_id) : null
  );

  const discResult = currentTestResults.find((r: any) => r.scoring_data && r.scoring_data.g1);
  const scoring: DiscScoreResult | null = discResult?.scoring_data || null;

  const enneagramResult = currentTestResults.find((r: any) => r.test_code?.toLowerCase() === 'enneagram' && r.scoring_data);
  const enneagramScoring = enneagramResult?.scoring_data || null;

  const renderAnswerValue = (q: any, rawAns: any) => {
    if (rawAns === undefined || rawAns === null || rawAns === '') {
      return <span className="text-slate-400 italic font-mono text-[11px]">Tidak dijawab</span>;
    }

    if (Array.isArray(rawAns) || q?.question_type === 'ranked_choice') {
      const ranked = formatRankedChoiceAnswer(rawAns);
      if (ranked) {
        return <span className="inline-block px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold rounded-lg text-xs">{ranked}</span>;
      }
    }

    if (typeof rawAns === 'object' && ('K' in rawAns || 'P' in rawAns)) {
      const options = q?.question_data?.options || [];
      const kIndex = rawAns.K;
      const pIndex = rawAns.P;
      const kText = options[kIndex] ?? `Pilihan ${kIndex + 1}`;
      const pText = options[pIndex] ?? `Pilihan ${pIndex + 1}`;

      return (
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
              PALING SESUAI (P):
            </span>
            <span className="font-semibold text-slate-900">{pText}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
              KURANG SESUAI (K):
            </span>
            <span className="font-semibold text-slate-900">{kText}</span>
          </div>
        </div>
      );
    }

    if (typeof rawAns === 'object') {
      return (
        <pre className="text-[11px] font-mono bg-slate-100 p-2 rounded text-slate-800">
          {JSON.stringify(rawAns, null, 2)}
        </pre>
      );
    }

    return (
      <span className="inline-block px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold rounded-lg text-xs">
        {String(rawAns)}
      </span>
    );
  };

  return (
    <div className="w-full space-y-6 animate-fadeUp">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center justify-between">
        <ActionPillLink href="/clients/participants" size="sm" variant="outline" icon={<ArrowLeft className="w-4 h-4" />}>
          Kembali ke Daftar Hasil Kandidat
        </ActionPillLink>
      </div>

      {/* Candidate Profile Header Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/30 text-emerald-300 px-3 py-0.5 rounded-full border border-emerald-400/30">
              Laporan Individu Kandidat
            </span>
            <span className="text-xs text-indigo-300 font-mono">
              Sesi: {candidate.campaign_title || '-'}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">{candidate.full_name}</h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
            <span className="flex items-center gap-1.5 font-mono">
              <Mail className="w-3.5 h-3.5 text-indigo-400" /> {candidate.email}
            </span>
            {candidate.phone_number && (
              <span className="flex items-center gap-1.5 font-mono">
                📱 {candidate.phone_number}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-indigo-400" /> {candidate.company_name}
            </span>
          </div>
        </div>

        {/* Action Button Header */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <ActionPillLink
            href={`/api/reports/participant/${candidate.id || participantId}/answers/pdf`}
            target="_blank"
            rel="noreferrer"
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-700"
            icon={<Download className="w-4 h-4" />}
          >
            Download PDF Rincian Jawaban Soal
          </ActionPillLink>

          <ActionPillLink
            href={`/api/reports/participant/${candidate.id || participantId}/pdf`}
            target="_blank"
            rel="noreferrer"
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700"
            icon={<Download className="w-4 h-4" />}
          >
            Download PDF Report Resmi
          </ActionPillLink>

          <ActionPillLink
            href={`/api/reports/participant/${candidate.id || participantId}/pdf?hideRecommendation=1`}
            target="_blank"
            rel="noreferrer"
            size="sm"
            variant="secondary"
            icon={<Download className="w-4 h-4" />}
          >
            PDF tanpa rekomendasi
          </ActionPillLink>
        </div>
      </div>

      <CandidateInfoList participant={candidate} />

      {/* SECTION A: Rekapitulasi & Riwayat Campaign Kandidat (Per Orang / Cumulative History) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="space-y-0.5">
            <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600" /> Rekapitulasi & Riwayat Tes Candidate Per Orang
            </h3>
            <p className="text-xs text-slate-500">
              Riwayat partisipasi kandidat ini dalam berbagai sesi campaign & tes psikotes perusahaan Anda.
            </p>
          </div>
          <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-200">
            Total Sesi: {cumulativeHistory.length} Campaign
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3">Tanggal Sesi</th>
                <th className="p-3">Nama Campaign Sesi Tes</th>
                <th className="p-3">Instrumen Tes & Hasil Skor</th>
                <th className="p-3">Status Ujian</th>
              </tr>
            </thead>
            <tbody>
              {cumulativeHistory.map((item: any, idx: number) => {
                const results = Array.isArray(item.test_results)
                  ? item.test_results
                  : typeof item.test_results === 'string'
                  ? JSON.parse(item.test_results)
                  : [];

                return (
                  <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-mono text-slate-500">
                      {new Date(item.created_at).toLocaleDateString('id-ID')}
                    </td>

                    <td className="p-3 font-bold text-slate-900">
                      {item.campaign_title}
                      {item.campaign_id === candidate.campaign_id && (
                        <span className="ml-2 text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-md font-bold">
                          Sesi Aktif Ini
                        </span>
                      )}
                    </td>

                    <td className="p-3">
                      {results.length === 0 ? (
                        <span className="text-slate-400 italic">Belum Ada Skor</span>
                      ) : (
                        <div className="space-y-1">
                          {results.map((r: any, rIdx: number) => {
                            const sc = r.scoring_data;
                            let labelStr = '';
                            let isDone = false;

                            if (sc?.dominantLabel) {
                              if (r.test_code?.toLowerCase() === 'enneagram') {
                                labelStr = `${sc.dominantLabel} (${sc.dominantInfo?.name || 'Seri'})`;
                              } else {
                                labelStr = `${sc.dominantLabel} (${sc.dominantType})`;
                              }
                              isDone = true;
                            } else if (screeningSummaryText(r.test_code, sc)) {
                              labelStr = screeningSummaryText(r.test_code, sc) || 'Selesai';
                              isDone = true;
                            } else if (sswSummaryText(r.test_code, sc)) {
                              labelStr = sswSummaryText(r.test_code, sc) || 'Selesai';
                            } else if (mathEnduranceSummaryText(r.test_code, sc)) {
                              labelStr = mathEnduranceSummaryText(r.test_code, sc) || 'Selesai';
                              isDone = true;
                            } else if (sc?.score || sc?.wptScore) {
                              labelStr = `Skor: ${sc.score || sc.wptScore}`;
                              isDone = true;
                            } else if (sc || item.status === 'COMPLETED') {
                              labelStr = 'Selesai (Jawaban Tersimpan)';
                              isDone = true;
                            } else {
                              labelStr = 'Sedang Dikerjakan';
                              isDone = false;
                            }

                            return (
                              <div key={rIdx} className="flex items-center gap-2">
                                <span className="font-mono font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-200 text-[10px]">
                                  {testShortLabel(r.test_code, r.test_name)}
                                </span>
                                <span className={`font-bold text-[11px] ${isDone ? 'text-emerald-700' : 'text-slate-400 italic'}`}>
                                  {labelStr}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>

                    <td className="p-3">
                      <Badge variant={item.status === 'COMPLETED' ? 'success' : 'warning'}>
                        {item.status === 'COMPLETED' ? 'SELESAI' : 'BELUM MENGERJAKAN'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ScreeningResultCards results={currentTestResults} />
      <SswResultCards results={currentTestResults} />
      <MathEnduranceResultCards results={currentTestResults} />
      {pendingClinician.length > 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {pendingClinician.map((test: any) => (
            <p key={test.test_code}>
              <span className="font-bold">{testDisplayName(test.test_code, test.test_name)}</span>: {CLINICIAN_PENDING_STATUS}
            </p>
          ))}
        </div>
      ) : null}

      {/* SECTION B: HASIL JAWABAN LENGKAP SEMUA TES & SEMUA PERTANYAAN */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-3">
          <div className="space-y-0.5">
            <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <FileQuestion className="w-5 h-5 text-indigo-600" /> Hasil Jawaban per Alat Tes & Pertanyaan
            </h3>
            <p className="text-xs text-slate-500">
              Rincian seluruh butir soal dan jawaban yang dipilih oleh kandidat untuk setiap instrumen tes yang dikerjakan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ActionPillLink
              href={`/api/reports/participant/${candidate.id || participantId}/answers/pdf`}
              target="_blank"
              rel="noreferrer"
              size="sm"
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Unduh PDF Jawaban
            </ActionPillLink>
            <span className="text-xs text-slate-500 font-medium font-mono hidden sm:inline">
              {currentTestResults.length} Alat Tes
            </span>
          </div>
        </div>

        {currentTestResults.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200">
            <FileQuestion className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">Belum ada hasil tes yang dikerjakan.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {currentTestResults.map((tr: any) => {
              const testId = Number(tr.test_id);
              const isOpen = activeTestAccordion === testId;
              const questions: any[] = questionsByTest[testId] || [];
              const rawAnswers = tr.raw_answers || {};
              const answeredCount = Object.keys(rawAnswers).length;

              return (
                <div key={tr.id} className="border border-slate-200 rounded-2xl overflow-hidden transition-all">
                  <button
                    type="button"
                    onClick={() => setActiveTestAccordion(isOpen ? null : testId)}
                    className="w-full p-4 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between gap-4 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs font-mono shrink-0">
                        {String(tr.test_code || '').toLowerCase() === 'msdt'
                          ? 'MSDT'
                          : testDisplayInitial(tr.test_code, tr.test_name)}
                      </div>
                      <div>
                        <h4 className="font-display font-bold text-sm text-slate-900">
                          {testDisplayName(tr.test_code, tr.test_name)}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {questions.length > 0 ? `${questions.length} Total Soal` : `${answeredCount} Jawaban Tersimpan`}
                          {' · '}
                          Diselesaikan pada {new Date(tr.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 px-2.5 py-1 rounded-lg">
                        {answeredCount} Terjawab
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="p-4 bg-white border-t border-slate-200 space-y-3">
                      {questions.length > 0 ? (
                        <div className="divide-y divide-slate-100">
                          {questions.map((q: any, qIdx: number) => {
                            if (isHiddenSrqReportItem(tr.test_code, q.order_number ?? qIdx + 1)) return null;
                            const keyZero = String(qIdx);
                            const keyOrder = String(q.order_number ?? qIdx + 1);
                            const rawAns = rawAnswers[keyZero] !== undefined ? rawAnswers[keyZero] : rawAnswers[keyOrder];

                            return (
                              <div key={q.id || qIdx} className="py-3 space-y-1.5">
                                <div className="flex items-start gap-2.5">
                                  <span className="font-mono font-bold text-indigo-600 text-xs mt-0.5 shrink-0 w-7 text-right">
                                    #{q.order_number ?? qIdx + 1}.
                                  </span>
                                  <div className="flex-1 space-y-1">
                                    {q.question_data?.text && (
                                      <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                                        {q.question_data.text}
                                      </p>
                                    )}

                                    {Array.isArray(q.question_data?.options) && (
                                      <div className="text-[11px] text-slate-500 flex flex-wrap gap-1.5 pt-0.5">
                                        <span className="font-medium text-slate-400">Pilihan:</span>
                                        {q.question_data.options.map((opt: string, optIdx: number) => (
                                          <span
                                            key={optIdx}
                                            className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600"
                                          >
                                            {opt}
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    <div className="pt-1.5 flex items-center gap-2">
                                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                        Jawaban Kandidat:
                                      </span>
                                      {renderAnswerValue(q, rawAns)}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {Object.entries(rawAnswers).map(([k, val], idx) => (
                            <div key={k} className="py-2.5 flex items-start gap-3 text-xs">
                              <span className="font-mono font-bold text-indigo-600 w-8 text-right shrink-0">
                                #{idx + 1}.
                              </span>
                              <div className="flex-1">
                                <span className="font-semibold text-slate-700">Soal Item {Number(k) + 1}</span>
                                <div className="pt-1">{renderAnswerValue(null, val)}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION C: Detail Report Analisis Hasil Tes (DISC Charts & Tables) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-indigo-600" /> Detail Laporan Hasil Analisis Asesmen Psikologi
          </h3>
        </div>

        {scoring ? (
          <>
            {/* Profile Banner */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-900 to-slate-900 text-white shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-300">Hasil Analisis DISC</span>
                  <h3 className="text-2xl font-bold font-display text-white mt-1">
                    {scoring.dominantLabel} — {scoring.dominantType}
                  </h3>
                  <p className="text-xs text-indigo-200 mt-1 max-w-xl">
                    Sub-Trait Utama: <strong>{scoring.subTraits?.g3 || '-'}</strong> (Graph 3 Change).
                    {scoring.hasStressPotential && (
                      <span className="inline-flex items-center gap-1 text-amber-300 ml-2 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" /> Terindikasi Penyesuaian Style (Stress Potential)
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 DISC SVG Charts */}
            <div>
              <h4 className="font-display font-bold text-slate-900 text-base mb-2">Tiga Grafik DISC (Most, Least, Change)</h4>
              <DiscThreeCharts g1={scoring.g1} g2={scoring.g2} g3={scoring.g3} />
            </div>

            {/* Score Breakdown Table */}
            <div>
              <h4 className="font-display font-bold text-slate-900 text-base mb-3">Tabel Ringkasan Skor Mentah & Konversi Grafik</h4>
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-xs text-center">
                  <thead className="bg-slate-100 text-slate-700 font-bold">
                    <tr>
                      <th className="py-3 px-4 text-left">Kategori / Dimensi</th>
                      <th className="py-3 px-4 text-red-600">D (Dominance)</th>
                      <th className="py-3 px-4 text-amber-600">I (Influence)</th>
                      <th className="py-3 px-4 text-emerald-600">S (Steadiness)</th>
                      <th className="py-3 px-4 text-blue-600">C (Compliance)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-slate-700">
                    <tr>
                      <td className="py-2.5 px-4 text-left font-sans font-semibold text-slate-800">Most (Paling)</td>
                      <td>{scoring.most.D}</td>
                      <td>{scoring.most.I}</td>
                      <td>{scoring.most.S}</td>
                      <td>{scoring.most.C}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 text-left font-sans font-semibold text-slate-800">Least (Kurang)</td>
                      <td>{scoring.least.D}</td>
                      <td>{scoring.least.I}</td>
                      <td>{scoring.least.S}</td>
                      <td>{scoring.least.C}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 text-left font-sans font-semibold text-slate-800">Change (Selisih)</td>
                      <td>{scoring.change.D}</td>
                      <td>{scoring.change.I}</td>
                      <td>{scoring.change.S}</td>
                      <td>{scoring.change.C}</td>
                    </tr>
                    <tr className="bg-slate-50 font-bold">
                      <td className="py-2.5 px-4 text-left font-sans font-bold text-slate-900">Graph 1 (MOST)</td>
                      <td className="text-red-600">{scoring.g1.D}</td>
                      <td className="text-amber-600">{scoring.g1.I}</td>
                      <td className="text-emerald-600">{scoring.g1.S}</td>
                      <td className="text-blue-600">{scoring.g1.C}</td>
                    </tr>
                    <tr className="bg-slate-50 font-bold">
                      <td className="py-2.5 px-4 text-left font-sans font-bold text-slate-900">Graph 2 (LEAST)</td>
                      <td className="text-red-600">{scoring.g2.D}</td>
                      <td className="text-amber-600">{scoring.g2.I}</td>
                      <td className="text-emerald-600">{scoring.g2.S}</td>
                      <td className="text-blue-600">{scoring.g2.C}</td>
                    </tr>
                    <tr className="bg-slate-50 font-bold">
                      <td className="py-2.5 px-4 text-left font-sans font-bold text-slate-900">Graph 3 (CHANGE)</td>
                      <td className="text-red-600">{scoring.g3.D}</td>
                      <td className="text-amber-600">{scoring.g3.I}</td>
                      <td className="text-emerald-600">{scoring.g3.S}</td>
                      <td className="text-blue-600">{scoring.g3.C}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Narrative Profile & Interpretations */}
            {(() => {
              const typeInfo = findDiscTypeInfo(scoring.dominantLabel);
              const mainDim = scoring.dominantLabel ? scoring.dominantLabel[0] : 'D';
              const mainTrait = DISC_MAIN_TRAITS[mainDim] as DiscMainTrait | undefined;

              if (!typeInfo && !mainTrait) return null;

              return (
                <div className="space-y-4">
                  {/* Recommended Roles Banner */}
                  {typeInfo && (
                    <div className="bg-gradient-to-r from-emerald-900 to-slate-900 p-6 rounded-2xl text-white shadow-sm border border-emerald-800 space-y-3">
                      <h4 className="font-display font-bold text-emerald-300 text-sm flex items-center gap-2">
                        💼 Proyeksi Penempatan Posisi / Profesi / Bidang Ideal
                      </h4>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {typeInfo.jobs.split(',').map((role, idx) => (
                          <span key={idx} className="bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 font-semibold px-3 py-1 rounded-xl text-xs">
                            {role.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {typeInfo && (
                      <div className="bg-indigo-50/60 p-5 rounded-2xl border border-indigo-100 space-y-3">
                        <h4 className="font-display font-bold text-indigo-950 text-sm flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-indigo-600" /> Deskripsi Profil Utama
                        </h4>
                        <p className="text-xs text-slate-700 leading-relaxed">{typeInfo.description}</p>
                      </div>
                    )}

                    {mainTrait && (
                      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                        <h4 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-600" /> Potret Diri & Lingkungan Ideal ({mainTrait.dimension})
                        </h4>
                        <div className="space-y-2 text-xs text-slate-700">
                          <div>
                            <strong className="text-slate-900">Potret Diri:</strong> {mainTrait.potretDiri}
                          </div>
                          <div>
                            <strong className="text-slate-900">Lingkungan Cocok:</strong> {mainTrait.lingkunganCocok}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Main Traits Detail */}
                  {mainTrait && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200 space-y-3">
                        <h4 className="font-display font-bold text-emerald-950 text-sm flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-600" /> Kelebihan & Kecenderungan
                        </h4>
                        <div className="space-y-2 text-xs">
                          <p className="text-slate-700"><strong className="text-emerald-800">Kelebihan:</strong> {mainTrait.kelebihan}</p>
                          <p className="text-slate-700"><strong className="text-emerald-800">Kecenderungan:</strong> {mainTrait.kecenderungan}</p>
                        </div>
                      </div>

                      <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200 space-y-3">
                        <h4 className="font-display font-bold text-amber-950 text-sm flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600" /> Kekurangan & Saran Perbaikan
                        </h4>
                        <div className="space-y-2 text-xs text-slate-700">
                          <p className="text-slate-700"><strong className="text-amber-800">Kekurangan:</strong> {mainTrait.kekurangan}</p>
                          <p className="text-slate-700"><strong className="text-amber-800">Saran Perbaikan:</strong> {mainTrait.saranPerbaikan}</p>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              );
            })()}


            {/* Development Recommendations */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
              <h4 className="font-display font-bold text-slate-900 text-sm mb-3">Saran & Catatan Pengelolaan HR</h4>
              <ul className="space-y-2 text-xs text-slate-700">
                {scoring.recommendations?.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>

          </>
        ) : !enneagramScoring ? (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200">
            <BrainCircuit className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-base">Belum Ada Hasil Tes DISC/Utama</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Kandidat ini belum menyelesaikan asesmen psikologi atau sedang mengerjakan.
            </p>
          </div>
        ) : null}
      </div>

      {/* SECTION B2: ENNEAGRAM */}
      {enneagramScoring && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-600" /> Detail Laporan Enneagram
            </h3>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-900 to-slate-900 text-white shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-300">Hasil Analisis Enneagram</span>
                <h3 className="text-2xl font-bold font-display text-white mt-1">
                  Tipe {enneagramScoring.dominantLabel} — {enneagramScoring.dominantInfo?.name || 'Seri'}
                </h3>
                <p className="text-xs text-emerald-200 mt-1 max-w-xl">
                  {enneagramScoring.wingCode ? `Wing: ${enneagramScoring.wingCode} — ${enneagramScoring.wingInfo?.label}` : 'Tidak ada Wing dominan'}
                </p>
              </div>
            </div>
          </div>

          {/* Breakdown Skor Tipe */}
          <div>
            <h4 className="font-display font-bold text-slate-900 text-base mb-3">Skor Berdasarkan 9 Tipe (Maksimal 60)</h4>
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-xs text-center">
                <thead className="bg-slate-100 text-slate-700 font-bold">
                  <tr>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                      <th key={n} className="py-3 px-2">Tipe {n}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-700">
                  <tr>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                      <td key={n} className={`py-2.5 px-2 ${enneagramScoring.scores[n] === enneagramScoring.maxScore ? 'font-bold text-indigo-600 bg-indigo-50/50' : ''}`}>
                        {enneagramScoring.scores[n] ?? 0}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Deskripsi */}
          {enneagramScoring.dominantInfo && (
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Deskripsi Profil Utama</h4>
                <p className="text-xs text-slate-700 text-justify leading-relaxed">{enneagramScoring.dominantInfo.description}</p>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Ciri-ciri Utama</h4>
                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {enneagramScoring.dominantInfo.traits.map((t: string, i: number) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            </div>
          )}

          {enneagramScoring.wingInfo && (
            <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100 space-y-4">
              <div>
                <h4 className="font-bold text-emerald-900 mb-1">Pengaruh Sayap (Wing: {enneagramScoring.wingCode})</h4>
                <p className="text-xs text-emerald-800 text-justify leading-relaxed">{enneagramScoring.wingInfo.description}</p>
              </div>
              <div>
                <h4 className="font-bold text-emerald-900 mb-1">Ciri-ciri Tambahan (Wing)</h4>
                <ul className="list-disc pl-4 text-xs text-emerald-800 space-y-1">
                  {enneagramScoring.wingInfo.traits.map((t: string, i: number) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
