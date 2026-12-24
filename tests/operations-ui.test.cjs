const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map();const element=key=>{if(!elements.has(key))elements.set(key,{innerHTML:'',textContent:'',value:'',open:false,close(){this.open=false;},insertAdjacentHTML(where,html){this.innerHTML=html+this.innerHTML;}});return elements.get(key);};
let handler,modal='',calls=[],cashOpened=true,dashboardAvailable=true,cashAvailable=true;
let dashboardData={products:[],customers:[]},assignedRoute='',replacedRoute='';
const cashLocation={pathname:'/Operaciones',search:'',hash:'',assign(url){assignedRoute=url;}};
const sale={id:7,revision:'original',payment:'EFECTIVO',lines:[{productId:2,name:'Helado',unitPrice:1000,quantity:1}]};
const ctx=vm.createContext({console,Map,JSON,Number,String,Array,confirm:()=>true,prompt:()=>null,document:{addEventListener(){}},location:cashLocation,history:{state:null,replaceState(state,title,url){replacedRoute=url;cashLocation.search='';}},URLSearchParams,$:(key)=>element(key),esc:v=>String(v??'').replaceAll('<','&lt;').replaceAll('>','&gt;'),money:n=>'Bs '+(Number(n||0)/100).toFixed(2),dateTime:d=>d,options:()=>'<option>Sucursal</option>',isOwner:true,customers:[],products:[{id:2,name:"Helado"}],localDay:()=> '2026-10-31',notice(){},empty:t=>t,closeButton:()=>'<button>Cancelar</button>',formErrors:e=>{throw e;},openModal:html=>{modal=html;},bindForm:f=>{handler=f;},renderReport:async()=>{},navigate:async next=>{assert.equal(next,'promociones');await vm.runInContext('renderCoupons()',ctx);},api:async(path,method='GET',data)=>{
 calls.push({path,method,data});
 if(path==='/operaciones/sucursales')return {current:1,branches:[{id:1,name:'Centro'},{id:2,name:'Mercado'}]};
 if(path==='/operaciones/dashboard'){if(!dashboardAvailable)throw Error('Sin datos');return dashboardData;}
 if(path==='/operaciones/caja/abrir'&&method==='POST'){cashOpened=true;return {id:3};}
 if(path==='/operaciones/caja'&&!cashAvailable)throw Error('Sin estado');
 if(path==='/operaciones/caja'&&!cashOpened)return {cash:null,cashSales:0,qrSales:0,expected:0,openBoxes:[],history:[]};
 if(path==='/operaciones/caja')return {cash:{id:3,revision:'cash-version',openedBy:'Cajero',openedAt:'hoy',openingAmount:10000,openingDenominations:'[{"Cents":10000,"Count":1}]'},cashSales:2000,qrSales:3000,expected:12000,openBoxes:[],history:[]};
 if(path==='/operaciones/caja/3')return {cash:{id:3,revision:'cash-version',openedBy:'Cajero',openingAmount:10000},cashSales:2000,qrSales:3000,expected:12000};
 if(path==='/operaciones/resumen')return [{branchId:1,total:5000,count:2}];
 if(path==='/operaciones/cupones')return [{id:1,code:'GOZO-001',description:'<script>',type:'MONTO',value:5,active:true,reservedOrUsed:false}];
 if(path==='/operaciones/ventas/7'&&method==='GET')return sale;
 return {};
}});
vm.runInContext(fs.readFileSync(__dirname+'/../wwwroot/operations.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../wwwroot/cash-workspace.js','utf8'),ctx);
(async()=>{
 await vm.runInContext('loadBranch()',ctx);await vm.runInContext('operationsPage()',ctx);
 let html=element('#content').innerHTML;assert(html.includes('Vendido por QR'));assert(html.includes('Bs 120.00'));assert(!html.includes('id="coupon-list"'));assert.equal(calls.filter(x=>x.path==='/operaciones/cupones').length,0);assert(vm.runInContext('couponSection()',ctx).includes('Crear cupón'));await vm.runInContext('renderCoupons()',ctx);assert(element('#coupon-list').innerHTML.includes('&lt;script&gt;'));
 await vm.runInContext('cashForm(true)',ctx);assert(modal.includes('confirma el cierre'));assert(modal.includes('denom-20000'));assert(modal.includes('denom-10'));
 const f=new Map([['countedCash','120'],['countedQr','30'],['notes','Conteo correcto']]);await handler(f);
 let request=calls.find(x=>x.path==='/operaciones/caja/3/cerrar');assert.equal(request.data.revision,'cash-version');assert.equal(request.data.countedCash,120);assert.equal(request.data.countedQr,30);assert.equal(request.data.denominations,null);
 await vm.runInContext('editSale(7)',ctx);assert(modal.includes('Justificación obligatoria'));assert(modal.includes('line-2'));
 await handler(new Map([['line-2','3'],['payment','QR'],['reason','Corrección del cliente']]));
 request=calls.find(x=>x.path==='/operaciones/ventas/7'&&x.method==='PUT');assert.equal(request.data.revision,'original');assert.equal(request.data.items[0].quantity,3);assert.equal(request.data.reason,'Corrección del cliente');
 vm.runInContext('couponForm()',ctx);assert(modal.includes('Código único'));await handler(new Map([['code','GOZO-NEW'],['description','Regalo'],['type','MONTO'],['value','5'],['customerId','']]));
 request=calls.find(x=>x.path==='/operaciones/cupones'&&x.method==='POST');assert.equal(request.data.value,5);assert.equal(request.data.customerId,null);
 vm.runInContext("$('#coupon-type').value='PRODUCTO';$('#coupon-type').onchange();",ctx);assert.equal(element('#coupon-gift').hidden,false);assert.equal(element('#coupon-value').disabled,true);
 await handler(new Map([['code','REGALO-001'],['description','Helado gratis'],['type','PRODUCTO'],['giftProductId','2'],['giftQuantity','1'],['customerId','']]));
 request=calls.filter(x=>x.path==='/operaciones/cupones'&&x.method==='POST').at(-1);assert.equal(request.data.giftProductId,2);assert.equal(request.data.giftQuantity,1);assert.equal(request.data.value,0);
 // Panel del cajero: estado real, ruta directa al formulario y ninguna apertura automática.
 ctx.isOwner=false;
 cashOpened=false;
 cashLocation.pathname='/Dashboard';
 element('.session-links strong').textContent='Luis Heredia';
 await vm.runInContext('dashboardPage()',ctx);
 html=element('#content').innerHTML;
 assert(html.includes('Luis.'));
 assert(html.includes('Pendiente de apertura'));
 assert(html.includes('href="/Operaciones?abrir=1"'));
 assert(!html.includes('href="/Ventas"'));
 assert(html.includes('Aún no hay ventas')&&html.includes('Aún no hay clientes frecuentes'));
 cashLocation.pathname='/Operaciones';cashLocation.search='?abrir=1';modal='';
 const openingCount=calls.filter(x=>x.path==='/operaciones/caja/abrir').length;
 await vm.runInContext('operationsPage()',ctx);
 assert(modal.includes('Fondo inicial recibido'));
 assert.equal(replacedRoute,'/Operaciones');
 assert.equal(calls.filter(x=>x.path==='/operaciones/caja/abrir').length,openingCount);
 await handler(new Map([['openingAmount','50']]));
 request=calls.filter(x=>x.path==='/operaciones/caja/abrir').at(-1);
 assert.equal(request.data.openingAmount,50);
 assert.equal(request.data.denominations,null);
 assert(element('#content').innerHTML.includes('Ir a ventas'));
 // Si ya abrió, el enlace directo no debe volver a abrir el formulario.
 modal='';cashLocation.search='?abrir=1';
 await vm.runInContext('operationsPage()',ctx);
 assert.equal(modal,'');
 dashboardData={products:[{name:'Helado <script>',quantity:12},{name:'Café',quantity:3}],customers:[{name:'Cliente A',purchases:2}]};
 cashLocation.pathname='/Dashboard';
 await vm.runInContext('dashboardPage()',ctx);
 html=element('#content').innerHTML;
 assert(html.includes('Caja abierta')&&html.includes('href="/Ventas"'));
 assert(!html.includes('href="/Operaciones?abrir=1"'));
 assert(html.includes('Helado &lt;script&gt;')&&!html.includes('Helado <script>'));
 assert(html.includes('width:100%')&&html.includes('width:25%'));
 assert(!html.includes('Bs 120.00'));
 // Un fallo de consulta no puede confundirse con una caja cerrada o con cero ventas.
 dashboardAvailable=false;cashAvailable=false;
 await vm.runInContext('dashboardPage()',ctx);
 html=element('#content').innerHTML;
 assert(html.includes('Estado no disponible')&&html.includes('Datos no disponibles'));
 assert(!html.includes('href="/Operaciones?abrir=1"')&&!html.includes('Aún no hay ventas'));
 // El cajero que cambia de sucursal desde el panel permanece en él.
 element('#branch-selector').value='2';
 await element('#branch-selector').onchange();
 assert.equal(assignedRoute,'/Dashboard');
  console.log('PASS: formularios de caja, denominaciones, sucursal, cupones, escape HTML y corrección con justificación/revisión.');
})().catch(e=>{console.error(e);process.exitCode=1;});
