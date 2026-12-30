# Chromium no Windows

Para Firefox ou LibreWolf, siga o [guia de instalação Gecko](../README.md#firefox-e-librewolf). O instalador PowerShell desta página é específico para Chrome, Edge e Brave.

Este guia foi escrito pensando em quem **não** tem intimidade com terminal ou programação. Se você só quer usar os dicionários, a Bíblia, os léxicos, a Gramática Latina, a lógica e o LaTeX instantâneo, **só precisa da Parte 1**.

As Partes 2 e 3 são **opcionais**.

---

## Parte 1 — Instalar a extensão e o tema

1. Na página do repositório no GitHub, clique no botão verde **Code** e depois em **Download ZIP**.
2. Extraia o arquivo baixado para uma pasta fácil de achar e que você não vai apagar — por exemplo: `C:\AthenaEstudo`.
3. Abra seu navegador (Chrome, Brave ou Edge) e digite na barra de endereços:
   ```text
   chrome://extensions
   ```
   *(No Edge funciona `edge://extensions`; no Brave, `brave://extensions`.)*
4. Ative a chave **Modo do desenvolvedor** no canto superior direito.
5. Clique em **Carregar sem compactação** e escolha a pasta:
   ```text
   C:\AthenaEstudo\athena-newtab
   ```
6. *(Opcional)* Clique em **Carregar sem compactação** de novo e escolha:
   ```text
   C:\AthenaEstudo\nocturne-study-theme
   ```
   para aplicar o tema escuro na barra de abas.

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
5. **Registre o host local** substituindo `<SEU_ID>` pelo código copiado no passo 2:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\athena-newtab\host\install_host.ps1 -ExtensionId "<SEU_ID>"
   ```
6. Volte em `chrome://extensions` e clique no ícone **Atualizar (`↻`)** no card da extensão.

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
- **Links "Abrir PDF p. N" nos léxicos:** o texto dos 6 léxicos já está indexado offline. Se você tiver os PDFs originais no seu computador, na primeira vez que clicar em *Abrir PDF* a extensão vai perguntar o caminho da pasta onde eles estão salvos.
