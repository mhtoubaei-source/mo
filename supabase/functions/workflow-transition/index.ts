// Supabase Edge Function: workflow-transition
// Enforces 7-stage research workflow state machine transitions and triggers notifications.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const adminClient = createClient(supabaseUrl, serviceKey);
  const { data: roles } = await adminClient
    .from('user_roles')
    .select('role_slug')
    .eq('user_id', user.id);

  const isResearchAdmin = (roles ?? []).some((r: { role_slug: string }) =>
    r.role_slug === 'research_admin' || r.role_slug === 'super_admin'
  );

  if (!isResearchAdmin) {
    return new Response(JSON.stringify({ error: 'Forbidden: research_admin required' }), { status: 403 });
  }

  const { submissionId, targetStage, status, comments } = await req.json() as {
    submissionId: string;
    targetStage: number;
    status: string;
    comments: string;
  };

  if (targetStage < 1 || targetStage > 7) {
    return new Response(JSON.stringify({ error: 'Invalid stage number' }), { status: 400 });
  }

  const { data: sub, error: subErr } = await adminClient
    .from('research_submissions')
    .update({ current_stage: targetStage, stage_status: status, updated_at: new Date().toISOString() })
    .eq('id', submissionId)
    .select()
    .single();

  if (subErr || !sub) {
    return new Response(JSON.stringify({ error: 'Submission not found' }), { status: 404 });
  }

  await adminClient.from('submission_stage_history').insert({
    submission_id: submissionId,
    stage: targetStage,
    status,
    actor_user_id: user.id,
    comments,
  });

  await adminClient.from('notifications').insert({
    user_id: sub.author_user_id,
    event_type: 'workflow_transition',
    title: 'تغییر وضعیت پرونده پژوهشی',
    message: `پرونده «${sub.title}» به مرحله ${targetStage} منتقل شد.`,
    target_type: 'submission',
    target_id: submissionId,
  });

  return new Response(JSON.stringify({ submission: sub }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
