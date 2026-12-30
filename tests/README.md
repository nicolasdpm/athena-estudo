# Verificação do Athena

Gere os pacotes com `python3 empacotar.py` na raiz. Use um perfil descartável se fizer a verificação manual.

1. Carregue a extensão e o tema separadamente, seguindo o [README](../README.md). Abra uma nova aba e confira se o Athena aparece.
2. Pesquise `actus` nos léxicos, abra **Ler texto** e confira a página. Procure `amo` no dicionário latino e abra Gênesis 1.
3. Monte a tabela de `p ∨ ¬p`, abra o painel e confira os grupos. Salve uma nota e reabra a nova aba.
4. Confira se o histórico está desativado por padrão. Teste o modo escuro em uma página comum e confira o pedido de permissão ao ativar a regra automática para o domínio.
5. Antes de propor mudanças no auxiliar, teste separadamente a instalação nativa e as funções externas no sistema alvo.

## Testes automáticos em Linux

Ambiente de referência com Python em ambiente virtual, Playwright 1.66.1, Selenium 4.55.0 e geckodriver 0.37.1 no PATH. Ajuste os caminhos para os executáveis reais de Firefox e LibreWolf. Os comandos abaixo partem da raiz do projeto.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install playwright==1.66.1 selenium==4.55.0
.venv/bin/python -m playwright install chromium --no-shell
.venv/bin/python empacotar.py
.venv/bin/python tests/browsers.py chromium /usr/lib/firefox/firefox /usr/lib/librewolf/librewolf
```

Passe apenas os alvos disponíveis, por exemplo `chromium`. O teste cria perfis novos. No Chromium, abre a nova aba do pacote extraído, executa as consultas e verifica o registro do tema no perfil descartável. Em Gecko, instala os XPI originais e usa uma cópia temporária instrumentada para abrir a página de estudo e devolver o resultado a um servidor restrito a 127.0.0.1. Nenhum arquivo de testes é incluído nos pacotes.

Os testes exercitam o conteúdo do painel em um iframe. A aparência do painel na barra, as caixas de permissão, o acionamento manual dos menus, a renderização visual do tema e o auxiliar externo exigem conferência à parte.
