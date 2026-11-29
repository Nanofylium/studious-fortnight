"""Builds the launch index.html: The Seal section opens the Dağ Döş Signer right in the browser
(gzipped and embedded in the page; no download, so no antivirus involved).
usage: python3 inject_inline.py <music index.html> <Signer-DagDos.html> <out index.html> [public-key.asc]"""
import base64, gzip, sys
src, signer, outp = sys.argv[1:4]
pub = open(sys.argv[4]).read().strip() if len(sys.argv) > 4 else ''
h = open(src, encoding='utf-8').read()
blob = base64.b64encode(gzip.compress(open(signer, 'rb').read(), 9)).decode()
fp = ''
if pub:
    import subprocess, tempfile, os
    g = tempfile.mkdtemp(dir='/tmp/claude-0'); os.chmod(g, 0o700)
    out = subprocess.run(['gpg', '--with-colons', '--import-options', 'show-only', '--import'],
                         input=pub.encode(), capture_output=True, env={**os.environ, 'GNUPGHOME': g}).stdout.decode()
    f = [l.split(':')[9] for l in out.splitlines() if l.startswith('fpr')][0]
    fp = ' '.join(f[i:i+4] for i in range(0, 40, 4))

def rep(a, b):
    global h
    assert h.count(a) == 1, a[:60]
    h = h.replace(a, b, 1)

rep('</style>', '''
/* ---------- the seal: open the Signer in the browser ---------- */
.seal-note{margin-top:12px;font-size:15px;color:var(--ice-dim);font-style:italic}
.seal-row{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;margin-top:18px;font-size:16px}
.seal-row b{font-family:"Cinzel",serif;font-weight:600;font-size:10px;letter-spacing:.28em;text-transform:uppercase;color:var(--glow);padding-top:4px}
.seal-row code{font-family:ui-monospace,Consolas,monospace;font-size:13px;color:#fff;word-break:break-all}
.signer-ov{position:fixed;inset:0;z-index:1000;background:rgba(2,4,10,.92);backdrop-filter:blur(4px);display:flex;flex-direction:column;padding:10px}
.signer-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 8px 10px;font-family:"Cinzel",serif;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--ice-dim)}
.signer-x{font:inherit;letter-spacing:inherit;text-transform:inherit;color:var(--ice);background:transparent;border:1px solid var(--line);padding:9px 16px;border-radius:40px;cursor:pointer}
.signer-x:hover{border-color:var(--glow);color:#fff}
.signer-fr{flex:1;width:100%;border:1px solid var(--line);border-radius:6px;background:#02040a}
.signer-wait{color:var(--ice-dim);font-style:italic;padding:8px}
</style>''')
rep('    <a href="#sealed-story" data-go="9">Sealed Story</a>\n',
    '    <a href="#sealed-story" data-go="9">Sealed Story</a>\n    <a href="#seal" data-go="10">The Seal</a>\n')
keyrow = f'\n      <div class="seal-row"><b>Key</b><code>{fp}</code></div>' if fp else ''
rep('</main>', f'''  <section id="seal" class="song" data-cam>
    <div class="panel wide">
      <div class="eyebrow" style="justify-content:center">The Seal</div>
      <h2>Dağ Döş Signer</h2>
      <p>Every file Dağ Döş releases is signed with one key, and only Dağ Döş holds its secret half. Open the Signer to check those signatures yourself, or to make your own key and sign your own files. It works with Kleopatra and gpg.</p>
      <div class="row-c"><button class="cta" id="seal-open" type="button">Open the Signer</button></div>
      <p class="seal-note" style="text-align:center">Runs right here in your browser. Nothing is installed and nothing is downloaded; it works offline once the page has loaded.</p>{keyrow}
    </div>
  </section>
</main>
<script type="text/plain" id="signer-src">{blob}</script>''')
rep('camKeys.push({p:new THREE.Vector3(30,ringY+ringR+20,40),l:new THREE.Vector3(0,ringY+ringR,ringZ)});',
    '''camKeys.push({p:new THREE.Vector3(30,ringY+ringR+20,40),l:new THREE.Vector3(0,ringY+ringR,ringZ)});
// The Seal: pull back and up, the whole mountain under the ring.
camKeys.push({p:new THREE.Vector3(-70,peakY+75,150),l:new THREE.Vector3(0,peakY*.55,0)});''')
rep('<script type="importmap">', '''<script>
/* ---------- the seal: unpack the Signer (gzip, in-page) and open it in a framed overlay ---------- */
{const btn=document.getElementById('seal-open');let html=null,busy=false;
 async function build(){const b=document.getElementById('signer-src').textContent.trim();
   const bytes=Uint8Array.from(atob(b),c=>c.charCodeAt(0));
   const s=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   return await new Response(s).text();}
 btn.addEventListener('click',async()=>{if(busy)return;busy=true;const old=btn.textContent;btn.textContent='Opening…';
   try{if(!html)html=await build();
     const ov=document.createElement('div');ov.className='signer-ov';
     const bar=document.createElement('div');bar.className='signer-bar';
     const label=document.createElement('span');label.textContent='Dağ Döş Signer';
     const x=document.createElement('button');x.className='signer-x';x.type='button';x.textContent='✕ Close';
     const fr=document.createElement('iframe');fr.className='signer-fr';fr.setAttribute('title','Dağ Döş Signer');fr.srcdoc=html;
     x.addEventListener('click',()=>{ov.remove();document.removeEventListener('keydown',esc);});
     function esc(e){if(e.key==='Escape'){ov.remove();document.removeEventListener('keydown',esc);}}
     document.addEventListener('keydown',esc);
     bar.appendChild(label);bar.appendChild(x);ov.appendChild(bar);ov.appendChild(fr);document.body.appendChild(ov);
   }catch(e){alert('Could not open the Signer in this browser. Please use an up-to-date Chrome, Edge, Firefox or Safari.');}
   btn.textContent=old;busy=false;});}
</script>
<script type="importmap">''')
open(outp, 'w', encoding='utf-8').write(h)
print('signer gz+b64', len(blob), '| out', len(h), '| key', fp or '(none yet)')
