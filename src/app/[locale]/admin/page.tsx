import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AdminApp } from "@/modules/admin/componentes/AdminApp";

export const metadata: Metadata = { title: "Administración · Guía 3D", robots: { index: false, follow: false } };

export default async function Admin({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AdminApp />;
}
