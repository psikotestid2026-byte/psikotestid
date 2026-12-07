import { notFound } from 'next/navigation';
import ClinicianScoreClient from './ClinicianScoreClient';

export default async function ClinicianScorePage({
  params,
}: {
  params: Promise<{ participantId: string }> | { participantId: string };
}) {
  const resolved = await params;
  const participantId = Number(resolved.participantId);
  if (!participantId) notFound();
  return <ClinicianScoreClient participantId={participantId} />;
}
