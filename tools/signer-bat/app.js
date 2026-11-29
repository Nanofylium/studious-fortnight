(function(){
"use strict";
/* Dağ Döş Signer: sign and verify with OpenPGP, all inside this page. */
var LS_PRIV="dagdos.pgp.privada", LS_PUB="dagdos.pgp.publica", LS_REV="dagdos.pgp.revogacao";
var st={priv:null,pub:null,privArmored:null,pubArmored:null,rev:null,unlocked:null};
var DAGDOS_PUB=(document.getElementById("dagdosKey").textContent||"").trim(); // Dağ Döş public key, filled in at build time (may be empty)

function $(id){return document.getElementById(id)}
function show(id,kind,text){var e=$(id);e.className="msg "+kind;e.textContent=text}
function clear(id){var e=$(id);e.className="msg";e.textContent=""}
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){}}
function fmtFp(h){return h.toUpperCase().replace(/(.{4})/g,"$1 ").trim()}
function fmtDate(d){try{return d.toLocaleString("en-GB")}catch(e){return String(d)}}
function download(name,content,type){
  var b=new Blob([content],{type:type||"text/plain"});var u=URL.createObjectURL(b);
  var a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1000);
}
function copy(txt,msgId){
  (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject())
    .then(function(){show(msgId,"ok","Copied.")})
    .catch(function(){show(msgId,"info","Could not copy automatically. Select the text and copy it.")});
}
function readFile(f){return new Promise(function(r,j){var fr=new FileReader();fr.onload=function(){r(new Uint8Array(fr.result))};fr.onerror=function(){j(fr.error)};fr.readAsArrayBuffer(f)})}
function readText(f){return new Promise(function(r,j){var fr=new FileReader();fr.onload=function(){r(fr.result)};fr.onerror=function(){j(fr.error)};fr.readAsText(f)})}
function keyName(k){var u=k.getUserIDs();return u.length?u[0]:"(no name)"}
function err(e){var m=(e&&e.message)||String(e);
  if(/passphrase|Incorrect key passphrase/i.test(m))return "Wrong passphrase.";
  return m}

// tabs
Array.prototype.forEach.call(document.querySelectorAll("nav button"),function(b){
  b.addEventListener("click",function(){
    Array.prototype.forEach.call(document.querySelectorAll("nav button"),function(x){x.setAttribute("aria-selected",x===b?"true":"false")});
    Array.prototype.forEach.call(document.querySelectorAll("main section"),function(s){s.classList.toggle("on",s.id===b.dataset.tab)});
  });
});

async function load(privArmored,save){
  var priv=await openpgp.readPrivateKey({armoredKey:privArmored});
  if(priv.isDecrypted())throw new Error("This secret key has no passphrase. Set one in Kleopatra or gpg first.");
  st.priv=priv;st.privArmored=priv.armor();st.pub=priv.toPublic();st.pubArmored=st.pub.armor();st.unlocked=null;
  if(save){lsSet(LS_PRIV,st.privArmored);lsSet(LS_PUB,st.pubArmored)}
  refresh();
}
function refresh(){
  var has=!!st.priv;
  $("noKey").classList.toggle("hide",has);$("hasKey").classList.toggle("hide",!has);
  $("btnRev").classList.toggle("hide",!st.rev);
  if(has){
    $("kId").textContent=keyName(st.priv);
    $("kFp").textContent=fmtFp(st.priv.getFingerprint());
    $("kDate").textContent="Created "+fmtDate(st.priv.getCreationTime());
  }
  Array.prototype.forEach.call(document.querySelectorAll(".passBox"),function(s){s.classList.toggle("hide",!!st.unlocked)});
}
async function unlockedKey(passId){
  if(!st.priv)throw new Error("Create or open your key first, in tab 1.");
  if(st.unlocked)return st.unlocked;
  var pass=$(passId).value;
  if(!pass)throw new Error("Type the key passphrase.");
  var k=await openpgp.decryptKey({privateKey:st.priv,passphrase:pass});
  st.unlocked=k;
  Array.prototype.forEach.call(document.querySelectorAll(".pass"),function(s){s.value=""});
  refresh();
  return k;
}

