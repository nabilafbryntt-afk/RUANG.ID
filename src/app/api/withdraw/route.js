import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl } from '@/lib/supabase';

// Always run on request; never pre-render at build time (these touch live data).
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const supabaseAdmin = createClient(
      getSupabaseUrl(),
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { userId, amount, bankName, bankAccountNumber, bankAccountHolder } = await request.json();
    const numericAmount = Number(amount);
    const minWithdraw = 25000;
    const adminFee = 2500;

    if (!userId || !bankName || !bankAccountNumber || !bankAccountHolder) {
      return NextResponse.json({ error: 'Lengkapi data rekening/e-wallet tujuan' }, { status: 400 });
    }

    if (Number.isNaN(numericAmount) || numericAmount < minWithdraw) {
      return NextResponse.json({ error: `Minimal penarikan Rp${minWithdraw.toLocaleString('id-ID')}` }, { status: 400 });
    }

    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('id, wallet_balance')
      .eq('id', userId)
      .single();

    if (profErr || !profile) {
      return NextResponse.json({ error: 'Akun pengguna tidak ditemukan' }, { status: 404 });
    }

    if (Number(profile.wallet_balance) < numericAmount) {
      return NextResponse.json({ error: 'Saldo tidak mencukupi' }, { status: 400 });
    }

    const netPayout = Math.max(0, numericAmount - adminFee);

    const { error: updErr } = await supabaseAdmin
      .from('profiles')
      .update({
        wallet_balance: Number(profile.wallet_balance) - numericAmount,
        bank_name: bankName,
        bank_account_number: bankAccountNumber,
        bank_account_holder: bankAccountHolder,
      })
      .eq('id', userId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    const { data: withdrawal, error: wdErr } = await supabaseAdmin
      .from('withdrawals')
      .insert({
        clipper_id: userId,
        amount: numericAmount,
        admin_fee: adminFee,
        net_payout: netPayout,
        bank_name: bankName,
        bank_account_number: bankAccountNumber,
        bank_account_holder: bankAccountHolder,
        status: 'pending',
      })
      .select()
      .single();

    if (wdErr) {
      return NextResponse.json({ error: wdErr.message }, { status: 500 });
    }

    await supabaseAdmin.from('wallet_transactions').insert({
      user_id: userId,
      type: 'withdrawal_request',
      amount: -numericAmount,
      description: `Pengajuan withdraw ke ${bankName} (${bankAccountNumber})`,
    });

    return NextResponse.json({ ok: true, withdrawal });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Gagal memproses withdraw' }, { status: 500 });
  }
}
