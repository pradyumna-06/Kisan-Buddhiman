const fs = require('fs');
const html = fs.readFileSync('public/index.html','utf8');
const app  = fs.readFileSync('public/app.js','utf8');
const checks = {
  'html: pf-mandi is SELECT':  html.includes('id="pf-mandi"') && !html.includes('type="text" class="form-control" id="pf-mandi"'),
  'html: st-mandi is SELECT':  html.includes('id="st-mandi"') && !html.includes('type="text" class="form-control" id="st-mandi"'),
  'html: pd-mandi is SELECT':  html.includes('id="pd-mandi"') && !html.includes('type="text" class="form-control" id="pd-mandi"'),
  'html: al-mandi is SELECT':  html.includes('id="al-mandi"') && !html.includes('type="text" class="form-control" id="al-mandi"'),
  'html: pf-price-banner':     html.includes('pf-price-banner'),
  'html: st-price-banner':     html.includes('st-price-banner'),
  'html: sa-price-banner':     html.includes('sa-price-banner'),
  'html: pd-price-banner':     html.includes('pd-price-banner'),
  'html: mh_crops_mandis.js':  html.includes('mh_crops_mandis.js'),
  'app: onCropMandiChange':    app.includes('onCropMandiChange'),
  'app: fetchCurrentPrice':    app.includes('fetchCurrentPrice'),
  'app: price-auto-banner CSS':app.includes('price-auto-banner'),
  'app: buildCropOptions call':app.includes('buildCropOptions'),
  'app: populateAllDropdowns': app.includes('populateAllDropdowns'),
};
let done=0, todo=0;
Object.entries(checks).forEach(([k,v])=>{ console.log((v?'DONE':'TODO'), k); if(v)done++; else todo++; });
console.log('\n'+done+' done, '+todo+' remaining');
