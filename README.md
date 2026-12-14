# NEXUS Commerce 1.1

## Central privada no Windows
O atalho NEXUS Commerce abre http://127.0.0.1:4387/ neste computador. A demonstração pública e o painel privado têm catálogos separados. Transfira dados existentes por Exportar backup e Importar backup (substitui o catálogo). Cadastre novas ofertas diretamente na central privada.

O processo local verifica a fila a cada 30 segundos e após salvar. Valida as datas e a confirmação manual, ordena por pontuação, evita links duplicados e cria um kit por versão da oferta. O modelo Qwen2.5 1.5B Instruct Q4_K_M sugere uma pergunta em português. O filtro usa o texto padrão se a sugestão não atender ao formato. Os dados comerciais vêm do cadastro. A arte e o vídeo vertical de 10 segundos são gerados localmente. Revise os textos e os valores. A publicação depende dos canais do titular. A agenda privada pode enviar Reels pelo Instagram. Preços e links de lojas continuam manuais.

A pausa impede novos trabalhos após o atual. O serviço precisa do computador ligado, acordado e com a sessão iniciada. A pasta work contém modelo, catálogo, cópia anterior e materiais privados. A exclusão de um produto tira o kit da fila, mas os arquivos antigos permanecem no disco. Não compartilhe essa pasta. Outros usuários e programas da máquina podem acessar o serviço local. Para remover o início automático, retire apenas o atalho NEXUS Commerce - Agentes na pasta shell:startup. Para reiniciar manualmente use npm run agents na raiz do repositório.

Para reinstalar em Windows x64, use Node 26, npm ci --ignore-scripts e salve [o modelo](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf) em work/model.gguf. O serviço confere o SHA-256 antes do carregamento. O modelo e as dependências instaladas não fazem parte do ZIP.

## Demonstração pública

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

## Redes sociais
No painel privado, use Instagram ou TikTok em um kit pronto para revisar o MP4, copiar a legenda e abrir a rede. O envio assistido não publica sozinho nem altera a situação da oferta. O TikTok Studio exige a confirmação do criador. A API Direct Post exclui ferramentas internas destinadas apenas às contas da própria equipe (https://developers.tiktok.com/docs/en/content-sharing-guidelines).

### Agenda privada do Instagram

Apenas a central local usa o login unificado da Meta. O token do perfil da marca fica protegido com DPAPI para o usuário atual do Windows em work/instagram.dpapi. O arquivo nunca deve entrar no Git. Use node instagram.mjs check para consultar a identidade e o limite de publicação sem postar.

Ao salvar uma oferta conferida, inclusive em lote, a central permite um Reel por link nas 24 horas seguintes. Importar um backup não autoriza envios. O processo escolhe o primeiro kit pronto e autorizado por pontuação às 12h e 19h de Brasília, com tolerância de dez minutos. Não há reposição fora do horário. Desmarque a conferência do link para retirar um item ou pause os agentes para suspender a fila. O preço é o cadastrado, sem consulta em tempo real. Confirme as condições da promoção e a identificação publicitária antes de autorizar.

O arquivo MP4 é enviado diretamente à Meta. O serviço verifica o perfil, a validade e a pausa antes de confirmar a publicação. O registro local bloqueia duplicatas por horário, versão e link. Se o resultado for incerto, confira o perfil antes de qualquer nova tentativa. O histórico de publicação é separado da situação manual das outras redes. Nenhuma venda ou comissão efetiva é inferida de uma postagem.

A central precisa estar rodando na sessão do Windows que protegeu o token. O atalho da pasta de inicialização abre o serviço ao entrar no Windows. A demonstração pública não mantém a fila nem tem acesso às credenciais.

### Vitrine e link na bio

A página pública em docs/vitrine usa ofertas.json. O serviço local atualiza esse arquivo em main com o Git autenticado do operador, apenas quando há mudanças de ofertas confirmadas e o repositório está sincronizado. Nome, loja, preços, validade e link são públicos e ficam no histórico do Git. A autorização de novos envios dura 24 horas. Depois disso a vitrine oculta o preço e mantém o link até retirada ou vencimento. Remova a conferência do produto para retirá-lo da página. A pausa também suspende a sincronização.

O perfil @nexusachadosbr deve usar https://alisonsantana0016-wq.github.io/nexus-affiliate-br/vitrine/ como primeiro link externo. O serviço confere o campo website da Meta e a oferta publicada antes do envio. Se o campo estiver vazio ou a vitrine estiver indisponível, o Reel aguarda. O celular é necessário para editar o link do perfil.
