// Stage 3 safe Live readiness check (read-only). No charge, checkout, or subscription activation.
import {json,config,paypal,AppError,failure} from './_shared.js';
import {isMonthlyPaidPlan,isCheckoutEnabled} from './_checkout.js';

export async function onRequestGet({env}){
  try{
    config(env);
    const plan=await paypal(env,'/v1/billing/plans/'+encodeURIComponent(env.PAYPAL_LIVE_PLAN_ID));
    if(plan.id!==env.PAYPAL_LIVE_PLAN_ID)throw new AppError('LIVE_PLAN_ID_MISMATCH',502);
    const regular=(plan.billing_cycles||[]).filter(c=>c.tenure_type==='REGULAR');
    const cycle=regular[0];
    const fixed=cycle?.pricing_scheme?.fixed_price;
    const billingIsMonthly=regular.length===1 &&
      cycle.frequency?.interval_unit==='MONTH' &&
      Number(cycle.frequency?.interval_count)===1 &&
      Number(cycle.total_cycles)===0;
    const priceIsCorrect=fixed?.currency_code==='USD' && Number(fixed?.value)===3.99;
    const planActive=plan.status==='ACTIVE';
    const checkoutEnabled=env.PAYPAL_LIVE_CHECKOUT_ENABLED==='true';
    const auditApproved=env.PAYPAL_LIVE_BILLING_AUDIT_APPROVED==='true';
    const paidPlanConfigured=isMonthlyPaidPlan(plan);
    // Readiness checks plan shape; it does not approve payments or audit billing.
    return json({
      service:'AI Study Buddy PayPal Live readiness',
      read_only:true,
      payment_mode:'monthly_no_trial',
      plan_status:plan.status,
      plan_monthly_usd_3_99:billingIsMonthly&&priceIsCorrect,
      paid_monthly_plan:paidPlanConfigured,
      live_checkout_enabled:isCheckoutEnabled(env),
      billing_audit_approved:auditApproved,
      checkout_flag_configured:checkoutEnabled,
      plan_preparation_ok:billingIsMonthly&&priceIsCorrect&&paidPlanConfigured&&planActive,
      next_step:!billingIsMonthly||!priceIsCorrect
        ? 'REVIEW_LIVE_PLAN_PRICE_AND_FREQUENCY'
        : !paidPlanConfigured?'CREATE_MONTHLY_PLAN_WITHOUT_TRIAL'
        : !planActive?'KEEP_DRAFT_UNTIL_LIVE_CHECKOUT_IS_READY'
        : !auditApproved?'REVIEW_AND_TEST_PAID_CHECKOUT_BEFORE_ENABLE'
        : !checkoutEnabled?'ENABLE_LIVE_CHECKOUT_AFTER_OWNER_APPROVAL':'LIVE_CHECKOUT_ENABLED'
    });
  }catch(e){return failure(e);}
}
