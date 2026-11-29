/* Dağ Döş PGP: encriptar, decriptar, assinar. Tudo local, com OpenPGP.js. */
(function () {
  "use strict";
  var LS_PRIV = "dagdos.pgp.privada", LS_REV = "dagdos.pgp.revogacao", LS_CONT = "dagdos.pgp.contatos";
  var st = { priv: null, pub: null, rev: null, aberta: null, contatos: [] }; // contatos: [{armored,key}]

  function $(id) { return document.getElementById(id); }
  function show(id, kind, text) { var e = $(id); e.className = "msg " + kind; e.textContent = text; }
  function clear(id) { var e = $(id); e.className = "msg"; e.textContent = ""; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function fmtFp(h) { return h.toUpperCase().replace(/(.{4})/g, "$1 ").trim(); }
  function fmtData(d) { try { return d.toLocaleString("pt-BR"); } catch (e) { return String(d); } }
  function nomeDe(k) { var u = k.getUserIDs(); return u.length ? u[0] : "(sem nome)"; }
  function tamanho(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function erro(e) {
    var m = (e && e.message) || String(e);
    if (/Incorrect key passphrase|passphrase/i.test(m)) return "Senha da chave errada.";
    if (/Session key decryption failed|No decryption key|decryption key packets/i.test(m)) return "Esta mensagem não foi encriptada para a sua chave (nem com essa senha).";
    if (/Modification detected|integrity/i.test(m)) return "O arquivo foi alterado ou está corrompido.";
    if (/Misformed armored text|not a valid|Unknown|parse|Error during parsing/i.test(m)) return "Isso não parece um conteúdo PGP válido.";
    return m;
  }
  function baixar(nome, dados, tipo) {
    var b = new Blob([dados], { type: tipo || "application/octet-stream" });
    var u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u; a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 2000);
  }
  function copiar(txt, msgId) {
    var feito = function () { show(msgId, "ok", "Copiado."); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(feito, fallback); else fallback();
    function fallback() {
      var t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); feito(); } catch (e) { show(msgId, "bad", "Selecione e copie manualmente."); }
      t.remove();
    }
  }
  function lerBytes(f) { return f.arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  async function acao(btn, fn) { btn.disabled = true; try { await fn(); } finally { btn.disabled = false; } }
  function irPara(tab) {
    document.querySelectorAll("nav button").forEach(function (x) { x.setAttribute("aria-selected", x.dataset.tab === tab ? "true" : "false"); });
    document.querySelectorAll("section").forEach(function (s) { s.classList.toggle("on", s.id === tab); });
  }
  document.querySelectorAll("nav button").forEach(function (b) { b.addEventListener("click", function () { irPara(b.dataset.tab); }); });

  /* ---------- chaves ---------- */
  async function carregarPriv(armored, salvar) {
    var k = await openpgp.readPrivateKey({ armoredKey: armored });
    st.priv = k; st.pub = k.toPublic(); st.aberta = k.isDecrypted() ? k : null;
    if (salvar) lsSet(LS_PRIV, k.armor());
  }
  function salvarContatos() { lsSet(LS_CONT, JSON.stringify(st.contatos.map(function (c) { return c.armored; }))); }
  async function addContatos(texto) {
    var ks = await openpgp.readKeys({ armoredKeys: texto });
    var novos = 0;
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i].isPrivate() ? ks[i].toPublic() : ks[i];
      var fp = k.getFingerprint();
      if (st.pub && st.pub.getFingerprint() === fp) continue;
      try { await k.getEncryptionKey(); } catch (e) { throw new Error("A chave de " + nomeDe(k) + " não serve para encriptar (vencida, revogada ou só de assinatura)."); }
      st.contatos = st.contatos.filter(function (c) { return c.key.getFingerprint() !== fp; });
      st.contatos.push({ armored: k.armor(), key: k }); novos++;
    }
    salvarContatos(); render();
    return novos;
  }
  async function senhaChave(id) {
    if (!st.priv) throw new Error("Crie ou abra sua chave na aba Chaves.");
    if (st.aberta) return st.aberta;
    var s = $(id).value;
    if (!s) throw new Error("Digite a senha da chave de " + nomeDe(st.priv) + ".");
    st.aberta = await openpgp.decryptKey({ privateKey: st.priv, passphrase: s });
    $(id).value = "";
    render();
    return st.aberta;
  }

  function render() {
    var tem = !!st.priv;
    $("semChave").classList.toggle("hide", tem); $("comChave").classList.toggle("hide", !tem);
    $("btnRev").classList.toggle("hide", !st.rev);
    if (tem) {
      $("kNome").textContent = nomeDe(st.priv);
      $("kFp").textContent = fmtFp(st.priv.getFingerprint());
      $("kData").textContent = "Criada em " + fmtData(st.priv.getCreationTime());
      $("eAssinarNome").textContent = nomeDe(st.priv);
      $("dSenhaChaveLbl").textContent = "Senha da chave de " + nomeDe(st.priv);
    }
    $("eAssinar").disabled = !tem; if (!tem) $("eAssinar").checked = false;
    $("dSenhaChave").parentNode && ($("dSenhaChave").classList.toggle("hide", !tem || !!st.aberta), $("dSenhaChaveLbl").classList.toggle("hide", !tem || !!st.aberta));

    // destinatários
    var ul = $("eDestinos"), marcados = {};
    ul.querySelectorAll("input:checked").forEach(function (c) { marcados[c.value] = 1; });
    var primeira = !ul.dataset.ok; ul.innerHTML = "";
    var todos = [];
    if (st.pub) todos.push({ key: st.pub, eu: true });
    st.contatos.forEach(function (c) { todos.push({ key: c.key }); });
    todos.forEach(function (t) {
      var fp = t.key.getFingerprint(), li = document.createElement("li");
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.value = fp; cb.id = "d_" + fp;
      cb.checked = primeira ? !!t.eu : !!marcados[fp] || (t.eu && !ul.dataset.ok);
      var lb = document.createElement("label"); lb.htmlFor = cb.id; lb.style.margin = "0";
      lb.textContent = nomeDe(t.key) + (t.eu ? " (você)" : "");
      var sm = document.createElement("small"); sm.textContent = fmtFp(fp); lb.appendChild(sm);
      li.appendChild(cb); li.appendChild(lb); ul.appendChild(li);
    });
    if (todos.length) ul.dataset.ok = "1";
    $("eSemDestinos").classList.toggle("hide", todos.length > 0);

    // lista de contatos
    var cl = $("cLista"); cl.innerHTML = "";
    st.contatos.forEach(function (c, i) {
      var li = document.createElement("li"), d = document.createElement("div");
      d.textContent = nomeDe(c.key);
      var sm = document.createElement("small"); sm.textContent = " " + fmtFp(c.key.getFingerprint()); d.appendChild(document.createElement("br")); d.appendChild(sm);
      var ac = document.createElement("div"); ac.className = "acoes";
      var rm = document.createElement("button"); rm.className = "btn ghost"; rm.textContent = "Remover";
      rm.onclick = function () { st.contatos.splice(i, 1); salvarContatos(); render(); };
      ac.appendChild(rm); li.appendChild(d); li.appendChild(ac); cl.appendChild(li);
    });
  }

  $("btnGerar").addEventListener("click", function () { var b = this; acao(b, async function () {
    var nome = $("gNome").value.trim(), email = $("gEmail").value.trim(), s1 = $("gSenha").value;
    if (!nome) return show("gMsg", "bad", "Coloque um nome.");
    if (s1.length < 8) return show("gMsg", "bad", "A senha precisa ter pelo menos 8 caracteres. Uma frase é melhor.");
    if (s1 !== $("gSenha2").value) return show("gMsg", "bad", "As duas senhas não são iguais.");
    show("gMsg", "info", "Gerando…");
    try {
      var uid = { name: nome }; if (email) uid.email = email;
      var r = await openpgp.generateKey({ type: "ecc", curve: "curve25519Legacy", userIDs: [uid], passphrase: s1, format: "armored" });
      st.rev = r.revocationCertificate; lsSet(LS_REV, st.rev);
      await carregarPriv(r.privateKey, true);
      $("gSenha").value = $("gSenha2").value = ""; clear("gMsg"); render();
      show("kMsg", "ok", "Par de chaves criado. Baixe agora o backup da chave secreta e guarde fora do computador.");
    } catch (e) { show("gMsg", "bad", erro(e)); }
  }); });

  $("iArq").addEventListener("change", async function () {
    var f = this.files[0]; this.value = ""; if (!f) return;
    try {
      var t = await f.text();
      if (!/PRIVATE KEY BLOCK/.test(t)) {
        var k0 = await openpgp.readKey({ binaryKey: new Uint8Array(await f.arrayBuffer()) }).catch(function () { return null; });
        if (!k0 || !k0.isPrivate()) throw new Error("Esse arquivo não tem a chave secreta. Para a pública, use Contatos.");
        t = k0.armor();
      }
      await carregarPriv(t, true);
      if (st.priv.isDecrypted()) { lsDel(LS_PRIV); st.priv = null; st.pub = null; st.aberta = null; throw new Error("Essa chave secreta está sem senha. Coloque uma senha nela no Kleopatra antes de importar."); }
      st.rev = null; lsDel(LS_REV); render(); show("kMsg", "ok", "Chave aberta: " + nomeDe(st.priv));
    } catch (e) { show("iMsg", "bad", erro(e)); }
  });
  $("btnPub").addEventListener("click", function () { baixar("dag-dos-chave-publica.asc", st.pub.armor(), "application/pgp-keys"); });
  $("btnPubCopia").addEventListener("click", function () { copiar(st.pub.armor(), "kMsg"); });
  $("btnPriv").addEventListener("click", function () { baixar("dag-dos-chave-SECRETA-backup.asc", st.priv.armor(), "application/pgp-keys"); });
  $("btnRev").addEventListener("click", function () { baixar("dag-dos-revogacao.asc", st.rev, "application/pgp-keys"); });
  $("btnRemover").addEventListener("click", function () {
    if (this.dataset.c !== "1") { this.dataset.c = "1"; this.textContent = "Clique de novo para confirmar (tem backup?)"; return; }
    this.dataset.c = ""; this.textContent = "Remover deste navegador";
    lsDel(LS_PRIV); lsDel(LS_REV); st.priv = st.pub = st.aberta = st.rev = null; clear("kMsg"); render();
  });

  $("cArq").addEventListener("change", async function () {
    var fs = Array.prototype.slice.call(this.files); this.value = "";
    var n = 0;
    for (var i = 0; i < fs.length; i++) {
      try {
        var t = await fs[i].text();
        if (!/BEGIN PGP/.test(t)) t = (await openpgp.readKeys({ binaryKeys: new Uint8Array(await fs[i].arrayBuffer()) })).map(function (k) { return k.armor(); }).join("\n");
        n += await addContatos(t);
      } catch (e) { return show("cMsg", "bad", fs[i].name + ": " + erro(e)); }
    }
    show("cMsg", "ok", n + " chave(s) adicionada(s).");
  });
  $("btnColar").addEventListener("click", async function () {
    try { var n = await addContatos($("cTexto").value.trim()); $("cTexto").value = ""; show("cMsg", "ok", n + " chave(s) adicionada(s)."); }
    catch (e) { show("cMsg", "bad", erro(e)); }
  });

  /* ---------- encriptar ---------- */
  function destinatarios() {
    var fps = []; $("eDestinos").querySelectorAll("input:checked").forEach(function (c) { fps.push(c.value); });
    var ks = [];
    if (st.pub && fps.indexOf(st.pub.getFingerprint()) >= 0) ks.push(st.pub);
    st.contatos.forEach(function (c) { if (fps.indexOf(c.key.getFingerprint()) >= 0) ks.push(c.key); });
    return ks;
  }
  async function opcoesEnc(msgId) {
    var o = { encryptionKeys: destinatarios() };
    var s = $("eSenhaSim").value; if (s) o.passwords = [s];
    if (!o.encryptionKeys.length && !s) throw new Error("Marque pelo menos um destinatário ou use uma senha.");
    if (!o.encryptionKeys.length) delete o.encryptionKeys;
    if ($("eAssinar").checked) {
      if (!st.priv) throw new Error("Para assinar, crie ou abra sua chave na aba Chaves.");
      if (!st.aberta) {
        var senha = $("eSenhaAss").value;
        if (!senha) throw new Error("Para assinar, digite a senha da sua chave no campo acima.");
        st.aberta = await openpgp.decryptKey({ privateKey: st.priv, passphrase: senha });
        render();
      }
      o.signingKeys = st.aberta;
    }
    return o;
  }
  // campo de senha para assinar aparece quando "Assinar" é marcado e a chave está travada
  (function () {
    var lbl = document.createElement("label"); lbl.htmlFor = "eSenhaAss"; lbl.textContent = "Senha da sua chave (para assinar)"; lbl.className = "hide"; lbl.id = "eSenhaAssLbl";
    var inp = document.createElement("input"); inp.type = "password"; inp.id = "eSenhaAss"; inp.className = "hide"; inp.autocomplete = "current-password";
    var ref = $("eAssinar").parentNode; ref.parentNode.insertBefore(inp, ref.nextSibling); ref.parentNode.insertBefore(lbl, inp);
    function at() { var v = $("eAssinar").checked && !st.aberta; lbl.classList.toggle("hide", !v); inp.classList.toggle("hide", !v); }
    $("eAssinar").addEventListener("change", at); setInterval(at, 500);
  })();

  $("btnEncTexto").addEventListener("click", function () { var b = this; acao(b, async function () {
    var t = $("eTexto").value;
    if (!t.trim()) return show("eMsgT", "bad", "Escreva a mensagem primeiro.");
    try {
      var o = await opcoesEnc("eMsgT"); $("eSenhaAss").value = "";
      o.message = await openpgp.createMessage({ text: t }); o.format = "armored";
      $("eSaida").value = await openpgp.encrypt(o); $("eSaidaBox").classList.remove("hide");
      show("eMsgT", "ok", "Encriptada" + (o.signingKeys ? " e assinada" : "") + ". Mande o bloco abaixo por onde quiser.");
    } catch (e) { show("eMsgT", "bad", erro(e)); }
  }); });
  $("btnCopiarEnc").addEventListener("click", function () { copiar($("eSaida").value, "eMsgT"); });
  $("btnBaixarEnc").addEventListener("click", function () { baixar("mensagem.asc", $("eSaida").value, "application/pgp-encrypted"); });

  async function encArquivos(fs) {
    if (!fs.length) return;
    var ul = $("eLista");
    try {
      var o = await opcoesEnc("eMsgA"); $("eSenhaAss").value = "";
      for (var i = 0; i < fs.length; i++) {
        var f = fs[i];
        show("eMsgA", "info", "Encriptando " + f.name + " (" + tamanho(f.size) + ")…");
        var oo = Object.assign({}, o);
        oo.message = await openpgp.createMessage({ binary: await lerBytes(f), filename: f.name, format: "binary" });
        oo.format = "binary";
        var out = await openpgp.encrypt(oo);
        baixar(f.name + ".gpg", out, "application/pgp-encrypted");
        var li = document.createElement("li"); li.textContent = "🔒 " + f.name + "  →  " + f.name + ".gpg (" + tamanho(out.length) + ")"; ul.prepend(li);
        await new Promise(function (r) { setTimeout(r, 300); });
      }
      show("eMsgA", "ok", "Pronto. " + fs.length + " arquivo(s) encriptado(s)" + (o.signingKeys ? " e assinado(s)" : "") + ". Os .gpg foram baixados.");
    } catch (e) { show("eMsgA", "bad", erro(e)); }
  }
  $("eArquivos").addEventListener("change", function () { var fs = Array.prototype.slice.call(this.files); this.value = ""; encArquivos(fs); });

  /* ---------- decriptar ---------- */
  async function abrir(msg) {
    var o = { message: msg, format: "binary", expectSigned: false };
    var ks = [];
    if (st.priv) {
      var precisa = false;
      try { var ids = msg.getEncryptionKeyIDs(); precisa = ids.some(function (id) { return st.priv.getKeys(id).length; }); } catch (e) {}
      if (precisa) ks.push(await senhaChave("dSenhaChave"));
    }
    if (ks.length) o.decryptionKeys = ks;
    var s = $("dSenhaSim").value; if (s) o.passwords = [s];
    if (!o.decryptionKeys && !o.passwords) {
      throw new Error(st.priv ? "Esta mensagem não é para a sua chave. Se foi encriptada com senha, abra \"Foi encriptado com uma senha?\"." : "Crie ou abra sua chave na aba Chaves, ou use a senha da mensagem.");
    }
    var vk = st.contatos.map(function (c) { return c.key; }); if (st.pub) vk.push(st.pub);
    if (vk.length) o.verificationKeys = vk;
    var r;
    try { r = await openpgp.decrypt(o); }
    catch (e) {
      if (o.passwords && !o.decryptionKeys) throw new Error("Senha da mensagem errada (ou o arquivo foi alterado).");
      throw e;
    }
    var ass = "";
    if (r.signatures && r.signatures.length) {
      var sg = r.signatures[0];
      try {
        await sg.verified;
        var quem = vk.find(function (k) { return k.getKeys(sg.keyID).length; });
        ass = "✔ Assinado por " + (quem ? nomeDe(quem) + " (" + fmtFp(quem.getFingerprint()) + ")" : "?");
      } catch (e) {
        ass = /Could not find signing key/i.test(e.message) ? "Assinado por uma chave que você não tem (ID " + sg.keyID.toHex().toUpperCase() + ")." : "⚠ ASSINATURA INVÁLIDA";
      }
    }
    return { dados: r.data, nome: r.filename, ass: ass };
  }

  $("btnDecTexto").addEventListener("click", function () { var b = this; acao(b, async function () {
    var t = $("dTexto").value.trim();
    if (!t) return show("dMsg", "bad", "Cole a mensagem encriptada.");
    try {
      var r = await abrir(await openpgp.readMessage({ armoredMessage: t }));
      $("dSaida").value = new TextDecoder().decode(r.dados); $("dSaidaBox").classList.remove("hide");
      show("dMsg", r.ass.indexOf("⚠") === 0 ? "bad" : "ok", "Mensagem aberta." + (r.ass ? "\n" + r.ass : ""));
    } catch (e) { show("dMsg", "bad", erro(e)); }
  }); });
  $("btnCopiarDec").addEventListener("click", function () { copiar($("dSaida").value, "dMsg"); });

  async function decArquivos(fs) {
    if (!fs.length) return;
    var ul = $("dLista"), ok = 0;
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      show("dMsg", "info", "Abrindo " + f.name + "…");
      try {
        var bytes = await lerBytes(f), msg;
        var cab = new TextDecoder().decode(bytes.subarray(0, 64));
        if (cab.indexOf("-----BEGIN PGP MESSAGE-----") >= 0) msg = await openpgp.readMessage({ armoredMessage: new TextDecoder().decode(bytes) });
        else msg = await openpgp.readMessage({ binaryMessage: bytes });
        var r = await abrir(msg);
        var nome = r.nome || f.name.replace(/\.(gpg|pgp|asc)$/i, "") || "arquivo";
        baixar(nome, r.dados);
        var li = document.createElement("li"); li.textContent = "🔓 " + f.name + "  →  " + nome + (r.ass ? "   " + r.ass : ""); ul.prepend(li); ok++;
        await new Promise(function (r2) { setTimeout(r2, 300); });
      } catch (e) {
        var li2 = document.createElement("li"); li2.textContent = "✖ " + f.name + ": " + erro(e); ul.prepend(li2);
      }
    }
    if (ok === fs.length) show("dMsg", "ok", "Pronto. " + ok + " arquivo(s) aberto(s) e baixado(s).");
    else show("dMsg", "bad", (fs.length - ok) + " arquivo(s) não abriram. Veja a lista abaixo.");
  }
  $("dArquivos").addEventListener("change", function () { var fs = Array.prototype.slice.call(this.files); this.value = ""; decArquivos(fs); });

  function areaSoltar(id, fn) {
    var d = $(id);
    ["dragenter", "dragover"].forEach(function (ev) { d.addEventListener(ev, function (e) { e.preventDefault(); d.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { d.addEventListener(ev, function (e) { e.preventDefault(); d.classList.remove("over"); }); });
    d.addEventListener("drop", function (e) { fn(Array.prototype.slice.call(e.dataTransfer.files)); });
  }
  areaSoltar("eDrop", encArquivos);
  areaSoltar("dDrop", decArquivos);
  window.addEventListener("dragover", function (e) { e.preventDefault(); });
  window.addEventListener("drop", function (e) { e.preventDefault(); });

  /* ---------- início ---------- */
  (async function () {
    var p = lsGet(LS_PRIV);
    if (p) { try { await carregarPriv(p, false); st.rev = lsGet(LS_REV); } catch (e) {} }
    var cs = []; try { cs = JSON.parse(lsGet(LS_CONT) || "[]"); } catch (e) {}
    for (var i = 0; i < cs.length; i++) { try { st.contatos.push({ armored: cs[i], key: await openpgp.readKey({ armoredKey: cs[i] }) }); } catch (e) {} }
    render();
    if (!st.priv) irPara("chaves");
    window.__pronto = true;
  })();
})();
