# Athena Estudo

![Licença: GPLv3](https://img.shields.io/badge/licen%C3%A7a-GPLv3-blue.svg)
![Pré-release](https://img.shields.io/badge/vers%C3%A3o-v0.10.0--beta.1-amber.svg)
![Navegador](https://img.shields.io/badge/navegador-Chrome%20%7C%20Brave%20%7C%20Edge%20%7C%20Firefox%20%7C%20LibreWolf-lightgrey.svg)
![Offline](https://img.shields.io/badge/uso-offline--first-success.svg)

Extensão **local e sem rastreamento** para Chrome, Brave, Edge, Firefox e LibreWolf, feita para todos os estudantes — especialmente de **Filosofia, Escolástica, Línguas Clássicas, Lógica, Matemática e Programação**.

> **Aviso de pré-release (`v0.10.0-beta.1`)**
>
> Esta é uma versão **pré-release**, já totalmente utilizável no dia a dia, mas ainda em polimento. Sugestões, relatos de erro e *Pull Requests* são muito bem-vindos.
>
> **Sobre o acervo público:** nesta versão não estão todas as obras que poderiam entrar porque um banco de dados completo de autores ficaria grande demais para distribuir aqui. Mesmo assim, o que já vem incluído — **dicionários offline em 7 idiomas, Bíblia poliglota (73 livros com leitura fonética), 6 léxicos escolásticos indexados, a *Logica* de Urráburu e a *Gramática Latina* de Napoleão Mendes de Almeida** — já cobre muito bem o estudo diário.
>
> Talvez no futuro eu publique uma versão separada com toda a base completa (mais de **53 mil obras só de autores escolásticos**), mas isso fica para depois. O objetivo agora é desenvolver e melhorar a extensão e suas funcionalidades junto com quem usa.

---

## O que ela faz

- **Nova Guia limpa + Pomodoro + Mesas de Trabalho:** atalhos organizados por área (*Escolástica & Patrística*, *Latim, Grego & Humanismo*, *Filosofia Moderna*, *Matemática & Lógica*, *Programação & Dev*), timer Pomodoro e abertura de grupos de abas em um clique.
- **Ícones configuráveis e privacidade por padrão:** escolha nas Configurações entre **ícones locais privados** (padrão, sem enviar sua lista de atalhos ao Google), **ícones online via Google** (opcional) ou **monogramas minimalistas**. A limpeza automática de histórico começa desativada e só pede permissão se você quiser ativar.
- **Léxicos Escolásticos & Urráburu:** busca offline em 6 léxicos filosófico-teológicos (Signoriello, Lex. Philosophico-Theologicum, Zama Mellini, Chauvin, Goclenius e Index Latinorum) com **leitor OCR integrado** (`Ler texto p. N`), botão opcional para abrir seu **PDF local** e navegação estruturada na *Logica* de Urráburu.
- **Grego Politônico, Latim & Gramática do Napoleão:** conversor Beta-Code, busca flexível (aceita transliteração como `ousia`), macrons latinos e a *Gramática Latina* de Napoleão Mendes de Almeida completa, com busca, índice analítico e tabelas.
- **Dicionários offline (7 idiomas):** Latim, Grego, Hebraico, Italiano, Alemão, Francês e Português.
- **Bíblia Poliglota (73 livros):** visualização lado a lado com transliteração fonética para o português em grego e hebraico.
- **Lógica, Matemática & LaTeX:** tabela-verdade (FNC/FND), lógica modal em modelos de Kripke, silogismos, matrizes, plotter 2D e editor LaTeX (instantâneo offline via MathJax 3 + modo opcional com MiKTeX local).
- **Ferramentas Dev & Produtividade:** conversor de bases, JSON, Regex, Unicode, paleta rápida (`Alt+K`), omnibox (`at` + `Tab`), citações em ABNT/BibTeX e modo escuro por site.
- **YouTube (opcional):** extrator de transcrição limpa em `.txt` (nativo no navegador) e downloader MP4/MP3 (via host local opcional).

---

## Como instalar (guia rápido)

Como boa parte de quem vai usar vem da filosofia — e estudante de filosofia só sabe filosofia, quando muito —, deixei tudo bem mastigado para ninguém sofrer instalando.

### 1. Chrome, Brave e Edge (Chromium)

1. Baixe `Athena-Chromium.zip` na aba **Releases** (ou o código-fonte em **Code → Download ZIP**).
2. Extraia em uma pasta fixa (por exemplo, `C:\AthenaEstudo`). Não apague nem mova essa pasta depois.
3. Abra `chrome://extensions` (ou `brave://extensions` / `edge://extensions`) e ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e selecione a pasta extraída (ou `athena-newtab/`, se baixou o código-fonte).
5. *(Opcional)* Faça o mesmo para `Nocturne-Chromium.zip` / `nocturne-study-theme/` se quiser o tema escuro na moldura do navegador.

### 2. Firefox e LibreWolf (Gecko)

1. Baixe `Athena-Firefox.xpi` na aba **Releases** (ou gere os 4 pacotes localmente rodando `python empacotar.py`).
2. Abra `about:debugging#/runtime/this-firefox` na barra de endereços.
3. Clique em **Carregar extensão temporária** e selecione `Athena-Firefox.xpi`.
4. *(Opcional)* Repita o procedimento com `Nocturne-Firefox.xpi` para o tema escuro.

> **Nota para Firefox/LibreWolf:** como o `.xpi` ainda não é assinado pela Mozilla, a instalação temporária some ao reiniciar o navegador. Antes de guardar anotações importantes, faça backup em **Configurações → Exportar .json** (e do caderno em **Baixar .md**).

Pronto! A Nova Guia, os dicionários, a Bíblia, os léxicos com OCR, a Gramática Latina, a lógica, o LaTeX instantâneo e a transcrição do YouTube já funcionam **sem instalar mais nada**.

### 3. Extras locais opcionais (YouTube MP4/MP3 e MiKTeX Real)

Para manter o repositório leve, programas externos não vêm empacotados aqui:

- **LaTeX Instantâneo:** já funciona direto na extensão, sem MiKTeX.
- **MiKTeX (opcional):** só é necessário se você quiser compilar pacotes TeX pesados (`tikz`, `tikz-cd`, `bussproofs`, `ebproof`, `forest`).
- **YouTube MP4/MP3 e MiKTeX local:** dependem apenas do Python 3 e dos scripts em `athena-newtab/host/` (`install_host.ps1` para Chromium no Windows ou `install_gecko.py` para Firefox/LibreWolf).

O passo a passo detalhado, feito para leigos, está em [docs/guia-instalacao-local.md](docs/guia-instalacao-local.md).

---

## Estrutura do repositório

```text
athena-estudo/
├── athena-newtab/          # Extensão principal (Manifest V3 + código compartilhado)
│   ├── data/               # Dicionários, Bíblia, léxicos, Urráburu e Gramática
│   ├── host/               # Host local opcional (Python: YouTube + MiKTeX)
│   ├── icons/              # Ícones da extensão
│   ├── scripts/            # Lógica da extensão e motores offline
│   ├── styles/             # Estilos (Nova Guia e Popup)
│   └── vendor/             # MathJax 3 offline
├── nocturne-study-theme/   # Tema escuro complementar para Chromium
├── manifests/              # Manifestos específicos para Firefox/LibreWolf
├── empacotar.py            # Gera pacotes Chromium (.zip) e Firefox (.xpi) em dist/
├── tests/                  # Roteiro e scripts de teste automatizado
├── docs/                   # Guias de instalação e uso
├── extras/                 # Favoritos exportáveis de filosofia e estudos
├── .github/                # Templates de Issues e Pull Requests
├── CONTRIBUTING.md         # Como contribuir com o projeto
└── LICENSE                 # GNU GPLv3
```

---

## Como participar

O projeto é aberto para todos os estudantes que queiram testar, sugerir ideias ou programar novas funções:

- **Discussions:** tire dúvidas, compartilhe ideias ou sugira recursos novos.
- **Issues:** reporte bugs ou problemas encontrados ao testar.
- **Pull Requests:** veja as orientações curtas em [CONTRIBUTING.md](CONTRIBUTING.md).

Agradecimento especial ao `@Nyzius` pela iniciativa do suporte a Firefox/LibreWolf, do empacotador multi-navegador e da leitura OCR das páginas dos léxicos.

---

## Licença

Distribuído sob a licença **GNU General Public License v3.0 (GPLv3)** — veja o arquivo [LICENSE](LICENSE).

Você pode usar, estudar, modificar e redistribuir este projeto livremente, desde que mantenha os créditos e publique qualquer versão derivada sob a **mesma licença GPLv3**.
