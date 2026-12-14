import { setRequestLocale } from "next-intl/server";
import { GuiaApp } from "@/modules/ui/componentes/GuiaApp";

export default async function Pagina({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <GuiaApp />;
}
