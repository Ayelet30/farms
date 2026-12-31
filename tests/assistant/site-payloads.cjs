const {requireFn}=require('./fixtures.cjs');
const {allowed}=requireFn('./lib/assistant/site-control');
const topics={searchSystemDocumentation:'guide',getFarmSettings:'settings',searchChildrenAndParents:'search',
 getChildLessonHistory:'history',getParentBillingSummary:'summary',explainParentCharge:'explain',
 getReferralStatus:'referral',explainClaimFailure:'claim',getChildMakeupCandidates:'eligibility',getInstructorPayrollBreakdown:'payroll'};
async function samples(){
 const result={};
 for(const [name,topic] of Object.entries(topics)){
  const enabled=allowed({tools:{[name]:true},settingsVerified:true},name);
  result[name]={site:enabled?'local-only':'blocked',outboundIfEnabled:null};
 }
 return result;
}
module.exports={samples,topics};
if(require.main===module)samples().then(data=>require('node:fs').writeFileSync('docs/smart-ai-pilot/payloads.json',JSON.stringify(data,null,2)+'\n'));
