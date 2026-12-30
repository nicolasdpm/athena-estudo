# Athena Estudo para Chromium e Firefox

O [Athena Estudo](https://github.com/nicolasdpm/athena-estudo), de nicolasdpm e colaboradores, transforma a nova aba em uma mesa de estudos. Esta adaptação compartilha a interface, o código e o acervo entre Chromium e Gecko. O tema Nocturne é opcional.

O acervo inclui seis léxicos escolásticos, dicionários em sete idiomas, Bíblia poliglota, a *Logica* de Urráburu e a gramática de Napoleão Mendes de Almeida. O caderno, o Pomodoro, as tabelas-verdade, o editor LaTeX e as ferramentas de grego e latim funcionam sem o auxiliar externo.

## Instalação

Se recebeu apenas os fontes, execute `python3 empacotar.py` ou `py -3 empacotar.py` na raiz com Python 3.10 ou superior. Os quatro pacotes ficam em `dist/`. Quem já recebeu os pacotes pode pular a compilação.

**Atualização da primeira versão Gecko** — Os IDs do Athena e do Nocturne mudaram. Antes de remover a extensão antiga, use **Configurações → Exportar .json**. Carregue a versão nova e escolha **Importar .json**. Confira as notas antes de descartar a cópia. Se instalou o auxiliar opcional, remova o registro antigo conforme as instruções abaixo antes de registrá-lo novamente.

### Chromium, Chrome, Brave e Edge

1. Extraia `Athena-Chromium.zip` para uma pasta fixa. Se estiver usando os fontes, use diretamente `athena-newtab/`.
2. Abra `chrome://extensions`, `brave://extensions` ou `edge://extensions`. Ative o modo do desenvolvedor e escolha **Carregar sem compactação**.
3. Selecione a pasta que contém o manifesto. Abra uma nova aba.
4. Se quiser o tema, extraia `Nocturne-Chromium.zip` em outra pasta e repita o procedimento. Nos fontes, use `nocturne-study-theme/`.

### Firefox e LibreWolf

O alvo é Firefox de computador 140 ou posterior. Derivados podem limitar a substituição da nova aba. A versão mínima declarada não foi testada.

1. Abra `about:debugging#/runtime/this-firefox` na barra de endereços.
2. Escolha **Carregar extensão temporária** e selecione `Athena-Firefox.xpi`. Se preferir carregar uma pasta, extraia o XPI e selecione o manifesto extraído. O manifesto da pasta de fontes é exclusivo do Chromium.
3. Abra uma nova aba e confirme a mudança se o navegador solicitar. Se outra extensão controlar a nova aba, escolha qual manter.
4. Para usar também o tema escuro, repita o procedimento com `Nocturne-Firefox.xpi`. O tema é independente.

Os pacotes de desenvolvimento estão sem assinatura. A instalação temporária termina ao reiniciar o navegador. Antes de guardar trabalho importante, faça um backup em **Configurações → Exportar .json** e salve o caderno em **Baixar .md**. Evite remover a extensão sem exportar os dados.

Para distribuição permanente no Firefox estável, revise as declarações de dados, as licenças do acervo e as exigências de revisão de código, e solicite a assinatura de cada pacote à Mozilla. A distribuição pode ser privada, sem listagem pública. Consulte [instalação temporária](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/) e [assinatura e distribuição](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/).

## O que experimentar

- Na barra de endereços, digite `at`, espaço e `lex actus`. Nos resultados, clique em **Ler texto** para abrir a transcrição da página. O OCR pode conter erros. Os PDFs de origem ficam fora do pacote.
- Experimente `at dic amo` para procurar no dicionário, ou `at note Revisar o capítulo` para acrescentar uma nota.
- Selecione uma palavra em uma página comum e abra o menu de contexto do Athena. O painel da barra de ferramentas também reúne atalhos e ferramentas de leitura. O navegador restringe scripts em páginas internas ou protegidas.
- Os dados dos léxicos, dicionários, Bíblia, gramática e lógica vêm do repositório original. Buscas em sites externos, imagens remotas escolhidas pelo usuário e funções de mídia podem usar a rede.

## Privacidade e permissões

A limpeza do histórico começa **desativada**. A opção automática pede acesso ao histórico e apaga visitas a endereços de pesquisa reconhecidos. A limpeza manual pede confirmação e examina até 5.000 URLs recentes. O navegador pode conservar uma permissão depois de desligar um recurso. Para revogá-la, abra a página de extensões do navegador (no Firefox, `about:addons`) e confira as permissões do Athena.

Os atalhos usam monogramas por padrão. A alternativa usa ícones já disponíveis como dados de abas da janela atual. A lista de atalhos não é enviada a um serviço de ícones. O acesso às abas também permite salvar conjuntos de páginas. O modo escuro automático e o bloqueio de foco solicitam acesso aos domínios escolhidos e respectivos subdomínios. O painel usa a aba ativa, a área de transferência, scripts e downloads para leitura, citações e exportações.

## Integração local opcional

**Chromium** — Para Windows, veja o [guia do auxiliar e do MiKTeX](docs/guia-instalacao-local.md). O registro automático fornecido para Chrome, Edge e Brave usa PowerShell. Nos demais sistemas, o instalador Gecko não registra o auxiliar para Chromium.

### Firefox e LibreWolf

MathJax e as consultas ao acervo funcionam sem Python. Para a compilação externa de LaTeX e as funções de mídia, extraia o código em uma pasta permanente. Execute os comandos na raiz do projeto. O instalador registra o auxiliar apenas para o usuário atual e para o ID desta extensão. Não use o instalador PowerShell do Chromium.

Em Linux ou macOS com Python 3.10 ou mais recente

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r athena-newtab/host/requirements.txt
.venv/bin/python athena-newtab/host/install_gecko.py
```

No Windows com Python 3.10 ou mais recente, em PowerShell

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r athena-newtab\host\requirements.txt
.\.venv\Scripts\python.exe athena-newtab\host\install_gecko.py
```

A compilação local também requer `pdflatex` no PATH e os pacotes TeX usados na fórmula. Compile somente entradas confiáveis. O registro aponta para o Python e o script locais. Se mudar a pasta, execute o instalador novamente. Derivados e instalações isoladas, como Flatpak ou Snap, podem exigir suporte próprio a [Native Messaging](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Native_messaging). Use `--directory` apenas quando o navegador indicar outra pasta para os manifestos.

Para remover o auxiliar, apague o manifesto e o inicializador indicados pelo instalador. No Windows, remova também a chave `HKCU\Software\Mozilla\NativeMessagingHosts\com.athena.yt_downloader` se ainda apontar para esse manifesto.

## Como o projeto está organizado

- `athena-newtab/manifest.json` contém a configuração comum e o service worker usado no Chromium. O empacotador substitui o campo de segundo plano por `background.scripts`, remove `incognito` e incorpora `manifests/firefox.json` no pacote Gecko.
- `athena-newtab/scripts/`, `styles/`, `data/` e `vendor/` contêm a interface, os mecanismos de estudo, o acervo e as dependências. A camada de armazenamento e o processo de segundo plano selecionam a API disponível no navegador.
- `athena-newtab/host/` contém os auxiliares opcionais. Eles ficam fora dos pacotes da extensão. O instalador Gecko lê o ID de `manifests/firefox.json`.
- `nocturne-study-theme/` reúne o tema Chromium e os ícones comuns. O esquema de cores para Gecko fica em `manifests/nocturne-firefox.json`.
- `empacotar.py` usa a biblioteca padrão do Python. Ele verifica a integridade dos arquivos compactados e os caminhos de ícones, scripts de segundo plano, painel e nova aba.

## Compatibilidade verificada

Em Linux, os testes em perfis temporários cobriram Chrome for Testing 161 (Chromium), Firefox 162 e LibreWolf 162. Incluíram consulta a léxicos e dicionário, OCR, Gênesis 1, lógica, carregamento do MathJax, gravação de nota, grupos do painel e permissão de histórico desativada. Veja [como reproduzir](tests/README.md). Os demais navegadores e a integração externa de mídia e TeX precisam de verificação própria.

O código mantém a [GPLv3](LICENSE). Consulte os [créditos](CREDITOS.txt) e o [guia de contribuição](CONTRIBUTING.md).
