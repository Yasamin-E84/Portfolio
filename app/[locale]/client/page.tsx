import { notFound } from "next/navigation";
import { isLocale } from "@/lib/content";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProjectDesk } from "@/components/ProjectDesk";
export const metadata = {
  title: "Client login · ورود مشتری",
  robots: { index: false, follow: false },
};
export default async function Client({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <>
      <Header locale={locale} />
      <main className="desk-page" id="main">
        <ProjectDesk locale={locale} client />
      </main>
      <Footer locale={locale} />
    </>
  );
}
