'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Wallet,
  Video,
  Megaphone,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Link2,
  LogOut,
  PlusCircle,
} from 'lucide-react';

const formatIDR = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export default function RuangIdPage() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // Auth form
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [roleChoice, setRoleChoice] = useState('clipper');

  // App data
  const [campaigns, setCampaigns] = useState([]);
  const [socialAccounts, setSocialAccounts] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Clipper forms
  const [platform, setPlatform] = useState('tiktok');
  const [username, setUsername] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [simViewsInput, setSimViewsInput] = useState('15000');
  const [simLikesInput, setSimLikesInput] = useState('950');
  const [simCommentsInput, setSimCommentsInput] = useState('120');

  // Withdraw form
  const [wdAmount, setWdAmount] = useState('25000');
  const [bankName, setBankName] = useState('DANA / BCA');
  const [bankAcc, setBankAcc] = useState('');
  const [bankHolder, setBankHolder] = useState('');

  // Brand form
  const [campTitle, setCampTitle] = useState('');
  const [campBrief, setCampBrief] = useState('');
  const [campMaterial, setCampMaterial] = useState('');
  const [campHashtags, setCampHashtags] = useState('#ruangid #fyp');
  const [campRpm, setCampRpm] = useState('2500');
  const [campBudget, setCampBudget] = useState('500000');
  const [campMaxPerVideo, setCampMaxPerVideo] = useState('150000');

  const showAlert = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const loadAllData = async (currentUserId) => {
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', currentUserId)
      .single();

    setProfile(prof || null);
    if (prof?.bank_name) setBankName(prof.bank_name);
    if (prof?.bank_account_number) setBankAcc(prof.bank_account_number);
    if (prof?.bank_account_holder) setBankHolder(prof.bank_account_holder);

    const { data: campList } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });
    setCampaigns(campList || []);
    if (campList?.length && !selectedCampaignId) {
      setSelectedCampaignId(campList[0].id);
    }

    const { data: socList } = await supabase
      .from('social_accounts')
      .select('*')
      .order('created_at', { ascending: false });
    setSocialAccounts(socList || []);

    const { data: subList } = await supabase
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false });
    setSubmissions(subList || []);

    const { data: wdList } = await supabase
      .from('withdrawals')
      .select('*')
      .order('created_at', { ascending: false });
    setWithdrawals(wdList || []);

    const { data: txList } = await supabase
      .from('wallet_transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    setTransactions(txList || []);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: activeSession } }) => {
      setSession(activeSession);
      if (activeSession?.user?.id) {
        loadAllData(activeSession.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user?.id) {
        loadAllData(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (authMode === 'register') {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName || email.split('@')[0],
            role: roleChoice,
          },
        },
      });
      if (error) return showAlert('error', error.message);
      showAlert('success', 'Akun berhasil dibuat. Silakan masuk.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return showAlert('error', error.message);
      showAlert('success', 'Berhasil masuk ke RUANG.ID.');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleAddSocial = async (e) => {
    e.preventDefault();
    if (!username.trim() || !profileUrl.trim()) {
      return showAlert('error', 'Isi username dan link profil sosmed');
    }
    const code = `RID-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await supabase.from('social_accounts').insert({
      user_id: session.user.id,
      platform,
      username: username.replace(/^@/, '').trim(),
      profile_url: profileUrl.trim(),
      verification_code: code,
      is_verified: false,
    });
    if (error) return showAlert('error', error.message);
    setUsername('');
    setProfileUrl('');
    showAlert('success', `Akun ditambahkan. Taruh kode ${code} di bio lalu klik Verifikasi.`);
    await loadAllData(session.user.id);
  };

  const handleVerifySocial = async (accId) => {
    const { error } = await supabase
      .from('social_accounts')
      .update({ is_verified: true, verified_at: new Date().toISOString() })
      .eq('id', accId);
    if (error) return showAlert('error', error.message);
    showAlert('success', 'Akun sosial media terverifikasi!');
    await loadAllData(session.user.id);
  };

  const handleSubmitClip = async (e) => {
    e.preventDefault();
    if (!selectedCampaignId || !videoUrl.trim()) {
      return showAlert('error', 'Pilih campaign dan masukkan link video');
    }
    const matchedSocial = socialAccounts.find((s) => s.platform === platform && s.is_verified);
    if (!matchedSocial) {
      return showAlert('error', `Verifikasi dulu akun ${platform} kamu sebelum setor video`);
    }

    const { error } = await supabase.from('submissions').insert({
      campaign_id: selectedCampaignId,
      clipper_id: session.user.id,
      social_account_id: matchedSocial.id,
      platform,
      video_url: videoUrl.trim(),
      status: 'pending_review',
    });
    if (error) return showAlert('error', error.message);
    setVideoUrl('');
    showAlert('success', 'Link video terkirim! Menunggu review Brand/Admin.');
    await loadAllData(session.user.id);
  };

  const handleSyncSubmission = async (subId) => {
    const res = await fetch('/api/sync-views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: subId,
        customViews: Number(simViewsInput),
        customLikes: Number(simLikesInput),
        customComments: Number(simCommentsInput),
      }),
    });
    const data = await res.json();
    if (!res.ok) return showAlert('error', data.error || 'Gagal sync views');
    if (data.result?.fraud_frozen) {
      showAlert('error', `Video dibekukan anti-fraud: ${data.result.reason}`);
    } else {
      showAlert(
        'success',
        `Sync berhasil! Komisi bersih masuk: ${formatIDR(data.result?.net_earned_added || 0)}`
      );
    }
    await loadAllData(session.user.id);
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: session.user.id,
        amount: Number(wdAmount),
        bankName,
        bankAccountNumber: bankAcc,
        bankAccountHolder: bankHolder,
      }),
    });
    const data = await res.json();
    if (!res.ok) return showAlert('error', data.error);
    showAlert('success', `Pengajuan withdraw ${formatIDR(wdAmount)} berhasil dikirim.`);
    await loadAllData(session.user.id);
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    const budgetNum = Number(campBudget);
    const rpmNum = Number(campRpm);
    if (!campTitle.trim() || budgetNum <= 0 || rpmNum <= 0) {
      return showAlert('error', 'Lengkapi judul, RPM, dan budget campaign');
    }

    const { data: createdCamp, error } = await supabase
      .from('campaigns')
      .insert({
        brand_id: session.user.id,
        title: campTitle.trim(),
        brief_text: campBrief.trim() || 'Potong bagian hook terbaik dan sertakan hashtag wajib.',
        raw_material_url: campMaterial.trim() || 'https://drive.google.com',
        required_hashtags: campHashtags
          .split(/\s+/)
          .map((t) => t.trim())
          .filter(Boolean),
        rpm_rate: rpmNum,
        platform_fee_pct: 15,
        total_budget: budgetNum,
        remaining_budget: budgetNum,
        max_payout_per_video: Number(campMaxPerVideo) || 150000,
        status: 'active',
      })
      .select()
      .single();

    if (error) return showAlert('error', error.message);

    await supabase.from('wallet_transactions').insert({
      user_id: session.user.id,
      campaign_id: createdCamp.id,
      type: 'brand_deposit',
      amount: budgetNum,
      description: `Alokasi budget campaign: ${createdCamp.title}`,
    });

    setCampTitle('');
    setCampBrief('');
    setCampMaterial('');
    showAlert('success', 'Campaign aktif dan tampil di daftar Clipper!');
    await loadAllData(session.user.id);
  };

  const handleUpdateSubmissionStatus = async (subId, nextStatus) => {
    const { error } = await supabase
      .from('submissions')
      .update({ status: nextStatus })
      .eq('id', subId);
    if (error) return showAlert('error', error.message);
    showAlert('success', `Status video diubah menjadi ${nextStatus}`);
    await loadAllData(session.user.id);
  };

  const handleProcessWithdrawal = async (wd, decision) => {
    const { error } = await supabase
      .from('withdrawals')
      .update({ status: decision, processed_at: new Date().toISOString() })
      .eq('id', wd.id);
    if (error) return showAlert('error', error.message);

    if (decision === 'rejected') {
      const { data: clipProf } = await supabase
        .from('profiles')
        .select('wallet_balance')
        .eq('id', wd.clipper_id)
        .single();
      await supabase
        .from('profiles')
        .update({ wallet_balance: Number(clipProf?.wallet_balance || 0) + Number(wd.amount) })
        .eq('id', wd.clipper_id);
      await supabase.from('wallet_transactions').insert({
        user_id: wd.clipper_id,
        type: 'withdrawal_refund',
        amount: Number(wd.amount),
        description: `Refund withdraw ditolak (${wd.id.slice(0, 8)})`,
      });
    }

    showAlert('success', `Withdraw ditandai ${decision}`);
    await loadAllData(session.user.id);
  };

  if (loading) {
    return <div className="p-6 text-center text-slate-300">Memuat RUANG.ID...</div>;
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl">
          <div className="mb-4 flex items-center gap-2 text-emerald-400">
            <Video className="h-6 w-6" />
            <span className="text-xl font-bold tracking-tight text-white">RUANG.ID</span>
          </div>
          <p className="mb-5 text-sm text-slate-400">
            Platform clipping berbasis performa views. Masuk atau daftar akun Clipper / Brand.
          </p>

          <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`rounded-lg py-2 text-sm font-medium ${
                authMode === 'login' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`rounded-lg py-2 text-sm font-medium ${
                authMode === 'register' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3">
            {authMode === 'register' && (
              <>
                <input
                  type="text"
                  placeholder="Nama lengkap / nama brand"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
                <select
                  value={roleChoice}
                  onChange={(e) => setRoleChoice(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                >
                  <option value="clipper">Daftar sebagai Clipper (Kreator)</option>
                  <option value="brand">Daftar sebagai Brand / Pemilik Campaign</option>
                </select>
              </>
            )}
            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="password"
              required
              placeholder="Password (min. 6 karakter)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              {authMode === 'login' ? 'Masuk ke Dashboard' : 'Buat Akun Sekarang'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-white">RUANG.ID</span>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold uppercase text-emerald-300">
              {profile?.role || 'clipper'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {profile?.full_name} ({profile?.email})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3 py-1.5 text-right">
            <div className="text-[11px] text-emerald-300">Saldo Dompet</div>
            <div className="text-sm font-bold text-white">{formatIDR(profile?.wallet_balance)}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700"
          >
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>
      </header>

      {notice && (
        <div
          className={`rounded-xl border p-3 text-sm ${
            notice.type === 'error'
              ? 'border-rose-500/40 bg-rose-950/60 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {profile?.role === 'clipper' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Link2 className="h-4 w-4 text-emerald-400" /> 1. Verifikasi Akun Sosmed
            </h2>
            <form onSubmit={handleAddSocial} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram Reels</option>
                <option value="youtube">YouTube Shorts</option>
              </select>
              <input
                type="text"
                placeholder="@username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              />
              <input
                type="url"
                placeholder="https://tiktok.com/@username"
                value={profileUrl}
                onChange={(e) => setProfileUrl(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950"
              >
                Buat Kode Bio
              </button>
            </form>

            <div className="space-y-2">
              {socialAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                >
                  <div>
                    <span className="font-semibold uppercase text-emerald-400">{acc.platform}</span>{' '}
                    <span className="text-white">@{acc.username}</span> • Kode Bio:{' '}
                    <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">
                      {acc.verification_code}
                    </code>
                  </div>
                  {acc.is_verified ? (
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-emerald-300">
                      Terverifikasi
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleVerifySocial(acc.id)}
                      className="rounded-lg bg-amber-400 px-3 py-1 font-semibold text-slate-950"
                    >
                      Verifikasi Sekarang
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-sl
