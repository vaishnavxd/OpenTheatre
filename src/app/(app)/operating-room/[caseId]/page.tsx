import { redirect } from "next/navigation";

// The live theatre console is the wall display: every link to a room's console lands there.
export default async function OperatingRoomConsole({ params }: { params: Promise<{ caseId: string }> }) {
  redirect(`/theatre/${(await params).caseId}/display`);
}
