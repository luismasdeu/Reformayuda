"""Informe de Google Search Console de obrayuda.es (solo lectura).

Usa la cuenta de servicio de Firebase (secreto FIREBASE_SERVICE_ACCOUNT). Para que funcione, esa cuenta tiene que
estar añadida como usuario en Search Console (Ajustes → Usuarios y permisos) y la API «Google Search Console API»
activada en su proyecto de Google Cloud. Si falta algo, el script lo dice y enseña qué correo hay que añadir.
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

from google.oauth2 import service_account
from google.auth.transport.requests import Request

SITIOS = ["sc-domain:obrayuda.es", "https://obrayuda.es/"]
API = "https://searchconsole.googleapis.com/webmasters/v3"


def llamar(token, metodo, url, cuerpo=None):
    req = urllib.request.Request(url, method=metodo, headers={"Authorization": f"Bearer {token}",
                                                              "Content-Type": "application/json"},
                                 data=json.dumps(cuerpo).encode() if cuerpo is not None else None)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read() or b"{}")


def consulta(token, sitio, dims, dias=28, filas=50):
    fin = dt.date.today() - dt.timedelta(days=2)
    ini = fin - dt.timedelta(days=dias - 1)
    c = {"startDate": ini.isoformat(), "endDate": fin.isoformat(), "dimensions": dims, "rowLimit": filas}
    url = f"{API}/sites/{urllib.parse.quote(sitio, safe='')}/searchAnalytics/query"
    return llamar(token, "POST", url, c).get("rows", [])


def tabla(titulo, filas, n=50):
    print(f"\n## {titulo}")
    if not filas:
        print("(sin datos)")
        return
    print("clics | impresiones | CTR | posición | clave")
    for f in filas[:n]:
        print(f"{f['clicks']:>5.0f} | {f['impressions']:>11.0f} | {f['ctr']*100:4.1f}% | {f['position']:6.1f} | {' · '.join(f['keys'])}")


def main():
    info = json.loads(os.environ["FIREBASE_SERVICE_ACCOUNT"])
    print("Cuenta de servicio:", info.get("client_email"))
    cred = service_account.Credentials.from_service_account_info(
        info, scopes=["https://www.googleapis.com/auth/webmasters.readonly"])
    cred.refresh(Request())
    token = cred.token
    try:
        sitios = [s["siteUrl"] for s in llamar(token, "GET", f"{API}/sites").get("siteEntry", [])]
    except urllib.error.HTTPError as ex:
        cuerpo = ex.read().decode("utf-8", "replace")
        print("No puedo leer Search Console:", ex.code, cuerpo[:600])
        if "SERVICE_DISABLED" in cuerpo or "has not been used" in cuerpo:
            print("→ Hay que activar la «Google Search Console API» en el proyecto de Google Cloud de Firebase.")
        sys.exit(1)
    print("Propiedades a las que tengo acceso:", sitios or "ninguna")
    sitio = next((s for s in SITIOS if s in sitios), None)
    if not sitio:
        print(f"→ Añade {info.get('client_email')} como usuario (permiso «Restringido») en la propiedad obrayuda.es.")
        sys.exit(1)
    print("Uso:", sitio)

    tabla("Por días (últimos 28)", sorted(consulta(token, sitio, ["date"]), key=lambda f: f["keys"]), 28)
    tabla("Consultas (últimos 90 días)", consulta(token, sitio, ["query"], dias=90, filas=200), 200)
    tabla("Páginas (últimos 90 días)", consulta(token, sitio, ["page"], dias=90, filas=100), 100)
    tabla("Consulta + página (90 días)", consulta(token, sitio, ["query", "page"], dias=90, filas=150), 150)
    tabla("Dispositivo (90 días)", consulta(token, sitio, ["device"], dias=90))
    tabla("País (90 días)", consulta(token, sitio, ["country"], dias=90), 10)

    try:
        mapas = llamar(token, "GET", f"{API}/sites/{urllib.parse.quote(sitio, safe='')}/sitemaps").get("sitemap", [])
        print("\n## Sitemaps")
        for m in mapas:
            cont = "; ".join(f"{c.get('type')}: {c.get('submitted')} enviadas" for c in m.get("contents", []))
            print(m.get("path"), "| último:", m.get("lastDownloaded"), "| errores:", m.get("errors"),
                  "| avisos:", m.get("warnings"), "|", cont)
    except urllib.error.HTTPError as ex:
        print("Sitemaps:", ex.code)

    sm = urllib.request.urlopen("https://obrayuda.es/sitemap.xml", timeout=30).read().decode()
    urls = re.findall(r"<loc>([^<]+)</loc>", sm)
    print(f"\n## Indexación ({len(urls)} URL del sitemap)")
    for u in urls:
        try:
            r = llamar(token, "POST", "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                       {"inspectionUrl": u, "siteUrl": sitio, "languageCode": "es"})
            i = r.get("inspectionResult", {}).get("indexStatusResult", {})
            print(f"{i.get('coverageState', '?')} | {(i.get('lastCrawlTime') or '-')[:10]} | {u}")
        except urllib.error.HTTPError as ex:
            print(f"error {ex.code} | {u}")


if __name__ == "__main__":
    main()
