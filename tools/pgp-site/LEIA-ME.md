# Dağ Döş PGP — site para o Netlify

Site estático (sem servidor, sem build) para encriptar, decriptar e assinar com PGP no navegador. Compatível com Kleopatra e gpg.

## Publicar no Netlify (2 minutos)

**Jeito mais fácil (Netlify Drop):**
1. Entre em https://app.netlify.com/drop (faça login).
2. Arraste **esta pasta inteira** (`pgp-site`) para a página.
3. Pronto: o Netlify dá um endereço `https://algum-nome.netlify.app`. Em *Site configuration → Change site name* dá para trocar para algo como `dagdos-pgp.netlify.app`, ou ligar um domínio seu (ex.: `pgp.dagdosmusic.com.br`) em *Domain management*.

**Pelo GitHub (atualiza sozinho):** em *Add new site → Import from Git*, escolha o repositório, e em *Base directory* coloque `tools/pgp-site`. Não precisa de comando de build.

Os arquivos `_headers` e `netlify.toml` já vêm com cabeçalhos de segurança: o site é proibido de fazer qualquer conexão de rede (`connect-src 'none'`), então chaves e arquivos nunca saem do navegador.

## Arquivos

- `index.html`, `app.js`, `estilo.css`, `logo.jpg`: o site.
- `openpgp.min.js`: [OpenPGP.js](https://github.com/openpgpjs/openpgpjs) 6.3.2, sem modificações (LGPL-3.0, licença em `LICENSE-openpgpjs.txt`).

## Compatibilidade testada (gpg 2.4, o motor do Kleopatra)

- Site → gpg: mensagem encriptada e assinada; .exe de 5 MB e .zip com acento no nome, idênticos byte a byte; mensagem só com senha.
- gpg → site: mensagem encriptada e assinada (assinatura reconhecida); arquivo encriptado para a chave; arquivo com senha (`gpg -c`).
- Formato: chaves Ed25519/Curve25519 v4, AES-256, SEIPD v1.
