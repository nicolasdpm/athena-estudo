# Guia de Instalação Local (Passo a Passo)

Este guia foi escrito pensando em quem **não** tem intimidade com terminal ou programação. Se você só quer usar os dicionários, a Bíblia, os léxicos, a Gramática Latina, a lógica e o LaTeX instantâneo, **só precisa da Parte 1**.

As Partes 2 e 3 são **opcionais**.

---

## Parte 1 — Instalar a extensão e o tema

### No Chrome, Brave ou Edge (Chromium)

1. Na página **Releases** do GitHub, baixe `Athena-Chromium.zip` (ou clique em **Code → Download ZIP** para o código-fonte completo).
2. Extraia o arquivo baixado para uma pasta fixa que você não vai apagar — por exemplo: `C:\AthenaEstudo`.
3. Abra seu navegador (Chrome, Brave ou Edge) e digite na barra de endereços:
   ```text
   chrome://extensions
   ```
   *(No Edge funciona `edge://extensions`; no Brave, `brave://extensions`.)*
4. Ative a chave **Modo do desenvolvedor** no canto superior direito.
5. Clique em **Carregar sem compactação** e escolha a pasta extraída (ou `C:\AthenaEstudo\athena-newtab` se baixou o código-fonte).
6. *(Opcional)* Repita o procedimento para o tema escuro (`Nocturne-Chromium.zip` ou `C:\AthenaEstudo\nocturne-study-theme`).

### No Firefox ou LibreWolf (Gecko)

1. Na página **Releases** do GitHub, baixe `Athena-Firefox.xpi` (ou, se baixou o código-fonte, rode `python empacotar.py` na raiz para gerar os arquivos em `dist/`).
2. Digite na barra de endereços:
   ```text
   about:debugging#/runtime/this-firefox
   ```
3. Clique em **Carregar extensão temporária** e escolha o arquivo `Athena-Firefox.xpi`.
4. *(Opcional)* Repita com `Nocturne-Firefox.xpi` para o tema escuro.

> **Lembrete:** enquanto o `.xpi` não for assinado pela Mozilla, o Firefox remove a extensão temporária quando você fecha o navegador. Guarde suas notas com **Configurações → Exportar .json** (e **Baixar .md** no caderno).

Abra uma **nova guia**. Tudo já deve funcionar offline na hora.

### Favoritos opcionais

Se quiser importar a coleção de links de Filosofia, Escolástica, Línguas Clássicas, Matemática e Dev:

1. No navegador, abra o gerenciador de favoritos (`Ctrl + Shift + O`).
2. Clique no menu `⋮` → **Importar favoritos**.
3. Escolha o arquivo `extras\favoritos-filosofia-estudos.html`.

---

## Parte 2 — Ativar Download de YouTube (MP4/MP3) *(Opcional)*

Por padrão, o navegador não consegue rodar `yt-dlp` ou `FFmpeg` sozinho. Para habilitar essa função, você precisa instalar um pequeno auxiliar local:

1. **Instale o Python 3:** baixe em [python.org/downloads](https://www.python.org/downloads/).
   - **Importante:** na primeira tela do instalador, marque a caixinha **`Add python.exe to PATH`**.
2. **Copie o ID da extensão:** abra `chrome://extensions`, ache o card **Athena Estudo — Nova Guia** e copie o código em **ID** (algo parecido com `abcdefghijklmnop...`).
3. **Abra o PowerShell** dentro da pasta `C:\AthenaEstudo` (clique na barra de endereço do Explorador de Arquivos, digite `powershell` e aperte `Enter`).
4. **Instale as dependências Python** rodando:
   ```powershell
   pip install -r .\athena-newtab\host\requirements.txt
   ```
5. **Registre o host local:**
   - **No Chrome, Brave ou Edge (Windows):** substitua `<SEU_ID>` pelo código copiado no passo 2:
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\athena-newtab\host\install_host.ps1 -ExtensionId "<SEU_ID>"
     ```
   - **No Firefox ou LibreWolf (Windows, Linux ou macOS):** rode:
     ```powershell
     py -3 .\athena-newtab\host\install_gecko.py
     ```
     *(No Linux/macOS, use `python3 athena-newtab/host/install_gecko.py`.)*
6. Recarregue a extensão no navegador (`chrome://extensions` → **Atualizar (`↻`)**, ou recarregue em `about:debugging`).

Pronto: ao abrir um vídeo no YouTube e clicar no ícone da extensão, o painel de download em MP4/MP3 deve funcionar.

---

## Parte 3 — Ativar LaTeX Real com MiKTeX *(Opcional)*

A aba **Matemática → LaTeX** já vem com o **MathJax 3 offline**, que cobre quase tudo sem você precisar instalar nada.

Só faça esta parte se quiser usar pacotes TeX avançados como `tikz`, `tikz-cd`, `forest`, `bussproofs`, `ebproof` ou `tipa`:

1. Conclua primeiro a **Parte 2** (ela cria a ponte local entre o Chrome e o seu computador).
2. Baixe e instale o **MiKTeX** em [miktex.org/download](https://miktex.org/download).
3. Durante a instalação (ou na primeira compilação), deixe a opção *"Install missing packages on-the-fly"* como **Always** (para ele baixar sozinho qualquer pacote que faltar).
4. Recarregue a extensão em `chrome://extensions` e clique em **TeX Real (MiKTeX)** na aba Matemática.

---

## Problemas comuns

- **A extensão sumiu depois que reiniciei ou movi a pasta:** não apague nem mova `C:\AthenaEstudo`. Se mover, remova a antiga em `chrome://extensions` e carregue de novo no novo caminho.
- **"Host local não conectado":** rode novamente o comando do passo 5 da Parte 2 usando o ID exato exibido em `chrome://extensions` e depois clique em **Atualizar (`↻`)**.
- **Quero atualizar para uma versão nova:** baixe a nova versão, substitua os arquivos na pasta `C:\AthenaEstudo` e clique em **Atualizar (`↻`)** em `chrome://extensions`.
- **Links nos léxicos:** o botão **Ler texto p. N** abre a transcrição OCR direto na extensão, sem precisar dos PDFs. Se você tiver os PDFs originais no computador, clique em **PDF** — na primeira vez a extensão pergunta o caminho da pasta onde eles estão salvos.
