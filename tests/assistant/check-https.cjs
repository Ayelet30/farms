// No key, SDK, model, database or budget. Require a verified HTTPS response.
async function checkHttps(request=fetch){
  const response=await request('https://api.openai.com/v1/responses',{
    method:'POST',body:'{}',headers:{'Content-Type':'application/json'},
    redirect:'error',signal:AbortSignal.timeout(10000),
  });
  const body=await response.json().catch(()=>null);
  if(response.status!==401||typeof body?.error?.message!=='string')throw Error('Unexpected response');
}
if(require.main===module){
  checkHttps().then(()=>console.log('HTTPS OK (no API key sent)')).catch(error=>{
    const code=error.cause?.code;
    const detail=['UNABLE_TO_GET_ISSUER_CERT_LOCALLY','UNABLE_TO_VERIFY_LEAF_SIGNATURE',
      'SELF_SIGNED_CERT_IN_CHAIN','CERT_HAS_EXPIRED','ERR_TLS_CERT_ALTNAME_INVALID',
      'ENOTFOUND','EACCES','ECONNRESET','ECONNREFUSED','ETIMEDOUT'].includes(code)?code:'network or unexpected response';
    console.error('HTTPS CHECK ['+detail+']');
    process.exitCode=1;
  });
}
module.exports={checkHttps};
