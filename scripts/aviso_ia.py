#!/usr/bin/env python3
"""Avisa por Telegram si la IA ha dejado de funcionar (límite de gasto, sin saldo o clave mal).

Hace una petición mínima a la API (cuesta menos de una milésima de céntimo). Si falla, manda un mensaje
privado; como se ejecuta con la búsqueda diaria, el aviso se repite cada mañana hasta que se arregle.
"""
import json
import os
import urllib.error
import urllib.parse
import urllib.request

PRUEBA = {"model": "claude-haiku-5-5", "max_tokens": 1, "messages": [{"role": "user", "content": "ok"}]}


def fallo():
    """Devuelve el motivo si la IA no responde por la cuenta (no por un corte pasajero)."""
    req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=json.dumps(PRUEBA).encode(),
                                 headers={"x-api-key": os.environ["ANTHROPIC_API_KEY"].strip(),
                                          "anthropic-version": "2023-06-01", "content-type": "application/json"})
    try:
        urllib.request.urlopen(req, timeout=60)
    except urllib.error.HTTPError as e:
        if e.code in (429, 500, 502, 503, 529):
            return None
        try:
            return json.load(e)["error"]["message"]
        except Exception:  # noqa: BLE001
            return f"error {e.code}"
    except urllib.error.URLError:
        return None
    return None


def main():
    if not os.environ.get("ANTHROPIC_API_KEY", "").strip():
        return
    motivo = fallo()
    if not motivo:
        print("La IA responde.")
        return
    print(f"La IA no funciona: {motivo}")
    token, chat = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip(), os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not (token and chat):
        print("::warning::Sin secretos de Telegram: no se puede avisar.")
        return
    texto = ("⚠️ Obrayuda: la IA no funciona.\n\n" + motivo[:300] +
             "\n\nMientras tanto no se revisan ayudas nuevas ni se contestan comentarios. "
             "Se arregla en console.anthropic.com → Límites (o Facturación).")
    urllib.request.urlopen(f"https://api.telegram.org/bot{token}/sendMessage",
                           data=urllib.parse.urlencode({"chat_id": chat, "text": texto}).encode(), timeout=60)
    print("Aviso enviado por Telegram.")


if __name__ == "__main__":
    main()
