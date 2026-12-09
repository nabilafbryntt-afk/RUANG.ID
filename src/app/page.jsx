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

  const inputClass = 'rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm';
  const campaignTitle = (id) => campaigns.find((c) => c.id === id)?.title || '-';

  const statusBadge = (status) => {
    const styles = {
      pending_review: 'bg-amber-500/20 text-amber-300',
      pending: 'bg-amber-500/20 text-amber-300',
      approved: 'bg-emerald-500/20 text-emerald-300',
      rejected: 'bg-rose-500/20 text-rose-300',
      frozen_fraud: 'bg-rose-500/20 text-rose-300',
    };
    return (
      <span
        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
          styles[status] || 'bg-slate-700 text-slate-300'
        }`}
      >
        {status}
      </span>
    );
  };

  const renderSubmissionReview = (list) =>
    list.length === 0 ? (
      <p className="text-xs text-slate-500">Belum ada video yang disetor.</p>
    ) : (
      <div className="space-y-2">
        {list.map((sub) => (
          <div
            key={sub.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold uppercase text-emerald-400">{sub.platform}</span>
                {statusBadge(sub.status)}
              </div>
              <div className="text-slate-300">{campaignTitle(sub.campaign_id)}</div>
              <a
                href={sub.video_url}
                target="_blank"
                rel="noreferrer"
                className="block truncate text-sky-400 hover:underline"
              >
                {sub.video_url}
              </a>
              <div className="text-slate-500">
                {Number(sub.current_views || 0).toLocaleString('id-ID')} views • Komisi{' '}
                {formatIDR(sub.net_earned)}
              </div>
            </div>
            {sub.status === 'pending_review' && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateSubmissionStatus(sub.id, 'approved')}
                  className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 font-semibold text-slate-950"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Setujui
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateSubmissionStatus(sub.id, 'rejected')}
                  className="flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1 font-semibold text-white"
                >
                  <XCircle className="h-3.5 w-3.5" /> Tolak
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );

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

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Video className="h-4 w-4 text-emerald-400" /> 2. Setor Video Clipping
            </h2>
            <form onSubmit={handleSubmitClip} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={selectedCampaignId}
                onChange={(e) => setSelectedCampaignId(e.target.value)}
                className={inputClass}
              >
                {campaigns.length === 0 && <option value="">Belum ada campaign</option>}
                {campaigns
                  .filter((c) => c.status === 'active')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({formatIDR(c.rpm_rate)}/1K views)
                    </option>
                  ))}
              </select>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className={inputClass}
              >
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram Reels</option>
                <option value="youtube">YouTube Shorts</option>
              </select>
              <input
                type="url"
                placeholder="Link video yang sudah diposting"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className={inputClass}
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950"
              >
                Setor Video
              </button>
            </form>

            {campaigns.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {campaigns
                  .filter((c) => c.status === 'active')
                  .map((c) => (
                    <div key={c.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
                      <div className="flex items-center gap-2 font-semibold text-white">
                        <Megaphone className="h-3.5 w-3.5 text-emerald-400" /> {c.title}
                      </div>
                      <p className="mt-1 text-slate-400">{c.brief_text}</p>
                      <div className="mt-1 text-slate-500">
                        RPM {formatIDR(c.rpm_rate)} • Sisa budget {formatIDR(c.remaining_budget)} •{' '}
                        {(c.required_hashtags || []).join(' ')}
                      </div>
                      <a
                        href={c.raw_material_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-sky-400 hover:underline"
                      >
                        Materi mentah
                      </a>
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <RefreshCw className="h-4 w-4 text-emerald-400" /> 3. Video Saya &amp; Sync Views
            </h2>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">Simulasi views</span>
                <input
                  type="number"
                  value={simViewsInput}
                  onChange={(e) => setSimViewsInput(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Likes</span>
                <input
                  type="number"
                  value={simLikesInput}
                  onChange={(e) => setSimLikesInput(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Komentar</span>
                <input
                  type="number"
                  value={simCommentsInput}
                  onChange={(e) => setSimCommentsInput(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </label>
            </div>
            {submissions.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada video yang disetor.</p>
            ) : (
              <div className="space-y-2">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold uppercase text-emerald-400">{sub.platform}</span>
                        {statusBadge(sub.status)}
                      </div>
                      <div className="text-slate-300">{campaignTitle(sub.campaign_id)}</div>
                      <div className="truncate text-slate-500">{sub.video_url}</div>
                      <div className="text-slate-400">
                        {Number(sub.current_views || 0).toLocaleString('id-ID')} views • Komisi{' '}
                        {formatIDR(sub.net_earned)}
                      </div>
                    </div>
                    {sub.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => handleSyncSubmission(sub.id)}
                        className="flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1 font-semibold text-slate-950"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Sync Views
                      </button>
                    )}
                    {sub.status === 'frozen_fraud' && (
                      <span className="flex items-center gap-1 text-rose-300">
                        <AlertTriangle className="h-3.5 w-3.5" /> Dibekukan
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Wallet className="h-4 w-4 text-emerald-400" /> 4. Tarik Saldo
            </h2>
            <p className="text-xs text-slate-400">Minimal penarikan Rp25.000, biaya admin Rp2.500.</p>
            <form onSubmit={handleWithdraw} className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              <input
                type="number"
                placeholder="Nominal"
                value={wdAmount}
                onChange={(e) => setWdAmount(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Bank / e-wallet"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="No. rekening / HP"
                value={bankAcc}
                onChange={(e) => setBankAcc(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Nama pemilik"
                value={bankHolder}
                onChange={(e) => setBankHolder(e.target.value)}
                className={inputClass}
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950"
              >
                Ajukan
              </button>
            </form>
            <div className="space-y-2">
              {withdrawals.map((wd) => (
                <div
                  key={wd.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                >
                  <div className="text-slate-300">
                    {formatIDR(wd.amount)} → {wd.bank_name} ({wd.bank_account_number}) • Diterima{' '}
                    {formatIDR(wd.net_payout)}
                  </div>
                  {statusBadge(wd.status)}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="text-base font-semibold text-white">Riwayat Transaksi</h2>
            {transactions.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada transaksi.</p>
            ) : (
              <div className="space-y-1">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 border-b border-slate-800 py-1.5 text-xs"
                  >
                    <span className="text-slate-400">{tx.description}</span>
                    <span
                      className={`font-semibold ${
                        Number(tx.amount) < 0 ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {formatIDR(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {profile?.role === 'brand' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <PlusCircle className="h-4 w-4 text-emerald-400" /> Buat Campaign Baru
            </h2>
            <form onSubmit={handleCreateCampaign} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Judul campaign"
                value={campTitle}
                onChange={(e) => setCampTitle(e.target.value)}
                className={inputClass}
              />
              <input
                type="url"
                placeholder="Link materi mentah (Google Drive, dll)"
                value={campMaterial}
                onChange={(e) => setCampMaterial(e.target.value)}
                className={inputClass}
              />
              <textarea
                placeholder="Brief untuk clipper"
                value={campBrief}
                onChange={(e) => setCampBrief(e.target.value)}
                rows={3}
                className={`${inputClass} sm:col-span-2`}
              />
              <input
                type="text"
                placeholder="Hashtag wajib"
                value={campHashtags}
                onChange={(e) => setCampHashtags(e.target.value)}
                className={inputClass}
              />
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">RPM (Rp per 1.000 views)</span>
                <input
                  type="number"
                  value={campRpm}
                  onChange={(e) => setCampRpm(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">Total budget</span>
                <input
                  type="number"
                  value={campBudget}
                  onChange={(e) => setCampBudget(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">Maks. payout per video</span>
                <input
                  type="number"
                  value={campMaxPerVideo}
                  onChange={(e) => setCampMaxPerVideo(e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </label>
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 sm:col-span-2"
              >
                Aktifkan Campaign
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Megaphone className="h-4 w-4 text-emerald-400" /> Campaign Saya
            </h2>
            <div className="space-y-2">
              {campaigns
                .filter((c) => c.brand_id === session.user.id)
                .map((c) => (
                  <div key={c.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{c.title}</span>
                      <span className="uppercase text-slate-400">{c.status}</span>
                    </div>
                    <div className="mt-1 text-slate-500">
                      RPM {formatIDR(c.rpm_rate)} • Sisa {formatIDR(c.remaining_budget)} dari{' '}
                      {formatIDR(c.total_budget)}
                    </div>
                  </div>
                ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Video className="h-4 w-4 text-emerald-400" /> Review Video Masuk
            </h2>
            {renderSubmissionReview(submissions)}
          </section>
        </div>
      )}

      {profile?.role === 'admin' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Moderasi Video
            </h2>
            {renderSubmissionReview(submissions)}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Wallet className="h-4 w-4 text-emerald-400" /> Pengajuan Withdraw
            </h2>
            {withdrawals.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada pengajuan withdraw.</p>
            ) : (
              <div className="space-y-2">
                {withdrawals.map((wd) => (
                  <div
                    key={wd.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                  >
                    <div className="text-slate-300">
                      {formatIDR(wd.amount)} → {wd.bank_name} ({wd.bank_account_number} a.n.{' '}
                      {wd.bank_account_holder}) • Transfer {formatIDR(wd.net_payout)}
                    </div>
                    {wd.status === 'pending' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleProcessWithdrawal(wd, 'approved')}
                          className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 font-semibold text-slate-950"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Sudah Ditransfer
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProcessWithdrawal(wd, 'rejected')}
                          className="flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1 font-semibold text-white"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Tolak
                        </button>
                      </div>
                    ) : (
                      statusBadge(wd.status)
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
