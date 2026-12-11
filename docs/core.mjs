export const money = n => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n);
export function safeUrl(value) {
  if (!value) return '';
  const u = new URL(value);
  if (u.protocol !== 'https:' || u.username || u.password) throw Error('Use um link HTTPS sem usuário ou senha.');
  if ([...u.searchParams.keys()].some(k=>/token|secret|password|api.key|authorization/i.test(k))) throw Error('O link parece conter credenciais. Remova-as antes de salvar.');
  return u.href;
}
export function product(input) {
  const p = {id:String(input.id || crypto.randomUUID()),name:String(input.name||'').trim(),store:String(input.store||'').trim(),category:String(input.category||'Outros').trim(),price:Number(input.price),original:Number(input.original),commission:Number(input.commission),url:safeUrl(String(input.url||'').trim()),notes:String(input.notes||'').trim(),verified:input.verified===true,updatedAt:input.updatedAt||new Date().toISOString()};
  if (!p.name || p.name.length>160 || !p.store || p.store.length>80 || p.category.length>80 || p.notes.length>1000) throw Error('Confira nome, loja, categoria e descrição.');
  if (![p.price,p.original,p.commission].every(Number.isFinite) || p.price<=0 || p.original<p.price || p.commission<0 || p.commission>100) throw Error('Preço deve ser positivo; preço anterior deve ser igual ou maior; comissão deve estar entre 0 e 100%.');
  return p;
}
export function rank(p) {
  const discount=Math.max(0,(1-p.price/p.original)*100);
  const score=Math.round(Math.min(discount,50)+Math.min(p.commission,20)*1.5+(p.url&&p.verified?20:0));
  return {discount,score,label:score>=70?'Destaque':score>=40?'Boa oportunidade':'Revisar',estimate:p.price*p.commission/100};
}
export function content(p,channel='WhatsApp') {
  if(!p.url || !p.verified) throw Error('Adicione o link de afiliado e confirme sua verificação antes de gerar conteúdo.');
  const r=rank(p);
  const title=channel==='Instagram'?`Uma oferta para conhecer: ${p.name}`:channel==='Roteiro curto'?`Abertura: Conheça ${p.name}.`:p.name;
  return `${title}\n\n${p.notes ? p.notes+'\n\n' : ''}${r.discount>0?`De ${money(p.original)} por ${money(p.price)} (${r.discount.toFixed(0)}% de desconto informado).`:`Preço informado: ${money(p.price)}.`}\nLoja: ${p.store}.\n\n${channel==='Roteiro curto'?'Encerramento: Confira os detalhes no link.\n':''}${p.url}\n\nPublicidade • Link de afiliado: posso receber comissão pela compra. Preço e disponibilidade podem mudar; confirme as condições na loja.${channel==='Instagram'?'\n#Publicidade #Oferta':''}`;
}
export function parseBackup(text) {
  const data=JSON.parse(text);
  if(data.version!==1 || !Array.isArray(data.products) || data.products.length>1000) throw Error('Backup inválido (versão 1, até 1.000 produtos).');
  const items=data.products.map(product);
  if(new Set(items.map(p=>p.id)).size!==items.length) throw Error('Backup contém identificadores repetidos.');
  return items;
}
