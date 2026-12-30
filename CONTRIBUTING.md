# Como contribuir

Toda ajuda para melhorar o **Athena Estudo** é bem-vinda — desde correções pequenas de interface até novas ferramentas para estudantes.

## Fluxo básico

1. Para ideias maiores ou dúvidas de escopo, abra primeiro um tópico na aba **Discussions**.
2. Faça um **fork** do repositório.
3. Crie uma branch descritiva a partir de `main`:
   ```bash
   git checkout -b feat/nome-da-melhoria
   ```
4. Faça suas alterações mantendo o código simples, legível e sem dependências desnecessárias.
5. Gere os pacotes com `python empacotar.py` (ou `python3 empacotar.py`). Se a mudança afetar o código compartilhado, siga o [roteiro de testes](tests/README.md) em Chromium e Gecko. Registre os navegadores e as versões testadas.
6. Abra um **Pull Request** explicando de forma objetiva o que mudou e como testar.

## Regras importantes

- **Não envie bancos de dados grandes ou PDFs** nos Pull Requests.
- **Não deixe caminhos pessoais** (como `C:\Users\seu_nome\...`), chaves ou arquivos locais de configuração.
- Ao enviar uma contribuição, você concorda que ela será distribuída sob a mesma licença do projeto: **GNU GPLv3** (`LICENSE`).
