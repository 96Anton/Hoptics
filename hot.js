// Puts typed values back after the page reloads inside Claude (no effect elsewhere)
const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('#height,#mass').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})

// Backstop: if the main script was blocked (its fingerprint did not match, or it failed to load), say so instead of
// leaving a page whose buttons do nothing.
addEventListener('load', () => { if (window.__hopticsReady) return;
  const d = document.createElement('div'); d.setAttribute('role', 'alert');
  d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99;padding:14px 16px;border-radius:12px;background:#3a0d18;color:#fff;font:15px/1.4 system-ui,sans-serif';
  d.textContent = 'Hoptics could not start: a file did not load or did not match its safety check. Reload the page; if it keeps happening, clear this site\'s data in your browser settings.';
  document.body.appendChild(d); });
