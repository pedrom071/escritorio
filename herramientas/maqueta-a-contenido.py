"""Pasa la "Maqueta del escritorio" (el artefacto donde Pedro edita el contenido) a contenido.json.

Uso:
    python3 herramientas/maqueta-a-contenido.py CARPETA_EXPORTADA contenido.json

CARPETA_EXPORTADA es lo que deja ArtifactData (list con out_dir) para las colecciones
`proyectos`, `secciones` y `general`: una carpeta por colección y un .json por documento.

Imprime al final las notas para Claude que haya en la maqueta y las imágenes que faltan
copiar a img/proyectos/, para que quien corra esto las revise.
"""
import json
import pathlib
import sys
from datetime import datetime, timedelta, timezone

src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
repo = dst.resolve().parent


def load(col):
    out = {}
    for f in sorted((src / col).glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        if isinstance(d, dict) and "data" in d and "version" in d:  # por si viene envuelto
            d = d["data"]
        out[f.stem] = d
    return out


proyectos, secciones, general = load("proyectos"), load("secciones"), load("general").get("sitio", {})
c = json.loads(dst.read_text(encoding="utf-8"))
notas, faltan = [], []

# ---- proyectos ----
lista = []
for pid, p in sorted(proyectos.items(), key=lambda kv: (kv[1].get("orden", 99), kv[0])):
    if p.get("notas", "").strip():
        notas.append(f"Proyecto «{p.get('nombre', pid)}»: {p['notas'].strip()}")
    pantallas = []
    for s in p.get("pantallas", []):
        s = {k: v for k, v in s.items() if v not in ("", None)}
        if s.get("imagenId"):
            hits = list((repo / "img" / "proyectos").glob(s["imagenId"] + ".*"))
            if hits:
                s["imagen"] = "img/proyectos/" + hits[0].name
            else:
                faltan.append(s["imagenId"])
                s.pop("imagen", None)
            s.pop("imagenId", None)
        elif s.get("imagen") and not str(s["imagen"]).startswith(("https://", "img/")):
            s.pop("imagen")
        pantallas.append(s)
    lista.append({
        "id": pid,
        "destacado": bool(p.get("destacado")),
        "categoria": p.get("categoria", ""),
        "estado": p.get("estado", "idea"),
        "nombre": p.get("nombre", ""),
        "iniciales": p.get("iniciales", ""),
        "descripcion": p.get("descripcion", ""),
        "mostrarComo": bool(p.get("mostrarComo")),
        "comoLoHice": p.get("comoLoHice", "") if p.get("mostrarComo") else "",
        "acciones": p.get("acciones", []),
        "pantallas": pantallas,
        "ultimaVersion": p.get("ultimaVersion", ""),
    })
c["proyectos"] = lista

# ---- categorías, "ahora" y redes ----
if general.get("categorias"):
    c["categorias"] = [{k: x.get(k, "") for k in ("id", "nombre", "color", "descripcion")} for x in general["categorias"]]
if general.get("ahora"):
    c["ahora"] = general["ahora"]
if general.get("notas", "").strip():
    notas.append(f"General: {general['notas'].strip()}")
redes = general.get("redes", {})
def real(u):
    return isinstance(u, str) and u.startswith("http") and "[" not in u
for k in ("linkedin", "instagram", "beacons"):
    c.setdefault("redes", {})[k] = redes.get(k) if real(redes.get(k)) else "#"

# ---- secciones (todo menos las notas) ----
for key, s in secciones.items():
    if s.get("notas", "").strip():
        notas.append(f"Sección «{s.get('titulo', key)}»: {s['notas'].strip()}")
    base = c["secciones"].get(key, {})
    base.update({k: v for k, v in s.items() if k not in ("notas", "editado")})
    c["secciones"][key] = base

# el café usa las redes y el correo de General
for e in c["secciones"].get("conversemos", {}).get("entradas", []):
    t = e.get("titulo", "").lower()
    if t in ("linkedin", "instagram") and real(redes.get(t)):
        e["enlace"] = redes[t]
        e["textoEnlace"] = redes[t].split("://", 1)[-1].rstrip("/") + " →"
    if t == "correo" and redes.get("correo") and "[" not in redes["correo"]:
        e["texto"] = e["copiar"] = redes["correo"]

hoy = datetime.now(timezone(timedelta(hours=-3)))
c["actualizado"] = hoy.strftime("%d · %m · %Y")
dst.write_text(json.dumps(c, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

print(f"contenido.json actualizado: {len(lista)} proyectos, {len(secciones)} secciones.")
print("NOTAS PARA CLAUDE:" if notas else "Sin notas para Claude.")
for n in notas:
    print("  -", n)
if faltan:
    print("IMÁGENES POR COPIAR a img/proyectos/<id>.<ext> (y volver a correr):", " ".join(sorted(set(faltan))))
