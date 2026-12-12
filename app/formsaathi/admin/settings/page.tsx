import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { paymentSettingsSummary } from '@/lib/formsaathi/payment-settings';
import { Flash } from '@/components/formsaathi/Flash';
import { env } from '@/lib/formsaathi/env';
import { fmtDateTime } from '@/lib/formsaathi/format';
import { clearRazorpay, saveAppSettings, saveRazorpay, testRazorpay } from '../actions';

export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const ps = await paymentSettingsSummary();
  const { data: s } = await createServiceClient().from('app_settings').select('*').eq('id', 1).single();
  const webhook = `${env.siteUrl()}/api/razorpay/webhook`;
  return (
    <div className="stack">
      <h1>Settings</h1>
      <Flash sp={sp} />
      <div className="card">
        <div className="card-head"><div className="grow"><h2>Razorpay</h2>
          <div className="small muted">The secret is encrypted on the server and never shown again or sent to browsers or the extension.</div></div>
          {ps.mode === 'test' ? <span className="badge warn">Test mode</span> : ps.mode === 'live' ? <span className="badge ok">Live</span> : <span className="badge bad">Not set</span>}
        </div>
        <form action={saveRazorpay}>
          <div className="grid g3">
            <label className="f"><span>Key ID</span><input name="key_id" defaultValue={ps.keyId} placeholder="rzp_test_..." required autoComplete="off" /></label>
            <label className="f"><span>Key Secret</span><input name="key_secret" type="password" placeholder={ps.hasSecret ? '•••••••• saved (leave empty to keep)' : 'Paste key secret'} autoComplete="new-password" /></label>
            <label className="f"><span>Webhook secret</span><input name="webhook_secret" type="password" placeholder={ps.hasWebhookSecret ? '•••••••• saved (leave empty to keep)' : 'Set the same value in Razorpay'} autoComplete="new-password" /></label>
          </div>
          <div className="row"><button className="btn">Save keys</button>
            <span className="small muted">Last changed: {fmtDateTime(ps.updatedAt)}{ps.liveAllowed ? '' : ' · Live keys are blocked until FS_ALLOW_LIVE_PAYMENTS=true'}</span></div>
        </form>
        <div className="row" style={{ marginTop: 12 }}>
          <form action={testRazorpay}><button className="btn secondary">Test connection</button></form>
          <form action={clearRazorpay}><button className="btn danger">Remove keys</button></form>
        </div>
        <div className="note" style={{ marginTop: 14 }}>
          <b>Webhook URL</b> (Razorpay Dashboard → Settings → Webhooks): <span className="mono">{webhook}</span><br />
          Events: <code>payment.captured</code>, <code>order.paid</code>, <code>payment.failed</code>, <code>refund.processed</code>. Use the same webhook secret as above.
        </div>
      </div>
      <form action={saveAppSettings} className="card">
        <h2>Business &amp; trial</h2>
        <div className="grid g3">
          <label className="f"><span>Business name</span><input name="business_name" defaultValue={s?.business_name || 'FormSaathi'} /></label>
          <label className="f"><span>Free trial (days)</span><input name="trial_days" type="number" min={0} max={90} defaultValue={s?.trial_days ?? 7} /><small>For new sign-ups</small></label>
          <label className="f"><span>Offline grace (hours)</span><input name="offline_grace_hours" type="number" min={1} max={720} defaultValue={s?.offline_grace_hours ?? 72} /><small>How long the extension works without internet</small></label>
          <label className="f"><span>Support WhatsApp</span><input name="support_whatsapp" defaultValue={s?.support_whatsapp || ''} placeholder="98xxxxxxxx" /></label>
        </div>
        <label className="check"><input type="checkbox" name="allow_signup" defaultChecked={s?.allow_signup ?? true} /> Allow new sign-ups</label>
        <button className="btn">Save settings</button>
      </form>
    </div>
  );
}
