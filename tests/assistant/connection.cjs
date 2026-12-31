const {requireFn}=require('./fixtures.cjs');
const {sanitizedInput}=requireFn('./lib/assistant/privacy');
const {pilotModel,estimateUsd}=requireFn('./lib/assistant/budget');
const {ProviderFailure}=requireFn('./lib/assistant/provider');
function connectionDiagnostic(error){
  const http=error instanceof ProviderFailure&&Number.isInteger(error.http)?error.http:0;
  const code=error instanceof ProviderFailure?error.diagnostic:
    error?.name==='TimeoutError'?'timeout':'local_check';
  let hint;
  if(code==='local_budget')hint='The local USD 5 cap has insufficient unreserved funds.';
  else if(code==='attempt_limit')hint='Local request count reached.';
  else if(code==='budget_store'||code==='usage_accounting')hint='Check local SQLite budget storage.';
  else if(code==='timeout')hint='OpenAI response timed out.';
  else if(code==='model_not_found'||http===404)hint='Check project access to '+pilotModel+'.';
  else if(code==='unsupported_country_region_territory')hint='Check region availability.';
  else if(code==='ip_not_authorized')hint='Check the project IP allowlist.';
  else if(code==='missing_scopes'||http===403)hint='Check project permissions for Responses write and model access.';
  else if(http===401)hint='Check API authentication, project and key permissions.';
  else if(http===429)hint=['rate_limit_exceeded','api_error'].includes(code)?
    'Check the API rate limit and quota.':'Check API billing, credit and project spending limits.';
  else if(http===400||http===422)hint='The API rejected the request format or parameters.';
  else if(http>=500)hint='The API reported a server error.';
  else if(code==='unexpected_tool')hint='Connected, but the model did not choose the requested tool.';
  else if(['unexpected_model','missing_usage','output_limit','incomplete_response'].includes(code))
    hint='Connected, but the response could not be verified.';
  else if(code==='local_check')hint='Unable to validate the local check.';
  else hint='Check HTTPS connectivity, DNS and certificate trust for api.openai.com.';
  return 'OpenAI CHECK ['+(http?'HTTP '+http+' / ':'')+code+'] '+hint;
}
async function checkConnection(provider){
  if(provider.mode!=='openai')throw Error('Real provider required');
  const usage={input:0,output:0,calls:0,tools:0,reads:0};
  const start=performance.now();
  const calls=await provider.plan(sanitizedInput('history',{screen:'home'},'כמה שיעורים היו לו החודש?'),
    ['getChildLessonHistory','getFarmSettings'],usage,AbortSignal.timeout(21000));
  if(calls.length!==1||calls[0].name!=='getChildLessonHistory'||!/^\{\s*\}$/.test(calls[0].arguments)||
    usage.input<1||usage.output<1)throw new ProviderFailure('unexpected_tool');
  return {model:pilotModel,ms:Math.round(performance.now()-start),input:usage.input,output:usage.output,
    cached:usage.cached??null,attempts:usage.calls,estimatedUsd:estimateUsd(usage.input,usage.output,usage.cached)};
}
module.exports={checkConnection,connectionDiagnostic};