// generate
$("btnGen").addEventListener("click",async function(){
  var name=$("gName").value.trim(),email=$("gEmail").value.trim(),s1=$("gPass").value,s2=$("gPass2").value;
  if(!name)return show("gMsg","bad","Enter a name.");
  if(s1.length<8)return show("gMsg","bad","The passphrase needs at least 8 characters. A sentence is better.");
  if(s1!==s2)return show("gMsg","bad","The two passphrases do not match.");
  this.disabled=true;show("gMsg","info","Creating the key…");
  try{
    var uid={name:name};if(email)uid.email=email;
    var r=await openpgp.generateKey({type:"ecc",curve:"curve25519Legacy",userIDs:[uid],passphrase:s1,format:"armored"});
    st.rev=r.revocationCertificate;lsSet(LS_REV,st.rev);
    await load(r.privateKey,true);
    $("gPass").value=$("gPass2").value="";clear("gMsg");
    show("kMsg","ok","Key created. Now download the secret key backup and the revocation certificate and keep them somewhere safe, off this computer.");
  }catch(e){show("gMsg","bad",err(e))}
  this.disabled=false;
});

// import
$("impFile").addEventListener("change",async function(){if(this.files[0])$("impText").value=await readText(this.files[0]);this.value=""});
$("btnImport").addEventListener("click",async function(){
  var t=$("impText").value.trim();
  if(!t)return show("iMsg","bad","Choose the file or paste the key.");
  if(/PUBLIC KEY BLOCK/.test(t)&&!/PRIVATE KEY BLOCK/.test(t))return show("iMsg","bad","That is a public key. Signing needs the secret key (the backup).");
  try{await load(t,true);st.rev=null;lsDel(LS_REV);refresh();$("impText").value="";clear("iMsg");show("kMsg","ok","Key opened.")}
  catch(e){show("iMsg","bad","Could not read this key: "+err(e))}
});

$("btnPub").addEventListener("click",function(){download("dag-dos-public-key.asc",st.pubArmored,"application/pgp-keys")});
$("btnPubCopy").addEventListener("click",function(){copy(st.pubArmored,"kMsg")});
$("btnPriv").addEventListener("click",function(){download("dag-dos-SECRET-key-backup.asc",st.privArmored,"application/pgp-keys")});
$("btnRev").addEventListener("click",function(){if(st.rev)download("dag-dos-revocation.asc",st.rev,"application/pgp-keys")});
$("btnLock").addEventListener("click",function(){st.unlocked=null;refresh();show("kMsg","ok","Locked. The passphrase will be asked again to sign.")});
$("btnForget").addEventListener("click",function(){
  if(this.dataset.conf!=="1"){this.dataset.conf="1";this.textContent="Click again to confirm (have a backup?)";return}
  lsDel(LS_PRIV);lsDel(LS_PUB);lsDel(LS_REV);st={priv:null,pub:null,privArmored:null,pubArmored:null,rev:null,unlocked:null};
  this.dataset.conf="";this.textContent="Remove the key from this computer";clear("kMsg");refresh();
});

// sign text
$("btnSignText").addEventListener("click",async function(){
  var t=$("tIn").value;
  if(!t.trim())return show("tMsg","bad","Write the text first.");
  this.disabled=true;
  try{
    var k=await unlockedKey("tPass");
    var msg=await openpgp.createCleartextMessage({text:t});
    var out=await openpgp.sign({message:msg,signingKeys:k});
    $("tOut").value=out;$("tOutBox").classList.remove("hide");
    show("tMsg","ok","Signed by "+keyName(st.priv)+".");
  }catch(e){show("tMsg","bad",err(e))}
  this.disabled=false;
});
$("btnCopyText").addEventListener("click",function(){copy($("tOut").value,"tMsg")});
$("btnSaveText").addEventListener("click",function(){download("signed-text.txt.asc",$("tOut").value)});

