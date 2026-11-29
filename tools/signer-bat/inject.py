"""Adds "The Seal" section to the dagdosmusic index.html, with Signer-DagDos.bat embedded in the page.
usage: python3 inject.py <original index.html> <Signer-DagDos.bat> <out index.html> [public-key.asc] [Signer-DagDos.bat.asc]"""
import hashlib, sys
src, batp, outp = sys.argv[1:4]
pub = open(sys.argv[4]).read().strip() if len(sys.argv) > 4 else ''
sig = open(sys.argv[5]).read().strip() if len(sys.argv) > 5 else ''
h = open(src, encoding='utf-8').read()
bat = open(batp, 'rb').read()
sha = hashlib.sha256(bat).hexdigest()
bat_txt = bat.decode('ascii').replace('\r\n', '\n')
for t in (bat_txt, pub, sig): assert '<' not in t
fp = ''
if pub:
    import subprocess, tempfile, os
    g = tempfile.mkdtemp(dir='/tmp/claude-0'); os.chmod(g, 0o700)
    out = subprocess.run(['gpg', '--with-colons', '--import-options', 'show-only', '--import'], input=pub.encode(), capture_output=True, env={**os.environ, 'GNUPGHOME': g}).stdout.decode()
    fp = [l.split(':')[9] for l in out.splitlines() if l.startswith('fpr')][0]
    fp = ' '.join(fp[i:i + 4] for i in range(0, 40, 4))

def rep(a, b):
    global h
    assert h.count(a) == 1, a[:60]
    h = h.replace(a, b, 1)

rep('</style>', '''
/* ---------- the seal: signer download + verification ---------- */
.seal-row{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin-top:22px;font-size:16px}
.seal-row b{font-family:"Cinzel",serif;font-weight:600;font-size:10px;letter-spacing:.28em;text-transform:uppercase;color:var(--glow);padding-top:4px}
.seal-row code{font-family:ui-monospace,Consolas,monospace;font-size:13px;color:#fff;word-break:break-all}
.seal-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.seal-drop{display:block;margin-top:18px;border:1px dashed rgba(130,180,255,.45);padding:20px 14px;text-align:center;cursor:pointer;transition:all .3s}
.seal-drop.over,.seal-drop:hover{border-color:var(--glow);background:rgba(111,176,255,.12)}
.seal-drop span{font-family:"Cinzel",serif;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--ice-dim)}
.seal-out{margin-top:10px;font-size:16px;min-height:1.5em}
.seal-out.ok{color:#8fe3b5}.seal-out.bad{color:#ff9a9a}
.seal-note{margin-top:12px;font-size:15px;color:var(--ice-dim);font-style:italic}
.seal-steps{margin:0 0 0 20px}.seal-steps li+li{margin-top:4px}
.seal-steps code,.seal-note code{font-family:ui-monospace,Consolas,monospace;font-size:13px;color:#cfe3ff;font-style:normal}
</style>''')
rep('    <a href="#sealed-story" data-go="9">Sealed Story</a>\n', '    <a href="#sealed-story" data-go="9">Sealed Story</a>\n    <a href="#seal" data-go="10">The Seal</a>\n')
keyrow = f'\n        <b>Key</b><code>{fp}</code>' if fp else ''
links = []
if pub: links.append('<button class="cta sec" type="button" data-file="seal-pub" data-name="dag-dos-public-key.asc">Public key</button>')
if sig: links.append('<button class="cta sec" type="button" data-file="seal-sig" data-name="Signer-DagDos.bat.asc">Signature (.asc)</button>')
linkrow = ('\n      <div class="seal-links">' + ''.join(links) + '</div>') if links else ''
kleo = '''
      <div class="why">
        <div class="why-t">Check the signature in Kleopatra</div>
        <ol class="seal-steps">
          <li>Download the <i>Public key</i> and import it (File → Import). Check that its fingerprint is the one above.</li>
          <li>Download the <i>Signature</i>, put <i>Signer-DagDos.bat.asc</i> next to the .bat and double-click the .asc.</li>
          <li>Kleopatra should say the signature is valid and comes from Dağ Döş.</li>
        </ol>
      </div>
      <p class="seal-note">With gpg: <code>gpg --import dag-dos-public-key.asc</code>, then <code>gpg --verify Signer-DagDos.bat.asc Signer-DagDos.bat</code>.</p>''' if (pub and sig) else ''
