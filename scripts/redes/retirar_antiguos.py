#!/usr/bin/env python3
"""Borra de Facebook y YouTube los reels con la voz antigua (publicados hasta el 22/12/2026).

  python scripts/redes/retirar_antiguos.py ver      → solo enseña lo que borraría y qué permisos hay
  python scripts/redes/retirar_antiguos.py borrar   → borra (no se puede deshacer)
Instagram no deja borrar ni archivar desde fuera: se hace a mano en la app.
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import redes  # noqa: E402
from shorts import token_youtube  # noqa: E402

HASTA = "2026-12-22"


def uno(nombre):
    """Borra de Facebook la última publicación de un reel y lo deja libre para volver a publicarlo."""
    reg = redes.leer_registro()
    p = [p for p in reg["publicadas"] if p.get("formato") == "reel" and p["nombre"] == nombre][-1]
    token = os.environ["META_PAGE_TOKEN"].strip()
    pagina = redes.graph("GET", "me", token, fields="id,name")
    if "obrayuda" not in pagina["name"].lower():
        sys.exit(f"El token es de «{pagina['name']}», no de Obrayuda. No borro nada.")
    redes.graph("DELETE", p["facebook"], token)
    print("Borrado de Facebook:", p["fecha"], p["nombre"], p["facebook"])
    p["facebook_borrado"] = True
    reg["publicadas"].remove(p)
    reg.setdefault("archivadas", []).append(p)
    redes.REGISTRO.write_text(json.dumps(reg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    if sys.argv[1:2] == ["uno"]:
        return uno(sys.argv[2])
    borrar = sys.argv[1:2] == ["borrar"]
    reg = redes.leer_registro()
    viejos = [p for p in reg["publicadas"] + reg.get("archivadas", []) if p.get("formato") == "reel" and p["fecha"] <= HASTA]
    fb = {p["facebook"]: p for p in viejos if p.get("facebook") and not p.get("facebook_borrado")}
    yt = {p["youtube"]: p for p in viejos if p.get("youtube") and not p.get("youtube_borrado")}
    print(f"A borrar: {len(fb)} de Facebook y {len(yt)} de YouTube")

    token = os.environ["META_PAGE_TOKEN"].strip()
    pagina = redes.graph("GET", "me", token, fields="id,name")
    if "obrayuda" not in pagina["name"].lower():
        sys.exit(f"El token es de «{pagina['name']}», no de Obrayuda. No borro nada.")

    try:
        acceso = token_youtube()
        with urllib.request.urlopen("https://oauth2.googleapis.com/tokeninfo?" + urllib.parse.urlencode({"access_token": acceso}), timeout=30) as r:
            permisos = json.loads(r.read()).get("scope", "")
    except (RuntimeError, KeyError, urllib.error.HTTPError) as ex:
        acceso, permisos = None, f"sin acceso ({str(ex)[:200]})"
    print("Permisos de YouTube:", permisos)

    if borrar:
        for i, p in fb.items():
            try:
                redes.graph("DELETE", i, token)
                p["facebook_borrado"] = True
                print("Borrado de Facebook:", p["fecha"], p["nombre"])
            except RuntimeError as ex:
                print("NO se pudo borrar de Facebook", p["nombre"], str(ex)[:200])
        for i, p in yt.items():
            if not acceso:
                break
            try:
                urllib.request.urlopen(urllib.request.Request(f"https://www.googleapis.com/youtube/v3/videos?id={i}", method="DELETE",
                                                              headers={"Authorization": f"Bearer {acceso}"}), timeout=30).read()
                p["youtube_borrado"] = True
                print("Borrado de YouTube:", p["fecha"], p["nombre"])
            except urllib.error.HTTPError as ex:
                print("NO se pudo borrar de YouTube", p["nombre"], ex.code, ex.read().decode(errors="replace")[:160].replace("\n", " "))
        redes.REGISTRO.write_text(json.dumps(reg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    else:
        for p in yt.values():
            print(f"  YouTube {p['fecha']} {p['nombre']} https://youtube.com/shorts/{p['youtube']}")

    # Por si hay algún vídeo antiguo en la página que no esté apuntado (solo se enseña)
    try:
        quedan = [v for v in redes.graph("GET", f"{pagina['id']}/video_reels", token, fields="id,created_time,description", limit=100).get("data", [])
                  if v.get("created_time", "9") < "2026-12-23"]
        print("Reels antiguos que Facebook sigue mostrando:", len(quedan), [v["id"] for v in quedan][:40])
        for v in quedan:
            print("  Suelto:", v["created_time"][:10], (v.get("description") or "")[:80].replace("\n", " "))
            if borrar:
                redes.graph("DELETE", v["id"], token)
                print("Borrado de Facebook (suelto):", v["id"])
    except RuntimeError as ex:
        print("No he podido listar los reels de Facebook:", str(ex)[:200])


if __name__ == "__main__":
    main()
