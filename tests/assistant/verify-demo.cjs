// Refuse to spend the operator's test budget when running the mock suites.
module.exports=async function verifyDemo(origin,expected='mock'){
  const response=await fetch(origin+'/assistant-status',{redirect:'error',signal:AbortSignal.timeout(4000)});
  const info=await response.json();
  if(!response.ok||info.provider!==expected)throw Error('Expected local demo provider: '+expected);
  return info;
};