// sign files
$("btnSignFiles").addEventListener("click",async function(){
  var fs=$("aFiles").files;
  if(!fs.length)return show("aMsg","bad","Choose one or more files.");
  this.disabled=true;
  try{
    var k=await unlockedKey("aPass");
    var done=[];
    for(var i=0;i<fs.length;i++){
      show("aMsg","info","Signing "+fs[i].name+"…");
      var m=await openpgp.createMessage({binary:await readFile(fs[i])});
      var sig=await openpgp.sign({message:m,signingKeys:k,detached:true});
      download(fs[i].name+".asc",sig,"application/pgp-signature");
      done.push(fs[i].name+".asc");
      await new Promise(function(r){setTimeout(r,300)});
    }
    show("aMsg","ok","Done. Downloaded:\n"+done.join("\n")+"\n\nSend each .asc together with the file of the same name.");
  }catch(e){show("aMsg","bad",err(e))}
  this.disabled=false;
});

// verify
async function readSig(f){
  var b=await readFile(f);
  var t=new TextDecoder().decode(b);
  if(/-----BEGIN PGP SIGNATURE-----/.test(t))return openpgp.readSignature({armoredSignature:t});
  return openpgp.readSignature({binarySignature:b});
}
$("btnVerify").addEventListener("click",async function(){
  this.disabled=true;
  try{
    var keys,ct=$("vKey").value.trim();
    if(ct)keys=await openpgp.readKeys({armoredKeys:ct});
    else{keys=[];if(DAGDOS_PUB)keys=keys.concat(await openpgp.readKeys({armoredKeys:DAGDOS_PUB}));if(st.pub)keys.push(st.pub);}
    if(!keys.length)throw new Error("Paste the public key of the signer (or create or open yours in tab 1).");
    var res,what="";
    var vt=$("vText").value.trim();
    if(vt){
      res=await openpgp.verify({message:await openpgp.readCleartextMessage({cleartextMessage:vt}),verificationKeys:keys});
    }else{
      var fa=$("vFile").files[0],fsig=$("vSig").files[0];
      if(!fa||!fsig)throw new Error("Paste a signed text, or choose the file and its signature.");
      var sig=await readSig(fsig);
      res=await openpgp.verify({message:await openpgp.createMessage({binary:await readFile(fa)}),signature:sig,verificationKeys:keys});
      what=fa.name;
    }
    var s=res.signatures[0];
    try{await s.verified}catch(e){
      var noKey=/Could not find signing key/i.test(e.message||"");
      throw new Error(noKey?"This signature was made by another key (ID "+s.keyID.toHex().toUpperCase()+"). Paste the right public key.":"INVALID SIGNATURE. The content was changed, or it was not signed by this key.");
    }
    var who=keys.find(function(k){return k.getKeys(s.keyID).length});
    var pkt=(await s.signature).packets[0];
    show("vMsg","ok","✔ Valid signature\n"+(what?"File: "+what+"\n":"")+"Signed by: "+(who?keyName(who):"?")+"\nFingerprint: "+(who?fmtFp(who.getFingerprint()):s.keyID.toHex())+"\nDate: "+fmtDate(pkt.created));
  }catch(e){var m=e.message||String(e);show("vMsg","bad",/^(INVALID|This signature)/.test(m)?m:"Could not verify: "+err(e))}
  this.disabled=false;
});

// start
(async function(){
  if(DAGDOS_PUB){try{var dk=await openpgp.readKey({armoredKey:DAGDOS_PUB});$("ddFp").textContent=fmtFp(dk.getFingerprint());$("ddBox").classList.remove("hide")}catch(e){}}
  var p=lsGet(LS_PRIV);
  if(p){try{await load(p,false);st.rev=lsGet(LS_REV);refresh()}catch(e){}}
  refresh();
  window.__ready=true;
})();
})();
