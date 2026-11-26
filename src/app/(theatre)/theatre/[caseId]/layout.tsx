import { Brand } from "@/components/shared/brand";
import { ScreenMenu } from "@/components/layout/screen-menu";
import { AppDataProvider } from "@/lib/store";

// Theatre screens: no sidebar, true black. Display and nurse pages render inside this.
export default async function TheatreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ caseId: string }>;
}) {
  const { caseId } = await params;
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-4 px-4 py-3">
        <Brand href="/dashboard" />
        <ScreenMenu caseId={caseId} className="ml-auto" />
      </header>
      <main className="mx-auto max-w-[1920px] px-4 pb-10">
        <AppDataProvider>{children}</AppDataProvider>
      </main>
    </div>
  );
}
