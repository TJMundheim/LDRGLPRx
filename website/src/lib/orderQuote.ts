// Order-summary quote logic for the Push Patch order dialog (charge-on-approval only). Pure state machine, no DOM:
// the landing script wires it to the page. Shipped to the browser as ES5 text (like newYearOffer.ts), so it is
// testable by evaluating the same string. Display only: the server re-validates the code at checkout.
export function orderQuoteScript(): string {
  return `window.PPQuote=(function(){
function fmt(c){var d=c/100;return '$'+(c%100===0?String(d):d.toFixed(2));}
// The two order-body fields that depend on the plan. planActive = the auto-ship choice is on the page (never on partner pages).
  function orderFields(f){f=f||{};return {autoShip:!!f.planActive&&f.plan==='auto',consentVersion:f.partnerPage?undefined:'consent-telehealth-push-patch-v3'};}
function create(o){
  var s={autoShip:false,renewalCents:0,skuId:'',listCents:0,seq:0,code:'',status:'none',discountCents:0,amountCents:0,error:'',appliedCode:'',pending:false};
  function priced(){return s.status==='applied'||s.status==='refquote'||s.status==='autoship';}
  function total(){return priced()?s.amountCents:s.listCents;}
  function view(){return {skuId:s.skuId,listCents:s.listCents,autoShip:s.autoShip,renewalCents:s.status==='autoship'?s.renewalCents:0,discountCents:priced()?s.discountCents:0,totalCents:total(),status:s.status,error:s.error,appliedCode:s.appliedCode,checkedCode:s.code,pending:s.pending};}
  function emit(){if(o.onChange)o.onChange(view());}
  function reset(skuId,listCents){s.seq++;s.autoShip=false;s.renewalCents=0;s.skuId=skuId||'';s.listCents=listCents||0;s.code='';s.status='none';s.discountCents=0;s.amountCents=0;s.error='';s.appliedCode='';s.pending=false;emit();}
  // code '' = ref-only quote (no code). Returns a promise of the final view; stale answers change nothing.
  function check(code,isRef){
    code=(code||'').trim().toUpperCase();
    if(s.autoShip)return Promise.resolve(view());
    var my=++s.seq,sku=s.skuId;
    if(!code&&!isRef){s.code='';s.status='none';s.error='';s.appliedCode='';s.discountCents=0;s.pending=false;emit();return Promise.resolve(view());}
    s.pending=true;s.code=code;s.status='none';s.error='';s.appliedCode='';s.discountCents=0;emit();
    var body={quote:true,skuId:sku};
    if(code)body.promoCode=code;
    var ref=o.getRef&&o.getRef();if(ref)body.ref=ref;
    var w=o.getW&&o.getW();if(w)body.w=w;
    return o.post(body).then(function(r){
      if(my!==s.seq||sku!==s.skuId)return view();
      s.pending=false;
      if(r&&r.status===200&&r.json&&typeof r.json.amountCents==='number'){
        s.listCents=r.json.listCents||s.listCents;s.amountCents=r.json.amountCents;s.discountCents=r.json.discountCents||0;s.error='';
        if(code){s.status='applied';s.appliedCode=(r.json.code||code);}
        else{s.status=s.discountCents>0?'refquote':'none';s.appliedCode='';}
      }else if(r&&(r.status===400||r.status===410)&&r.json&&r.json.error){
        s.status=isRef&&!code?'refquote-failed':'rejected';s.error=String(r.json.error);s.appliedCode='';s.discountCents=0;
      }else{s.status=isRef&&!code?'refquote-failed':'failed';s.error='';s.appliedCode='';s.discountCents=0;}
      emit();return view();
    },function(){
      if(my!==s.seq||sku!==s.skuId)return view();
      s.pending=false;s.status=isRef&&!code?'refquote-failed':'failed';s.error='';s.appliedCode='';s.discountCents=0;emit();return view();
    });
  }
  // Auto-ship: the server quotes list minus $100 (renewalCents = every later order). Codes are never sent with it.
  // setAutoShip changes state only (no network); checkAuto asks the server. Stale answers change nothing.
  function setAutoShip(on){s.seq++;s.autoShip=!!on;s.renewalCents=0;s.code='';s.status='none';s.discountCents=0;s.amountCents=0;s.error='';s.appliedCode='';s.pending=false;emit();return view();}
  function checkAuto(){
    if(!s.autoShip)return Promise.resolve(view());
    var my=++s.seq,sku=s.skuId;
    s.pending=true;s.status='none';s.error='';emit();
    var body={quote:true,skuId:sku,autoShip:true};
    var ref=o.getRef&&o.getRef();if(ref)body.ref=ref;
    var w=o.getW&&o.getW();if(w)body.w=w;
    function bad(err){if(my!==s.seq||sku!==s.skuId||!s.autoShip)return view();s.pending=false;s.status='autoship-failed';s.error=err||'';s.discountCents=0;s.amountCents=0;s.renewalCents=0;emit();return view();}
    return o.post(body).then(function(r){
      if(my!==s.seq||sku!==s.skuId||!s.autoShip)return view();
      if(r&&r.status===200&&r.json&&typeof r.json.amountCents==='number'){
        s.pending=false;s.listCents=r.json.listCents||s.listCents;s.amountCents=r.json.amountCents;s.discountCents=r.json.discountCents||0;s.renewalCents=typeof r.json.renewalCents==='number'?r.json.renewalCents:r.json.amountCents;s.status='autoship';s.error='';emit();return view();
      }
      return bad('');
    },function(){return bad('');});
  }
  // Has the typed code been checked? A typed code that is unchecked or was rejected must not slip through silently.
  function needsApply(typed){if(s.autoShip)return false;typed=(typed||'').trim().toUpperCase();if(!typed)return false;return !(s.code===typed&&s.status==='applied');}
  // Submit path: resolves 'ok' (proceed), 'rejected' (stop, show error).
  function ensure(typed){
    typed=(typed||'').trim().toUpperCase();
    if(s.autoShip||!typed)return Promise.resolve('ok');
    if(s.code===typed&&s.status==='applied')return Promise.resolve('ok');
    return check(typed,false).then(function(v){return v.status==='rejected'?'rejected':'ok';});
  }
  return {reset:reset,setAutoShip:setAutoShip,checkAuto:checkAuto,check:check,needsApply:needsApply,ensure:ensure,view:view};
}
return {fmt:fmt,create:create,orderFields:orderFields};
})();`;
}
