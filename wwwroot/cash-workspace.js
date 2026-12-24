'use strict';
// El panel solo muestra rankings de la sucursal y el estado de la caja del usuario.
function teamGreeting(){
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'America/La_Paz',hour:'numeric',hourCycle:'h23'}).format(new Date()));
 const greeting=hour<12?'Buenos días':hour<19?'Buenas tardes':'Buenas noches';
 const name=$('.session-links strong')?.textContent?.trim().split(/\s+/)[0];
 return greeting+(name?', '+name:'')+'.';
}
function teamRanking(items,key,unit,emptyTitle,emptyMessage,available){
 if(!available)return '<div class="team-empty"><strong>Datos no disponibles</strong><p>Actualiza la página para volver a consultar la sucursal.</p></div>';
 if(!items.length)return `<div class="team-empty"><span class="team-empty-mark" aria-hidden="true">◌</span><strong>${esc(emptyTitle)}</strong><p>${esc(emptyMessage)}</p></div>`;
 const max=Math.max(1,...items.map(item=>Math.max(0,Number(item[key])||0)));
 return `<ol class="team-ranking">${items.slice(0,5).map((item,i)=>{
  const count=Math.max(0,Number(item[key])||0);
  const label=count===1?unit[0]:unit[1];
  return `<li class="team-rank"><span class="team-rank-position" aria-hidden="true">${i+1}</span><div class="team-rank-content"><div class="team-rank-label"><strong>${esc(item.name)}</strong><span>${esc(count.toLocaleString('es-BO'))} ${label}</span></div><div class="team-rank-track" aria-hidden="true"><span style="width:${Math.min(100,100*count/max)}%"></span></div></div></li>`;
 }).join('')}</ol>`;
}
async function dashboardPage(){
 const [ranking,cashResult]=await Promise.allSettled([api('/operaciones/dashboard'),api('/operaciones/caja')]);
 const available=ranking.status==='fulfilled',data=available?ranking.value:{products:[],customers:[]};
 const checked=cashResult.status==='fulfilled',cash=checked?cashResult.value.cash:null;
 const branchName=branchList.find(x=>x.id===activeBranch)?.name||'Sucursal';
 const status=cash?'open':checked?'closed':'unknown';
 const statusText=cash?'Caja abierta':checked?'Pendiente de apertura':'Estado no disponible';
 const action=cash?'/Ventas':checked?'/Operaciones?abrir=1':'/Operaciones';
 const actionText=cash?'Ir a ventas':checked?'Abrir caja':'Revisar mi caja';
 $('#content').innerHTML=`<div class="team-dashboard">
 <section class="team-hero" aria-label="Tu jornada">
  <div class="team-welcome"><div class="team-branch"><span aria-hidden="true">⌖</span>${esc(branchName)}</div><h2>${esc(teamGreeting())}</h2><p>${cash?'Tu turno está en marcha. Atiende con tranquilidad y disfruta cada momento con tus clientes.':'Prepara tu turno y empieza a atender en tu sucursal.'}</p>
  <div class="team-shortcuts" aria-label="Accesos rápidos"><a href="/Pedidos"><span class="team-shortcut-icon" aria-hidden="true">▣</span><span>Pedidos</span><span class="team-arrow" aria-hidden="true">↗</span></a><a href="/Clientes"><span class="team-shortcut-icon" aria-hidden="true">♧</span><span>Clientes</span><span class="team-arrow" aria-hidden="true">↗</span></a></div></div>
  <div class="team-shift team-shift-${status}"><div class="team-shift-top"><span class="team-shift-icon" aria-hidden="true">▥</span><span class="team-shift-status"><span aria-hidden="true"></span>${statusText}</span></div><h3>${cash?'Listo para cobrar':checked?'Todo comienza en caja':'Consulta tu caja'}</h3><p>${cash?`Caja #${esc(cash.id)} · Abierta el ${esc(dateTime(cash.openedAt))}`:checked?'Registra el fondo inicial para empezar a cobrar.':'No pudimos comprobar el estado de tu turno.'}</p><a class="primary team-main-action" href="${action}">${actionText}<span aria-hidden="true">→</span></a>${cash?'<a class="team-manage-cash" href="/Operaciones">Ver mi caja</a>':''}</div>
 </section>
 <div class="team-section-title"><div><h2>Lo que más disfrutan tus clientes</h2><p>Actividad en ${esc(branchName)}</p></div><span class="team-period">Últimos 30 días</span></div>
 <div class="team-rank-grid">
  <section class="card team-ranking-card"><div class="section-heading"><span class="team-card-icon product-icon" aria-hidden="true">▦</span><div><h3>Productos favoritos</h3><p>Unidades entregadas, incluidos regalos.</p></div></div>${teamRanking(data.products,'quantity',['unidad','unidades'],'Aún no hay ventas','Los productos más pedidos aparecerán aquí al registrar ventas.',available)}</section>
  <section class="card team-ranking-card"><div class="section-heading"><span class="team-card-icon customer-icon" aria-hidden="true">♧</span><div><h3>Clientes que más vuelven</h3><p>Compras de clientes registrados.</p></div></div>${teamRanking(data.customers,'purchases',['compra','compras'],'Aún no hay clientes frecuentes','Aquí verás quiénes regresan después de sus compras.',available)}</section>
 </div></div>`;
}
// Desde el panel se llega al formulario, pero jamás se abre una caja sin confirmación del cajero.
async function openCashFromDashboard(cash){
 if(location.pathname?.toLowerCase().replace(/\/$/,'')!=='/operaciones')return;
 const query=new URLSearchParams(location.search);
 if(query.get('abrir')!=='1')return;
 query.delete('abrir');
 const rest=query.toString();
 history.replaceState(history.state,'',location.pathname+(rest?'?'+rest:'')+(location.hash||''));
 if(!cash)await cashForm();
}
function metric(label,value,hint=''){return `<div class="cash-metric"><span>${esc(label)}</span><strong>${money(value)}</strong>${hint?`<small>${esc(hint)}</small>`:''}</div>`;}
function diffPill(value){return `<span class="reconciliation ${Number(value)===0?'balanced':'unbalanced'}">${Number(value)===0?'Cuadra':Number(value)<0?'Faltante':'Sobrante'} · ${money(Math.abs(Number(value)||0))}</span>`;}
async function operationsPage(){
 cashState=await api('/operaciones/caja');const c=cashState.cash;const name=branchList.find(x=>x.id===activeBranch)?.name||'Sucursal';
 $('#content').innerHTML=`<div class="cash-hero"><div><small>${isOwner?'CONTROL DE CAJA':'MI TURNO'}</small><h2>${c?'Tu caja está abierta.':'Un buen turno comienza aquí.'}</h2><p>${esc(name)} · ${c?'Caja #'+c.id+' · '+esc(c.openedBy)+' · '+dateTime(c.openedAt):'Registra el fondo recibido antes de comenzar a cobrar.'}</p></div><span class="cash-status ${c?'is-open':''}">${c?'● En operación':'○ Sin caja abierta'}</span></div><section class="card cash-overview"><div class="row between"><div><h2>${c?'Resumen de mi caja':'Apertura de caja'}</h2><p class="hint">${c?'Solo los movimientos vinculados a tu caja actual.':'El fondo de apertura no cuenta como una venta.'}</p></div>${isOwner?'<button class="secondary tiny" data-op="rename">Nombre de sucursal</button>':''}</div>${c?`<div class="cash-metrics">${metric('Fondo inicial',c.openingAmount)}${metric('Vendido en efectivo',cashState.cashSales)}${metric('Vendido por QR',cashState.qrSales)}${metric('Efectivo esperado',cashState.expected,'Incluye el fondo inicial')}</div><div class="cash-bottom"><p class="hint">El QR se concilia por separado: no forma parte del efectivo físico.</p><div class="row cash-shift-actions"><a class="secondary cash-sales-link" href="/Ventas">Ir a ventas →</a><button class="primary" data-op="close-cash">Revisar y cerrar caja →</button></div></div>`:`<div class="cash-empty"><div><h3>¿Cuánto efectivo recibiste?</h3><p>Ingresa el importe total. Si necesitas ayuda, el conteo de billetes y monedas es opcional.</p></div><button class="primary" data-op="open-cash">Abrir mi caja →</button></div>`}</section>${isOwner?`<section class="card"><h2>Cajas abiertas de esta sucursal</h2>${cashState.openBoxes.map(x=>`<div class="leader-row"><strong>${esc(x.openedBy)}</strong><span>Caja #${x.id} · Fondo ${money(x.openingAmount)}</span><button class="secondary tiny" data-close-box="${x.id}">Revisar cierre</button></div>`).join('')||empty('No hay cajas abiertas.')}</section>`:''}<section class="card"><div class="row between"><h2>${isOwner?'Historial de cierres':'Mis aperturas y cierres'}</h2><span class="hint">Últimos 50 cierres · ${esc(name)}</span></div>${cashState.history.map(x=>`<details class="cash-history"><summary><span><strong>Caja #${x.id}</strong> · ${dateTime(x.closedAt)}${isOwner?' · '+esc(x.openedBy):''}</span>${diffPill(x.difference)}</summary><div class="cash-metrics">${metric('Abrió con',x.openingAmount)}${metric('Vendió en efectivo',(x.expectedAmount||0)-x.openingAmount)}${metric('Vendió por QR',x.qrTotal)}${metric('Efectivo contado',x.countedAmount)}${metric('QR declarado',x.countedQr??0)}</div><p>Efectivo: ${diffPill(x.difference)} · QR: ${diffPill(x.qrDifference??0)}</p><p class="hint">Abrió: ${esc(x.openedBy)} · ${dateTime(x.openedAt)}<br>Cerró: ${esc(x.closedBy)} · ${dateTime(x.closedAt)}</p>${x.notes?`<p class="cash-note">${esc(x.notes)}</p>`:''}${denominationText(x.openingDenominations)?`<details><summary>Desglose opcional de apertura</summary>${denominationText(x.openingDenominations)}</details>`:''}${denominationText(x.closingDenominations)?`<details><summary>Desglose opcional de cierre</summary>${denominationText(x.closingDenominations)}</details>`:''}</details>`).join('')||empty('Tus cierres aparecerán aquí cuando termines tu primera caja.')}</section>`;
 await openCashFromDashboard(c);
}
async function cashForm(close=false,boxId=null){
 const state=close?await api('/operaciones/caja/'+(boxId||cashState.cash.id)):null;
 const c=state?.cash;
 if(c?.closedAt)throw Error('La caja ya está cerrada. Actualiza la pantalla.');
 openModal(`<div class="cash-dialog-heading"><small>${close?'ARQUEO DEL TURNO':'INICIO DEL TURNO'}</small><h2>${close?'Revisa y confirma el cierre.':'Prepara tu caja.'}</h2><p>${close?'Caja #'+c.id+' · '+esc(c.openedBy):'Registra el efectivo que recibes para comenzar.'}</p></div><form id="editor">${close?`<div class="cash-metrics compact">${metric('Abrió con',c.openingAmount)}${metric('Ventas efectivo',state.cashSales)}${metric('Ventas QR',state.qrSales)}</div><div class="cash-count-fields"><label>Efectivo físico contado (Bs)<input id="cash-amount" name="countedCash" type="number" step="0.01" min="0" max="1000000" required placeholder="0.00"><span class="hint">Esperado, incluido el fondo: ${money(state.expected)}</span></label><label>Ventas por QR (Bs)<input id="qr-amount" name="countedQr" type="number" step="0.01" min="0" max="1000000" required placeholder="0.00"><span class="hint">Registrado como QR en esta caja: ${money(state.qrSales)}</span></label></div><div id="close-reconciliation" aria-live="polite" class="cash-reconciliation">Ingresa ambos importes para revisar diferencias.</div>`:`<label class="opening-amount">Fondo inicial recibido (Bs)<input id="cash-amount" name="openingAmount" type="number" step="0.01" min="0" max="1000000" required placeholder="0.00" inputmode="decimal"><span class="hint">Este dinero se usa para cambio y se conserva en el arqueo.</span></label>`}<details class="count-helper"><summary>Ayuda opcional: contar billetes y monedas</summary>${denominationForm()}<button type="button" class="secondary tiny" data-use-count>Usar este total como efectivo</button><label class="check"><input type="checkbox" name="attachCount"> Adjuntar este desglose al registro</label></details>${close?'<label>Observaciones<textarea id="cash-notes" name="notes" maxlength="1000" placeholder="Explica cualquier diferencia de efectivo o QR."></textarea></label><p class="hint">El monto de ventas por QR se registra manualmente; GOZO no verifica abonos bancarios. El cierre guarda ambos importes y sus diferencias.</p>':''}<div class="form-actions">${closeButton()}<button class="primary" type="submit">${close?'Confirmar cierre definitivo':'Abrir mi caja'}</button></div></form>`);
 const form=$('#editor');form.oninput=()=>{
  const f=new FormData(form);const total=denominations(f).reduce((sum,x)=>sum+x.cents*x.count,0);$('#counted-total').textContent='Conteo: '+money(total);
  if(close){const hasCash=$('#cash-amount').value!=='';const hasQr=$('#qr-amount').value!=='';const dc=Math.round(Number(f.get('countedCash'))*100)-state.expected;const dq=Math.round(Number(f.get('countedQr'))*100)-state.qrSales;$('#close-reconciliation').innerHTML=hasCash&&hasQr?`<span>Efectivo ${diffPill(dc)}</span><span>QR ${diffPill(dq)}</span>`:'Ingresa ambos importes para revisar diferencias.';$('#cash-notes').required=hasCash&&hasQr&&(dc!==0||dq!==0);$('#cash-notes').minLength=$('#cash-notes').required?10:0;}
 };
 $('#editor [data-use-count]').onclick=()=>{const f=new FormData(form);$('#cash-amount').value=(denominations(f).reduce((sum,x)=>sum+x.cents*x.count,0)/100).toFixed(2);$('#editor [name=attachCount]').checked=true;form.oninput();};
 bindForm(async f=>{const breakdown=f.has('attachCount')?denominations(f):null;await api(close?'/operaciones/caja/'+c.id+'/cerrar':'/operaciones/caja/abrir','POST',close?{revision:c.revision,countedCash:Number(f.get('countedCash')),countedQr:Number(f.get('countedQr')),notes:f.get('notes'),denominations:breakdown}:{openingAmount:Number(f.get('openingAmount')),denominations:breakdown});$('#modal').close();await operationsPage();notice(close?'Cierre guardado con arqueo de efectivo y QR.':'Tu caja está abierta. Ya puedes comenzar a vender.');});
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-close-box]');if(!b)return;try{await cashForm(true,Number(b.dataset.closeBox));}catch(error){notice(error.message,true);}});
