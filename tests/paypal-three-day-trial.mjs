// No-network contract tests: immediate monthly billing only. Old free-trial plans rejected.
import assert from 'node:assert/strict';
import {isMonthlyPaidPlan} from '../functions/api/paypal-live/_checkout.js';
const regular={
  tenure_type:'REGULAR',sequence:1,total_cycles:0,
  frequency:{interval_unit:'MONTH',interval_count:1},
  pricing_scheme:{fixed_price:{currency_code:'USD',value:'3.99'}}
};
const plan={
  billing_cycles:[regular],
  payment_preferences:{setup_fee:{value:'0',currency_code:'USD'}}
};
assert.equal(isMonthlyPaidPlan(plan),true,'$3.99 monthly, charged from first billing cycle');
assert.equal(isMonthlyPaidPlan({...plan,billing_cycles:[
  {tenure_type:'TRIAL',sequence:1,total_cycles:1,frequency:{interval_unit:'DAY',interval_count:3}},
  {...regular,sequence:2}
]}),false,'old three-day trial plan rejected');
assert.equal(isMonthlyPaidPlan({...plan,billing_cycles:[{...regular,pricing_scheme:{fixed_price:{currency_code:'USD',value:'4.99'}}}]}),false,'price mismatch rejected');
assert.equal(isMonthlyPaidPlan({...plan,billing_cycles:[{...regular,frequency:{interval_unit:'YEAR',interval_count:1}}]}),false,'annual billing rejected');
assert.equal(isMonthlyPaidPlan({...plan,payment_preferences:{setup_fee:{value:'1',currency_code:'USD'}}}),false,'setup fees forbidden');
console.log('PASS: immediate monthly billing plan contract (no external payments).');
