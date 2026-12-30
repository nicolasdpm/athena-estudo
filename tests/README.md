# Verificação do Athena Estudo

Gere os pacotes com `python empacotar.py` (ou `python3 empacotar.py`) na raiz. Use um perfil descartável se fizer a verificação manual.

1. Carregue a extensão e o tema separadamente, seguindo o [README](../README.md). Abra uma nova aba e confira se o Athena aparece.
2. Pesquise `actus` nos léxicos, clique em **Ler texto p. N** e confira a página OCR. Confira que o botão **PDF** opcional continua presente. Procure `amo` no dicionário latino e abra Gênesis 1.
3. Monte a tabela de `p ∨ ¬p`, abra o painel e confira os grupos. Salve uma nota e reabra a nova aba.
4. Confira se a limpeza automática de histórico começa desativada. Teste o modo escuro em uma página comum e confira o pedido de permissão ao ativar a regra automática para o domínio.
5. Antes de propor mudanças no auxiliar nativo, teste separadamente a instalação (`install_host.ps1` no Chromium Windows ou `install_gecko.py` no Firefox/LibreWolf) e as funções externas no sistema alvo.

## Testes automáticos

Ambiente de referência com Python em ambiente virtual, Playwright 1.66.1, Selenium 4.55.0 e geckodriver 0.37.1 no PATH. Ajuste os caminhos para os executáveis reais de Firefox e LibreWolf. Os comandos abaixo partem da raiz do projeto.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install playwright==1.66.1 selenium==4.55.0
.venv/bin/python -m playwright install chromium --no-shell
.venv/bin/python empacotar.py
.venv/bin/python tests/browsers.py chromium /usr/lib/firefox/firefox /usr/lib/librewolf/librewolf
```

Passe apenas os alvos disponíveis (por exemplo, `chromium`). O script cria perfis temporários. No Chromium, abre a nova aba do pacote extraído, executa as consultas e verifica o tema. Em Gecko, instala os XPI originais e usa uma cópia temporária instrumentada para abrir a página de estudo e devolver o resultado para `127.0.0.1`. Nenhum arquivo de testes é incluído nos pacotes gerados.
