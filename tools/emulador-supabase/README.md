# Emulador de Supabase sin Docker (solo para pruebas)

PostgreSQL 16 + PostgREST con *stubs* mínimos de `auth`, `storage` y `realtime`. Permite correr migraciones, RLS, el seed
y `npm run test:db` donde **no hay Docker** (entornos de generación, contenedores). **No sustituye a Supabase**: no incluye
GoTrue, Storage ni Realtime reales. En desarrollo normal y en el CI se usa `supabase start`.

```bash
sudo tools/emulador-supabase/instalar.sh        # una vez (Debian/Ubuntu, root)
tools/emulador-supabase/con-db.sh bash -c "npm run db:seed && npm run test:db"
```

* `con-db.sh` levanta todo, exporta `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`,
  `SUPABASE_DB_URL`, ejecuta tu comando en la raíz del repo y lo apaga.
* Es la única excepción a «SQL solo en migraciones» (`stub-supabase.sql`, ver ADR 0007).
* Las claves se firman con un secreto de pruebas público: **nunca** lo uses fuera de este arnés.
