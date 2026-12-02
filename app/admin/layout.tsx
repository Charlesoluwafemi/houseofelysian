
import { requireAdmin } from "@/lib/admin";
import AdminNavigation from "./AdminNavigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-[#fffaf8] lg:flex">
      <AdminNavigation />

      <div className="min-w-0 flex-1">
        <main className="px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-9">
          <div className="mx-auto w-full max-w-[1600px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
