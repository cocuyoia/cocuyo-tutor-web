"""Tutor en la nube: función de Lambda con llama-server y el GGUF en la imagen.

Contrato (el mismo que usa lib/motor/nube.ts):
  {"ping": true}                         -> {"listo": true} cuando el modelo está cargado
  {"mensajes": [{"rol", "texto"}, ...]}  -> {"texto": "..."}
Acepta el evento directo (invocación) y el de una Function URL (cuerpo en "body").
El texto de los alumnos no se escribe en los logs.
"""
import base64, json, os, re, subprocess, time, urllib.request

RAIZ = os.environ["LAMBDA_TASK_ROOT"]
PUERTO = 8081  # 8080 lo usa el emulador local de Lambda
PROMPT = open(os.path.join(RAIZ, "tutor_system.md"), encoding="utf8").read()
MAX_TURNOS_RECIBIDOS = 200  # tope de forma: más turnos es un pedido inválido
MAX_TURNOS = 40  # turnos recientes que llegan al modelo
MAX_CARACTERES_TURNO = 2000
MAX_CARACTERES_TOTAL = 12000  # cabe en -c 8192 junto al prompt y los 512 tokens de salida
MAX_TOKENS = 512
ROLES = ("user", "assistant")
# Marcas de la plantilla de chat: con --jinja llama-server las tokeniza como tokens de control.
MARCAS = re.compile(r"<\|[^|>]*\|>|</?think>")
_servidor = None


class PedidoInvalido(ValueError):
    pass


def _arrancar():
    global _servidor
    _servidor = subprocess.Popen([
        "/opt/llama-server", "-m", os.path.join(RAIZ, "modelo.gguf"),
        "--port", str(PUERTO), "-t", str(os.cpu_count()), "-c", "8192",
        "--no-webui", "--jinja", "-np", "1",
    ])
    while True:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{PUERTO}/health", timeout=1) as r:
                if r.status == 200:
                    return
        except Exception:
            if _servidor.poll() is not None:
                raise RuntimeError(f"llama-server terminó con {_servidor.returncode}")
            time.sleep(0.1)


def _asegurar_servidor():
    if _servidor is None or _servidor.poll() is not None:
        _arrancar()


# Con provisioned concurrency el init admite hasta 900 s, así que el modelo se carga
# antes de la primera invocación. On-demand corta el init a los 10 s: ahí carga el handler.
if os.environ.get("AWS_LAMBDA_INITIALIZATION_TYPE") == "provisioned-concurrency":
    _arrancar()


def leer_pedido(evento):
    """Devuelve (pedido, es_http). Una Function URL trae el JSON en "body"."""
    if not isinstance(evento, dict):
        raise PedidoInvalido("El evento no es un objeto.")
    if "body" not in evento:
        return evento, False
    cuerpo = evento.get("body") or ""
    try:
        if evento.get("isBase64Encoded"):
            cuerpo = base64.b64decode(cuerpo, validate=True).decode("utf8")
        pedido = json.loads(cuerpo)
    except (ValueError, RecursionError) as error:
        raise PedidoInvalido("El cuerpo no es JSON en UTF-8.") from error
    if not isinstance(pedido, dict):
        raise PedidoInvalido("El cuerpo no es un objeto.")
    return pedido, True


def _texto_usable(texto):
    return 0 < len(texto) <= MAX_CARACTERES_TURNO and not MARCAS.search(texto)


def validar_mensajes(mensajes):
    """Valida la forma y devuelve los turnos recientes que caben en el contexto.

    El historial lo arma el navegador y crece sin tope: un turno antiguo vacío,
    largo o con marcas se descarta en vez de rechazar todos los pedidos siguientes.
    El turno nuevo del alumno sí debe ser usable.
    """
    if not isinstance(mensajes, list) or not 1 <= len(mensajes) <= MAX_TURNOS_RECIBIDOS:
        raise PedidoInvalido(f"mensajes debe ser una lista de 1 a {MAX_TURNOS_RECIBIDOS} turnos.")
    for turno in mensajes:
        if not isinstance(turno, dict) or turno.get("rol") not in ROLES or not isinstance(turno.get("texto"), str):
            raise PedidoInvalido("Cada turno necesita rol user o assistant y texto.")
    ultimo = mensajes[-1]
    if ultimo["rol"] != "user" or not _texto_usable(ultimo["texto"]):
        raise PedidoInvalido(f"El último turno debe ser del alumno, con 1 a {MAX_CARACTERES_TURNO} caracteres y sin marcas de plantilla.")
    elegidos, total = [], 0
    for turno in reversed(mensajes):
        if len(elegidos) == MAX_TURNOS or total + len(turno["texto"]) > MAX_CARACTERES_TOTAL:
            break
        if _texto_usable(turno["texto"]):
            elegidos.append({"role": turno["rol"], "content": turno["texto"]})
            total += len(turno["texto"])
    return elegidos[::-1]


def _completar(turnos):
    cuerpo = {
        "messages": [{"role": "system", "content": PROMPT}, *turnos],
        "temperature": 0, "max_tokens": MAX_TOKENS, "cache_prompt": True,
        "chat_template_kwargs": {"enable_thinking": False},
    }
    pedido = urllib.request.Request(f"http://127.0.0.1:{PUERTO}/v1/chat/completions",
                                    data=json.dumps(cuerpo).encode(),
                                    headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(pedido, timeout=600) as r:
        datos = json.load(r)
    return datos["choices"][0]["message"]["content"].strip()


def atender(pedido):
    if pedido.get("ping") is True:
        _asegurar_servidor()
        return {"listo": True}
    turnos = validar_mensajes(pedido.get("mensajes"))
    _asegurar_servidor()
    return {"texto": _completar(turnos)}


def _http(estado, datos):
    return {"statusCode": estado, "headers": {"Content-Type": "application/json"},
            "body": json.dumps(datos, ensure_ascii=False)}


def handler(evento, _contexto):
    es_http = isinstance(evento, dict) and "body" in evento
    try:
        pedido, es_http = leer_pedido(evento)
        datos = atender(pedido)
    except PedidoInvalido as error:
        if not es_http:
            raise
        return _http(400, {"error": str(error)})
    return _http(200, datos) if es_http else datos