rep('</main>', f'''  <section id="seal" class="song" data-cam>
    <div class="panel wide">
      <div class="eyebrow" style="justify-content:center">The Seal</div>
      <h2>Dağ Döş Signer</h2>
      <p>Every file Dağ Döş releases is signed with one key, and only Dağ Döş holds its secret half. Download the Signer to check those signatures yourself, or to make your own key and sign your own files. It works with Kleopatra and gpg.</p>
      <div class="row-c"><button class="cta" id="seal-get" type="button">Download for Windows</button></div>
      <p class="seal-note" style="text-align:center">Free · Windows 10 and 11 · nothing to install. Open <i>Signer-DagDos.bat</i> and the Signer appears in your browser, working offline. Windows may ask whether to run it: choose “Run”.</p>
      <div class="seal-row">
        <b>SHA-256</b><code id="seal-hash">{sha}</code>{keyrow}
      </div>{linkrow}
      <label class="seal-drop" id="seal-drop"><span>Drop the downloaded .bat here to check it</span><input type="file" id="seal-file" hidden></label>
      <div class="seal-out" id="seal-out" aria-live="polite"></div>{kleo}
      <p class="seal-note">The Signer is stored inside this page and checked only in your browser; nothing is uploaded.</p>
    </div>
  </section>
</main>
<script type="text/plain" id="seal-bat">
{bat_txt}</script>
<script type="text/plain" id="seal-pub">{pub}</script>
<script type="text/plain" id="seal-sig">{sig}</script>''')
rep('camKeys.push({p:new THREE.Vector3(30,ringY+ringR+20,40),l:new THREE.Vector3(0,ringY+ringR,ringZ)});', '''camKeys.push({p:new THREE.Vector3(30,ringY+ringR+20,40),l:new THREE.Vector3(0,ringY+ringR,ringZ)});
// The Seal: pull back and up, the whole mountain under the ring.
camKeys.push({p:new THREE.Vector3(-70,peakY+75,150),l:new THREE.Vector3(0,peakY*.55,0)});''')
rep('<script type="importmap">', '''<script>
/* ---------- the seal: the Signer lives inside this page; give it out and check copies locally ---------- */
{const $=id=>document.getElementById(id),want=$('seal-hash').textContent.trim().toLowerCase(),out=$('seal-out'),drop=$('seal-drop'),inp=$('seal-file');
 const save=(name,text,type)=>{const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove();},1500);};
 // the parser turns CRLF into LF; a .bat needs CRLF, and the published SHA-256 is of the CRLF file
 const bat=()=>$('seal-bat').textContent.replace(/^\\n/,'').replace(/\\r?\\n/g,'\\r\\n');
 $('seal-get').addEventListener('click',()=>save('Signer-DagDos.bat',bat(),'application/octet-stream'));
 document.querySelectorAll('[data-file]').forEach(b=>b.addEventListener('click',()=>save(b.dataset.name,$(b.dataset.file).textContent.trim()+'\\n','application/pgp-keys')));
 async function check(f){if(!f)return;out.className='seal-out';out.textContent='Checking '+f.name+'…';
  try{const d=new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()));
   const hex=[...d].map(b=>b.toString(16).padStart(2,'0')).join('');
   if(hex===want){out.className='seal-out ok';out.textContent='✔ Genuine: this is exactly the Signer Dağ Döş published.';}
   else{out.className='seal-out bad';out.textContent='✖ Does not match. Do not open this file. Its SHA-256 is '+hex+'.';}}
  catch(e){out.className='seal-out bad';out.textContent='This browser could not check the file.';}}
 inp.addEventListener('change',()=>{check(inp.files[0]);inp.value='';});
 ['dragenter','dragover'].forEach(v=>drop.addEventListener(v,e=>{e.preventDefault();drop.classList.add('over');}));
 ['dragleave','drop'].forEach(v=>drop.addEventListener(v,e=>{e.preventDefault();drop.classList.remove('over');}));
 drop.addEventListener('drop',e=>check(e.dataTransfer.files[0]));}
</script>
<script type="importmap">''')
open(outp, 'w', encoding='utf-8').write(h)
print('bat sha256', sha, '| key', fp or '(none yet)', '| sig', bool(sig))
