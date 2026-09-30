import RoomProjection from '@/components/RoomProjection';
import { roomCode } from '@/lib/room-invite';

export const metadata = { title: 'Convite da turma · Missão COMETA' };

export default async function InvitePage({ searchParams }: {
  searchParams: Promise<{ sala?: string | string[] }>;
}) {
  const params = await searchParams;
  return <RoomProjection code={roomCode(params.sala)}/>;
}
