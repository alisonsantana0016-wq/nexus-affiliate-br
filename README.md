# NEXUS Commerce 1.0

Demonstração funcional para organizar produtos, links de afiliados e conteúdo em português. Entrada manual, sem dependências de produção, serviços pagos, credenciais ou integração simulada.

## Funcionalidades
- Cadastro, edição e exclusão de produtos com preços, categoria, loja, comissão e link HTTPS.
- Busca, filtros e ordenação por preço, nome ou pontuação.
- Pontuação: desconto limitado a 50 pontos + comissão limitada a 20% × 1,5 + 20 pontos para link conferido pelo usuário. Não prevê vendas.
- Rascunhos de WhatsApp, Telegram, Instagram e roteiro curto, gerados por modelos locais com divulgação de afiliação. Sem IA externa e sem publicação automática.
- Persistência no localStorage, exportação e importação de backup JSON validado.
- Catálogo começa vazio: não há preços, ganhos ou integrações fictícias.

## Rotina de divulgação
Use **Colar planilha** para inserir até 1.000 itens no catálogo (backup de até 2 MB). Cole uma linha por produto, sem cabeçalho, com colunas separadas por tabulação ou ponto e vírgula. Ordem das colunas: nome, loja, preço atual, anterior, comissão, link, categoria opcional e validade opcional (AAAA-MM-DD). Sem preço anterior, o atual é repetido. Comissão vazia vale zero.

A fila inclui links conferidos por você até o fim do dia de validade no horário local. A maior pontuação vem primeiro, com desempate pela comissão estimada. Baixe todos os textos em TXT ou prepare uma oferta por vez, com arte PNG de 1080 × 1350. Edições no texto são temporárias e não alteram o arquivo em lote. Após publicar no canal escolhido, marque a oferta como divulgada para avançar. Editar um produto o devolve à revisão ou à fila. Nenhum envio automático é feito.

## Executar e testar
Requer Node.js 22 ou superior para desenvolvimento. Sem instalação de pacotes:
```sh
npm test
npm start
```
Acesse http://127.0.0.1:4173. O site usa apenas arquivos estáticos da pasta `docs/`. Não abra index.html pelo protocolo file.

## GitHub Pages
No repositório `alisonsantana0016-wq/nexus-affiliate-br`, abra **Settings → Pages → Build and deployment → Deploy from a branch**, selecione **main** e **/docs** e salve. Aguarde o deploy concluir.

Demonstração publicada e verificada em 11/12/2026: https://alisonsantana0016-wq.github.io/nexus-affiliate-br/

A demonstração não oferece checkout ou processamento de pagamentos. Não exige domínio comprado, banco hospedado ou API paga. Os cadastros dos visitantes não são publicados no repositório.

## Segurança e limitações
- Não insira tokens, senhas ou chaves nos campos, backups ou repositório. Não há autenticação de contas nesta versão.
- Dados ficam no navegador/origem atual, sem sincronização entre aparelhos. Limpar os dados do navegador pode apagar o catálogo. Exporte backups. Quem compartilha o perfil de navegador tem acesso aos dados.
- Links HTTPS são validados; parâmetros comuns de credenciais são rejeitados. A verificação não detecta todos os segredos possíveis. Nunca cole credenciais.
- Conteúdo é renderizado como texto, nunca HTML. Links externos usam `noopener noreferrer sponsored`. Sem rastreadores ou scripts remotos.
- Comissão é estimativa informada manualmente. Nenhum clique, conversão, tendência, preço ou disponibilidade é verificado remotamente.
- Importar substitui o catálogo após validação e confirmação. Importe apenas backups de confiança e confira os links antes de divulgar.

## Integrações
O endereço `oauth-return.html` é um retorno reservado e explicitamente inativo para o cadastro no DevCenter. Não inicia OAuth, não valida state, não troca códigos por tokens e não conecta contas. Remove consulta e fragmento da barra de endereço e bloqueia conexões por CSP. Não use para autenticação real antes de implementar e validar o fluxo completo em infraestrutura adequada. Como em qualquer página hospedada, a requisição inicial pode aparecer nos registros técnicos do provedor.

Mercado Livre e demais provedores: **não conectados**. A API de afiliados, geração de links, comissões e conversões não foram confirmadas para esta aplicação. Aprovação de uma aplicação convencional não é autorização para essas funções.

Antes de implementar um conector, confirmar documentação oficial, operações, permissões e autorização do titular. Registrar uma chamada real com resultado sanitizado. OAuth e segredos exigem componente servidor seguro; nunca armazená-los no GitHub Pages. Não usar scraping autenticado ou endpoints privados.

Referências para validação futura:
- https://developers.mercadolivre.com.br/pt_br/permissoes-funcionais
- https://developers.mercadolivre.com.br/pt_br/autenticacao-e-autorizacao
- https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages

## Verificação manual
1. Cadastre produto com preços 100/50, comissão 20% e link HTTPS conferido: pontuação 100, estimativa R$ 10.
2. Recarregue, edite e busque o produto; confirme persistência.
3. Gere cada formato, revise e copie; confira aviso de afiliação.
4. Exporte, exclua e reimporte o backup; confirme recuperação.
5. Verifique formulário e navegação em tela pequena e com teclado.
