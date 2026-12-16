/* Ajustes: enlaces programables guardados en links.json (GitHub) */
(function () {
  const REPO = 'vaxi82/launcher';
  const API = 'https://api.github.com/repos/' + REPO + '/contents/links.json';
  const PIN = '4327';
  const NOMBRES = { axon: 'AXON', balistic: 'BALISTIC', armament: 'ARMAMENT', vehicle: 'VEHICLE' };

  /* ---- Aplicar enlaces ---- */
  const prueba = new URLSearchParams(location.search).get('fecha');
  const ahora = () => prueba ? new Date(prueba + 'T12:00') : new Date();
  const momento = e => e.desde ? new Date(e.desde).getTime() : 0;
  let datos = null;
  try { datos = JSON.parse(localStorage.getItem('enlaces')); } catch (e) {}

  function aplicar() {
    if (!datos) return;
    for (const k in datos.botones) {
      const activos = datos.botones[k].filter(e => momento(e) <= ahora()).sort((a, b) => momento(a) - momento(b));
      const a = document.querySelector('.btn-' + k);
      if (a && activos.length) a.href = activos.pop().url;
    }
  }
  function adoptar(d) {
    if (datos && datos.actualizado > d.actualizado) return;
    datos = d;
    try { localStorage.setItem('enlaces', JSON.stringify(d)); } catch (e) {}
    aplicar();
  }
  function cargar() {
    return fetch('links.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => r.json()).then(adoptar).catch(() => {});
  }
  aplicar(); cargar();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { aplicar(); cargar(); } });
  document.querySelectorAll('.btn').forEach(b => b.addEventListener('click', aplicar));

  /* ---- Interfaz ---- */
  const css = document.createElement('style');
  css.textContent = `
  #gear{position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;z-index:3;width:44px;height:44px;border-radius:50%;border:1px solid #fff3;background:#0009;color:#fff;font-size:24px}
  #aj{position:fixed;inset:0;z-index:10;background:#000e;color:#fff;overflow-y:auto;font:17px -apple-system,Helvetica,Arial,sans-serif;text-align:center;padding:calc(env(safe-area-inset-top,0px) + 30px) 20px 40px}
  #aj>div{max-width:340px;margin:0 auto}
  #aj button,#aj label.b,#aj input{display:block;box-sizing:border-box;width:100%;margin:12px 0;padding:16px;border-radius:12px;border:1px solid #fff3;background:#ffffff1a;color:#fff;font:inherit;text-align:center}
  #aj input[type=checkbox]{display:inline;width:auto;margin:0 8px 0 0}
  #aj .url{word-break:break-all;font-size:13px;color:#bbb}
  #aj .aviso{color:#ffd23f}
  #aj .pad{display:grid;grid-template-columns:repeat(3,76px);gap:18px;justify-content:center}
  #aj .pad button{width:76px;height:76px;margin:0;padding:0;border-radius:50%;border:0;font-size:32px;touch-action:manipulation}
  #aj .pad button:active{background:#fff6}
  #aj .puntos{display:flex;gap:22px;justify-content:center;margin:24px 0 36px}
  #aj .puntos i{width:13px;height:13px;border-radius:50%;border:1px solid #fff}
  #aj .puntos i.on{background:#fff}
  #aj video{width:100%;border-radius:12px}`;
  document.head.appendChild(css);
  const gear = document.createElement('button');
  gear.id = 'gear'; gear.textContent = '⚙︎'; gear.setAttribute('aria-label', 'Ajustes');
  document.body.appendChild(gear);

  let capa = null, camara = null;
  function parar() { if (camara) camara.getTracks().forEach(t => t.stop()); camara = null; }
  function cerrar() { parar(); if (capa) capa.remove(); capa = null; window.ajustesAbiertos = false; }

  function el(tag, texto, clase) {
    const n = document.createElement(tag);
    if (texto) n.textContent = texto;
    if (clase) n.className = clase;
    return n;
  }
  function pantalla(titulo, atras) {
    parar();
    capa.innerHTML = '';
    const c = el('div'); c.appendChild(el('h2', titulo)); capa.appendChild(c);
    const add = n => c.appendChild(n);
    const boton = (t, f) => { const b = el('button', t); b.onclick = f; return add(b); };
    setTimeout(() => { if (c.isConnected) boton(atras ? 'Atrás' : 'Cerrar', atras || cerrar); });
    return { add, boton, texto: (t, cl) => add(el('p', t, cl)) };
  }

  gear.onclick = () => {
    capa = el('div'); capa.id = 'aj'; document.body.appendChild(capa);
    window.ajustesAbiertos = true;
    pedirPin();
  };

  function pedirPin() {
    const p = pantalla('Introduce el código');
    let codigo = '';
    const puntos = p.add(el('div', '', 'puntos'));
    for (let i = 0; i < 4; i++) puntos.appendChild(el('i'));
    const msg = p.texto('');
    const pad = p.add(el('div', '', 'pad'));
    const pintar = () => [...puntos.children].forEach((d, i) => d.className = i < codigo.length ? 'on' : '');
    ['1','2','3','4','5','6','7','8','9','','0','⌫'].forEach(t => {
      if (!t) return pad.appendChild(el('span'));
      const b = pad.appendChild(el('button', t));
      b.onclick = () => {
        if (t === '⌫') codigo = codigo.slice(0, -1);
        else if (codigo.length < 4) { codigo += t; msg.textContent = ''; }
        pintar();
        if (codigo === PIN) setTimeout(menu, 150);
        else if (codigo.length === 4) { msg.textContent = 'Código incorrecto'; codigo = ''; setTimeout(pintar, 250); }
      };
    });
  }

  async function menu() {
    const p = pantalla('Ajustes');
    p.boton('Cambiar URL', elegirBoton);
    p.boton('Clave de GitHub', () => pedirClave(menu));
  }

  function pedirClave(seguir) {
    const p = pantalla('Clave de GitHub', menu);
    p.texto('Pega el token con permiso de escritura en ' + REPO + '. Se guarda solo en este teléfono.');
    const i = p.add(el('input')); i.type = 'password'; i.autocomplete = 'off';
    p.boton('Guardar clave', () => {
      if (!i.value.trim()) return;
      localStorage.setItem('ghToken', i.value.trim()); seguir();
    });
  }

  function elegirBoton() {
    const p = pantalla('¿Qué botón?', menu);
    for (const k in NOMBRES) p.boton(NOMBRES[k], () => elegirModo(k));
  }

  function elegirModo(k) {
    const p = pantalla(NOMBRES[k], elegirBoton);
    p.boton('Escanear QR', () => escanear(k));
    p.boton('Escribir o pegar dirección', () => escribir(k));
  }

  function escribir(k) {
    const p = pantalla('Nueva dirección', () => elegirModo(k));
    const i = p.add(el('input')); i.type = 'url'; i.placeholder = 'https://…';
    const msg = p.texto('', 'aviso');
    p.boton('Continuar', () => {
      const u = i.value.trim();
      if (/^https:\/\/\S+\.\S+$/.test(u)) confirmar(k, u);
      else msg.textContent = 'La dirección debe empezar por https://';
    });
  }

  function leer(fuente, w, h) {
    const lienzo = document.createElement('canvas');
    const f = Math.min(1, 1200 / Math.max(w, h));
    lienzo.width = w * f; lienzo.height = h * f;
    const ctx = lienzo.getContext('2d');
    ctx.drawImage(fuente, 0, 0, lienzo.width, lienzo.height);
    const r = jsQR(ctx.getImageData(0, 0, lienzo.width, lienzo.height).data, lienzo.width, lienzo.height);
    return r && /^https:\/\//.test(r.data) ? r.data : null;
  }

  async function escanear(k) {
    const p = pantalla('Escanea el QR', () => elegirModo(k));
    const v = p.add(el('video')); v.muted = true; v.setAttribute('playsinline', '');
    const msg = p.texto('', 'aviso');
    const foto = p.add(el('label', 'Elegir una foto del QR', 'b'));
    const f = foto.appendChild(el('input')); f.type = 'file'; f.accept = 'image/*'; f.hidden = true;
    f.onchange = () => {
      const img = new Image();
      img.onload = () => {
        const u = leer(img, img.width, img.height);
        if (u) confirmar(k, u); else msg.textContent = 'No he encontrado un QR válido en la foto';
      };
      img.src = URL.createObjectURL(f.files[0]);
    };
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!v.isConnected) return s.getTracks().forEach(t => t.stop());
      camara = s; v.srcObject = s; await v.play();
      (function mirar() {
        if (!v.isConnected) return;
        const u = v.videoWidth && leer(v, v.videoWidth, v.videoHeight);
        if (u) confirmar(k, u); else setTimeout(mirar, 250);
      })();
    } catch (e) { msg.textContent = 'No puedo abrir la cámara. Elige una foto.'; }
  }

  function confirmar(k, url) {
    const p = pantalla('Confirmar ' + NOMBRES[k], () => elegirModo(k));
    p.texto('Destino: ' + url.split('/')[2]);
    p.texto(url, 'url');
    p.texto('Activar a partir del (vacío = ahora)');
    const fecha = p.add(el('input')); fecha.type = 'date';
    const programados = ((datos && datos.botones[k]) || []).filter(e => momento(e) > Date.now());
    let anular = null;
    if (programados.length) {
      p.texto('Hay un cambio programado para el ' + new Date(programados[0].desde).toLocaleDateString('es-ES') + '. Sustituirá a este en esa fecha.', 'aviso');
      const l = p.add(el('label'));
      anular = l.appendChild(el('input')); anular.type = 'checkbox';
      l.append('Anular ese cambio programado');
    }
    const msg = p.texto('', 'aviso');
    const guardar = p.boton('Guardar', async () => {
      if (!localStorage.getItem('ghToken')) return pedirClave(() => confirmar(k, url));
      guardar.disabled = true; msg.textContent = 'Guardando…';
      try {
        await subir(k, url, fecha.value ? fecha.value + 'T00:00' : '', anular && anular.checked);
        const ok = pantalla('Guardado');
        ok.texto('Ya funciona en este teléfono. En los demás tardará uno o dos minutos.');
      } catch (e) { msg.textContent = e.message; guardar.disabled = false; }
    });
  }

  async function subir(k, url, desde, anular) {
    const cab = { Authorization: 'Bearer ' + localStorage.getItem('ghToken'), Accept: 'application/vnd.github+json' };
    const r = await fetch(API + '?t=' + Date.now(), { headers: cab, cache: 'no-store' });
    if (!r.ok) throw new Error(r.status === 401 ? 'Clave incorrecta o caducada' : 'GitHub no responde bien (' + r.status + ')');
    const fichero = await r.json();
    const d = JSON.parse(atob(fichero.content.replace(/\n/g, '')));
    const t = Date.now();
    const nueva = { desde: desde || new Date(t - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16), url };
    let lista = (d.botones[k] || []).filter(e => e.desde !== nueva.desde && !(anular && momento(e) > t));
    lista.push(nueva);
    lista.sort((a, b) => momento(a) - momento(b));
    // conserva solo el enlace vigente y los programados
    const vigente = lista.filter(e => momento(e) <= t).pop();
    d.botones[k] = lista.filter(e => e === vigente || momento(e) > t);
    d.actualizado = t;
    const g = await fetch(API, { method: 'PUT', headers: cab, body: JSON.stringify({
      message: 'Cambiar enlace ' + NOMBRES[k], sha: fichero.sha,
      content: btoa(unescape(encodeURIComponent(JSON.stringify(d, null, 2)))) }) });
    if (!g.ok) throw new Error(g.status === 403 || g.status === 404 ? 'La clave no tiene permiso de escritura' : 'No se ha podido guardar (' + g.status + ')');
    adoptar(d);
  }
})();
