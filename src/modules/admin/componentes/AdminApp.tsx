"use client";

import { useState, type FormEvent } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { btn } from "@/modules/ui/estilos";
import { Editor } from "./Editor";

interface EstadoSesion {
  modo: "abierto" | "protegido" | "deshabilitado";
  autenticado: boolean;
  almacen: "supabase" | "archivo";
}

async function leerSesion(): Promise<EstadoSesion> {
  const r = await fetch("/api/admin/sesion", { cache: "no-store" });
  if (!r.ok) throw new Error("sesión");
  return (await r.json()) as EstadoSesion;
}

function Login({ alEntrar }: { alEntrar: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const r = await fetch("/api/admin/sesion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      if (r.ok) alEntrar();
      else setError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "No se pudo iniciar sesión.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="sobre-claro grid min-h-dvh place-items-center bg-papel p-4 text-tinta">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4 rounded-2xl border-b-8 border-oro bg-white p-6 shadow-xl">
        <h1 className="text-2xl font-bold text-oro-profundo">Administración</h1>
        <p className="text-sm text-gris">Editor del mapa de la guía 3D. Escribe la contraseña de administrador.</p>
        <label className="block text-sm font-bold">
          Contraseña
          <input type="password" autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-gris-claro px-3 py-2 font-normal" />
        </label>
        {error ? (
          <p role="alert" className="text-sm font-bold text-rojo">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={enviando || !password} className={`${btn.claroPrimario} w-full`}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}

function AdminContenido() {
  const sesion = useQuery({ queryKey: ["admin-sesion"], queryFn: leerSesion });
  const s = sesion.data;

  if (sesion.isError) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="space-y-3">
          <p className="text-rojo">No se pudo comprobar el acceso.</p>
          <button type="button" className={btn.claroPrimario} onClick={() => void sesion.refetch()}>
            Reintentar
          </button>
        </div>
      </main>
    );
  }
  if (!s) return <main className="grid min-h-dvh place-items-center text-gris">Cargando…</main>;
  if (s.modo === "deshabilitado") {
    return (
      <main className="grid min-h-dvh place-items-center bg-papel p-6 text-center text-tinta">
        <div className="max-w-md space-y-2">
          <h1 className="text-2xl font-bold text-oro-profundo">Administración deshabilitada</h1>
          <p>Define la variable de entorno <code className="rounded bg-arena px-1">ADMIN_PASSWORD</code> en el servidor y vuelve a desplegar.</p>
        </div>
      </main>
    );
  }
  if (!s.autenticado) return <Login alEntrar={() => void sesion.refetch()} />;
  return (
    <Editor
      sesion={s}
      alSalir={async () => {
        await fetch("/api/admin/sesion", { method: "DELETE" });
        void sesion.refetch();
      }}
    />
  );
}

/** Entrada del administrador: comprueba el acceso y muestra el editor. */
export function AdminApp() {
  const [cliente] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } }));
  return (
    <QueryClientProvider client={cliente}>
      <AdminContenido />
    </QueryClientProvider>
  );
}
