# Verificação da versão 1.0

Em 13/12/2026, os 10 testes de regras locais passaram com Node 26. O fluxo em perfil temporário do Edge cobriu criação, persistência, alteração de link com perda de confirmação, lote com preço decimal, filtro Destaque, fila, troca para Instagram, downloads de TXT, PNG e backup, avanço para o segundo item e largura de página em 360, 768 e 1280 px. As verificações de download conferiram conclusão, sem inspeção visual do PNG. Sem conexão a contas ou envio de conteúdo. A fila usa regras locais. Não há agentes externos em execução.

# Histórico da versão 0.1

Verificada em 11/12/2026.

## Resultado
- Seis testes automatizados aprovados: cálculos, limites de preços e comissões, links seguros, conferência do link, transparência do conteúdo e integridade dos backups.
- JavaScript validado com `node --check`; alterações verificadas com `git diff --check`.
- Navegador: cadastro, edição, busca sem resultados, geração de texto, cópia para área de transferência e persistência após recarregar verificados.
- Backup exportado, produto de teste excluído e backup restaurado com preço e pontuação preservados.
- Layout inspecionado em desktop e largura de 390 px, sem rolagem horizontal. Nenhum erro registrado no console da prévia.
- Testes usam produtos explicitamente fictícios e `example.com`; não houve conexão ou publicação em programa de afiliados.
- Revisão de arquivos e busca por padrões comuns de tokens/chaves privadas não localizaram credenciais. Essa busca não constitui garantia universal de detecção de segredos.

## Publicação e integrações
- Leitura do repositório remoto confirmada e código inicial clonado.
- Autenticação Git concluída pelo titular; código enviado para `main`. GitHub Pages ativado em `main:/docs`, com HTTPS.
- Testes no GitHub Actions e publicação do Pages concluídos com sucesso. Endereço público aberto no navegador; catálogo vazio, botão de cadastro funcional e nenhum erro de console no teste inicial.
- Demonstração: https://alisonsantana0016-wq.github.io/nexus-affiliate-br/
- APIs de afiliados continuam não confirmadas e desconectadas. A documentação oficial do Mercado Livre não ficou acessível na tentativa desta sessão; nenhum acesso à API foi presumido.

## Limites
Persistência local, sem conta, sincronização, coleta de métricas ou tarefas em segundo plano. Texto por modelos fixos, sem geração de imagens, vídeo, voz ou uso de IA externa. Valores dependem da entrada manual e precisam ser conferidos na loja antes de divulgar.

## Versão 1.1 • 13/12/2026
A IA local carregou o arquivo com SHA-256 conferido e gerou uma pergunta em português. O mecanismo emitiu aviso sobre o tipo de um token especial, corrigido pelo próprio carregador. Com uma oferta fictícia e a aba fechada, o serviço concluiu o kit. Em nova aba do Edge foram baixados TXT, PNG e MP4, com pausa e retomada da fila e remoção da oferta de teste. Atalhos de entrada no Windows e área de trabalho criados. Não foi feita reinicialização do computador, ensaio de 24 horas nem publicação em contas sociais.
