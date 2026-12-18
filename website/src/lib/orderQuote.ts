// Order-summary quote logic for the Push Patch order dialog (charge-on-approval only). Pure state machine, no DOM:
// the landing script wires it to the page. Shipped to the browser as ES5 text (like newYearOffer.ts), so it is
// testable by evaluating the same string. Display only: the server re-validates the code at checkout.
export function orderQuoteScript(): string {
  return `window.PPQuote=(function(){
function fmt(c){var d=c/100;return '$'+(c%100===0?String(d):d.toFixed(2));}
function create(o){
  var s={skuId:'',listCents:0,seq:0,code:'',status:'none',discountCents:0,amountCents:0,error:'',appliedCode:'',pending:false};
  function total(){return s.status==='applied'||s.status==='refquote'?s.amountCents:s.listCents;}
  function view(){return {skuId:s.skuId,listCents:s.listCents,discountCents:s.status==='applied'||s.status==='refquote'?s.discountCents:0,totalCents:total(),status:s.status,error:s.error,appliedCode:s.appliedCode,checkedCode:s.code,pending:s.pending};}
  function emit(){if(o.onChange)o.onChange(view());}
  function reset(skuId,listCents){s.seq++;s.skuId=skuId||'';s.listCents=listCents||0;s.code='';s.status='none';s.discountCents=0;s.amountCents=0;s.error='';s.appliedCode='';s.pending=false;emit();}
  // code '' = ref-only quote (no code). Returns a promise of the final view; stale answers change nothing.
  function check(code,isRef){
    code=(code||'').trim().toUpperCase();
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
  // Has the typed code been checked? A typed code that is unchecked or was rejected must not slip through silently.
  function needsApply(typed){typed=(typed||'').trim().toUpperCase();if(!typed)return false;return !(s.code===typed&&s.status==='applied');}
  // Submit path: resolves 'ok' (proceed), 'rejected' (stop, show error).
  function ensure(typed){
    typed=(typed||'').trim().toUpperCase();
    if(!typed)return Promise.resolve('ok');
    if(s.code===typed&&s.status==='applied')return Promise.resolve('ok');
    return check(typed,false).then(function(v){return v.status==='rejected'?'rejected':'ok';});
  }
  return {reset:reset,check:check,needsApply:needsApply,ensure:ensure,view:view};
}
return {fmt:fmt,create:create};
})();`;
}
