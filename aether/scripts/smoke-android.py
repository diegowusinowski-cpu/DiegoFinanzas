"""Instala el APK en el emulador y recorre lo que solo se puede comprobar en Android de verdad:
SQLite nativo, persistencia, llavero y la conexión con la API (con una key falsa: no cuesta nada)."""

import os
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PACKAGE = 'app.aether.personal'
OUT = 'smoke-output'


def adb(*args, check=True):
    return subprocess.run(['adb', *args], check=check, capture_output=True, text=True, timeout=120).stdout


def nodes():
    adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml', check=False)
    xml = adb('exec-out', 'cat', '/sdcard/ui.xml', check=False)
    try:
        return list(ET.fromstring(xml).iter('node'))
    except ET.ParseError:
        return []


def find(pattern, timeout=40):
    """Devuelve el centro del elemento más bajo cuyo texto o descripción coincide."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        hits = []
        for node in nodes():
            if any(re.search(pattern, node.get(k, '')) for k in ('text', 'content-desc', 'hint')):
                left, top, right, bottom = map(int, re.findall(r'\d+', node.get('bounds')))
                if right > left and bottom > top:
                    hits.append(((left + right) // 2, (top + bottom) // 2))
        if hits:
            return max(hits, key=lambda p: p[1])
        time.sleep(1)
    raise AssertionError(f'No apareció: {pattern}')


def tap(pattern):
    x, y = find(pattern)
    adb('shell', 'input', 'tap', str(x), str(y))
    time.sleep(1.5)


def type_text(text):
    adb('shell', 'input', 'text', text)
    time.sleep(1)
    adb('shell', 'input', 'keyevent', '111')  # cierra el teclado
    time.sleep(1.5)


def shot(name):
    with open(f'{OUT}/{name}.png', 'wb') as f:
        f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, check=True).stdout)


def launch():
    adb('shell', 'monkey', '-p', PACKAGE, '-c', 'android.intent.category.LAUNCHER', '1')


def step(name):
    print(f'--- {name}', flush=True)


def main(apk):
    os.makedirs(OUT, exist_ok=True)
    adb('install', '-r', apk)

    step('arranca y abre la base de datos')
    launch()
    find('Disponible', 120)
    shot('1-flujo')

    step('guarda un gasto en SQLite')
    tap('^Registro')
    tap('^Monto$')
    type_text('4321')
    tap('^Gasto$')
    find(r'Guardado: gasto de \$4\.321')
    shot('2-registro')

    step('el gasto sigue ahí al reiniciar')
    adb('shell', 'am', 'force-stop', PACKAGE)
    launch()
    find(r'-\$4\.321', 120)

    step('espejo')
    tap('^Espejo')
    find(r'\$4\.321')
    shot('3-espejo')

    step('guarda la key en el llavero')
    tap('Núcleo')
    tap('^API key$')
    type_text('sk-ant-clave-falsa')
    tap('^Guardar key$')
    find('API key guardada')
    shot('4-nucleo')

    step('la API responde y el error se explica')
    tap('^Aether')
    tap('^Mensaje$')
    type_text('hola')
    tap('^Enviar$')
    find('La API key no sirve', 90)
    shot('5-aether')


if __name__ == '__main__':
    try:
        main(sys.argv[1])
    except Exception:
        os.makedirs(OUT, exist_ok=True)
        shot('fallo')
        # Lo visible y los errores de la app, para diagnosticar desde el registro del job.
        print([n.get('text') or n.get('content-desc') for n in nodes() if n.get('text') or n.get('content-desc')])
        print(adb('logcat', '-d', '-t', '200', '*:E', check=False))
        raise
