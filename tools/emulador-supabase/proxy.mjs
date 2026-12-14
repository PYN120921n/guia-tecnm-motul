// Emula el gateway de Supabase: /rest/v1/* -> PostgREST (sin el prefijo).
import http from "node:http";
const destino = { host: "127.0.0.1", port: 3000 };
http
  .createServer((req, res) => {
    const url = (req.url ?? "/").replace(/^\/rest\/v1/, "") || "/";
    const p = http.request({ ...destino, path: url, method: req.method, headers: req.headers }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    });
    p.on("error", (e) => {
      res.writeHead(502);
      res.end(String(e));
    });
    req.pipe(p);
  })
  .listen(54321, "127.0.0.1");
