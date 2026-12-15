// Supabase Edge Function: cms-publish
// Enforces server-side RBAC for publishing CMS snapshots and recording immutable audit logs.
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
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) {
    return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401 });
  }

  const adminClient = createClient(supabaseUrl, serviceKey);
  const { data: roles } = await adminClient
    .from('user_roles')
    .select('role_slug')
    .eq('user_id', user.id);

  const allowed = (roles ?? []).some((r: { role_slug: string }) =>
    r.role_slug === 'content_manager' || r.role_slug === 'super_admin'
  );

  if (!allowed) {
    await adminClient.from('audit_logs').insert({
      actor_user_id: user.id,
      actor_email: user.email ?? '',
      actor_roles: roles ?? [],
      action: 'publish',
      resource_type: 'cms_snapshot',
      resource_id: 'global',
      outcome: 'denied',
    });
    return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 });
  }

  const body = await req.json();
  const { snapshotId } = body as { snapshotId?: string };

  const { data: updated, error: updateErr } = await adminClient
    .from('cms_snapshots')
    .update({ status: 'published', published_at: new Date().toISOString() })
    .eq('id', snapshotId)
    .select()
    .single();

  if (updateErr) {
    return new Response(JSON.stringify({ error: 'Failed to publish snapshot' }), { status: 400 });
  }

  await adminClient.from('audit_logs').insert({
    actor_user_id: user.id,
    actor_email: user.email ?? '',
    actor_roles: roles ?? [],
    action: 'publish',
    resource_type: 'cms_snapshot',
    resource_id: String(snapshotId),
    outcome: 'success',
  });

  return new Response(JSON.stringify({ published: updated }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
