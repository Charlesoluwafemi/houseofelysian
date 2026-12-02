
import Link from "next/link";
import { ReactNode } from "react";

interface InfoPageProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function InfoPage({
  title,
  subtitle,
  children,
}: InfoPageProps) {
  return (
    <main className="min-h-screen bg-[#9B7BC1] text-white">
      <section className="bg-[#9B7BC1] px-6 py-16 text-center text-white sm:py-20">
        <p className="mb-3 text-xs font-semibold tracking-[0.3em] text-white">
          EVERYTHING HAIR & CO.
        </p>

        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          {title}
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white">
          {subtitle}
        </p>
      </section>

      <article className="mx-auto max-w-4xl px-6 py-12 text-white sm:py-16">
        <div className="space-y-8 text-sm leading-8 text-white sm:text-base">
          {children}
        </div>

        <div className="mt-12 border-t border-white/50 pt-6">
          <Link
            href="/"
            className="font-semibold text-white underline underline-offset-4 hover:opacity-80"
          >
            ← Back to Home
          </Link>
        </div>
      </article>
    </main>
  );
}

