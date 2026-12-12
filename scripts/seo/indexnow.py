"""Avisa a Bing (y a los buscadores que usan IndexNow, del que bebe la búsqueda de ChatGPT) de las páginas que han
cambiado hoy, para que las vuelvan a leer enseguida. La clave es pública a propósito: está en web/5e5afdaab6e0ee6273b55dbb54fbc911.txt."""
import datetime as dt
import json
import urllib.request
from pathlib import Path

CLAVE = "5e5afdaab6e0ee6273b55dbb54fbc911"
WEB = Path(__file__).resolve().parents[2] / "web"
fechas = json.loads((WEB / "data" / "sitemap-fechas.json").read_text(encoding="utf-8"))
hoy = dt.date.today().isoformat()
urls = [f"https://obrayuda.es{r}" for r, v in fechas.items() if v["f"] >= hoy]
if not urls:
    print("IndexNow: ninguna página ha cambiado hoy.")
    raise SystemExit
cuerpo = {"host": "obrayuda.es", "key": CLAVE, "keyLocation": f"https://obrayuda.es/{CLAVE}.txt", "urlList": urls[:10000]}
req = urllib.request.Request("https://api.indexnow.org/indexnow", data=json.dumps(cuerpo).encode(),
                             headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
try:
    with urllib.request.urlopen(req, timeout=30) as r:
        print(f"IndexNow: avisadas {len(urls)} páginas ({r.status}).")
except Exception as ex:  # no es grave: el sitemap sigue ahí
    print("IndexNow no respondió bien:", ex)
