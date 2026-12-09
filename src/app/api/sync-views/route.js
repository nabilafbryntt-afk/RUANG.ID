import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl } from '@/lib/supabase';

// Always run on request; never pre-render at build time (these touch live data).
export const dynamic = 'force-dynamic';

function getAdminClient() {
  return createClient(
    getSupabaseUrl(),
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

async function fetchExternalVideoStats(submission) {
  const stepIncrement = Number(submission.simulated_delta || 1200);
  const nextViews = Number(submission.current_views || 0) + stepIncrement;
  const nextLikes = Number(submission.likes_count || 0) + Math.floor(stepIncrement * 0.06);
  const nextComments = Number(submission.comments_count || 0) + Math.floor(stepIncrement * 0.01);

  return {
    views: nextViews,
    likes: nextLikes,
    comments: nextComments,
  };
}

export async function POST(request) {
  try {
    const supabaseAdmin = getAdminClient();
    const body = await request.json().catch(() => ({}));

    if (body.submissionId && typeof body.customViews === 'number') {
      const { data: sub, error: fetchErr } = await supabaseAdmin
        .from('submissions')
        .select('*')
        .eq('id', body.submissionId)
        .single();

      if (fetchErr || !sub) {
        return NextResponse.json({ error: 'Submission tidak ditemukan' }, { status: 404 });
      }

      const { data: rpcRes, error: rpcErr } = await supabaseAdmin.rpc('process_view_sync', {
        p_submission_id: sub.id,
        p_new_views: Number(body.customViews),
        p_likes: Number(body.customLikes ?? sub.likes_count),
        p_comments: Number(body.customComments ?? sub.comments_count),
      });

      if (rpcErr) {
        return NextResponse.json({ error: rpcErr.message }, { status: 500 });
      }

      return NextResponse.json({ result: rpcRes });
    }

    const { data: approvedSubs, error: listErr } = await supabaseAdmin
      .from('submissions')
      .select('*')
      .eq('status', 'approved')
      .limit(50);

    if (listErr) {
      return NextResponse.json({ error: listErr.message }, { status: 500 });
    }

    const processed = [];
    for (const sub of approvedSubs || []) {
      const stats = await fetchExternalVideoStats(sub);
      const { data: rpcRes } = await supabaseAdmin.rpc('process_view_sync', {
        p_submission_id: sub.id,
        p_new_views: stats.views,
        p_likes: stats.likes,
        p_comments: stats.comments,
      });
      processed.push({ submission_id: sub.id, ...rpcRes });
    }

    return NextResponse.json({ ok: true, total_processed: processed.length, processed });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function GET(request) {
  return POST(request);
}
