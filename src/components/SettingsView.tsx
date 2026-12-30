import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { AcademicYear, AuthUser, ModuleKey, SchoolClass, SchoolSettings } from '../types';
import {
  formatAcademicYearLabel,
  hasRedundantTaPrefix,
  normalizeAcademicYearName,
} from '../utils/academicManagement';
import { LetterheadPreview } from './LetterheadPreview';

interface SettingsViewProps {
  user: AuthUser;
  settings: SchoolSettings;
  onSettingsUpdated: (next: SchoolSettings) => void;
  onNavigate?: (mod: ModuleKey) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  settings,
  onSettingsUpdated,
  onNavigate,
  notify,
}) => {
  const canEditNpsn = user.roleCode === 'admin' || user.permissions.includes('settings.npsn');
  const [form, setForm] = useState<SchoolSettings>({ ...settings });
  const [saving, setSaving] = useState(false);

  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [newAyName, setNewAyName] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState(1);
  const [newClassAyId, setNewClassAyId] = useState('');
  const [classFilterAyId, setClassFilterAyId] = useState('all');
  const [assetBust, setAssetBust] = useState(1);

  const [deleteAyTarget, setDeleteAyTarget] = useState<AcademicYear | null>(null);
  const [deleteAyWithClasses, setDeleteAyWithClasses] = useState(true);
  const [deletingAy, setDeletingAy] = useState(false);

  const [deleteClassTarget, setDeleteClassTarget] = useState<SchoolClass | null>(null);
  const [confirmForceDeleteClass, setConfirmForceDeleteClass] = useState(false);
  const [deletingClass, setDeletingClass] = useState(false);

  const canDeleteAcademic = user.roleCode === 'admin' || user.roleCode === 'kepala_sekolah';

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  const loadAcademic = async () => {
    try {
      const [ayRes, clsRes] = await Promise.all([
        apiFetch<{ academic_years: AcademicYear[] }>('/api/students/academic-years'),
        apiFetch<{ classes: SchoolClass[] }>('/api/students/classes?include_archived=1'),
      ]);
      setAcademicYears(ayRes.academic_years);
      setClasses(clsRes.classes);
      const active = ayRes.academic_years.find((a) => a.is_active === 1) ?? ayRes.academic_years[0];
      if (active && !newClassAyId) setNewClassAyId(String(active.id));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAcademic();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ settings: SchoolSettings; message: string }>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings: form }),
      });
      onSettingsUpdated(res.settings);
      notify('success', res.message);
    } catch (err) {
      notify('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleAssetUpload = async (assetKey: string, file: File | null) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('asset_key', assetKey);
    fd.append('file', file);
    try {
      const res = await apiFetch<{ value: string; message: string }>('/api/settings/asset', {
        method: 'POST',
        body: fd,
      });
      const updated = { ...form, [assetKey]: res.value };
      setForm(updated);
      onSettingsUpdated(updated);
      setAssetBust((n) => n + 1);
      notify('success', res.message);
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  const handleAddAy = async () => {
    const cleaned = normalizeAcademicYearName(newAyName);
    if (!cleaned) return;
    try {
      await apiFetch('/api/students/academic-years', {
        method: 'POST',
        body: JSON.stringify({
          name: cleaned,
          active_semester: 'Ganjil',
          is_active: true,
          auto_create_classes: true,
        }),
      });
      setNewAyName('');
      notify('success', `Tahun ajaran ${cleaned} ditambahkan beserta kelas 1A–6D.`);
      loadAcademic();
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  const handleConfirmDeleteAy = async () => {
    if (!deleteAyTarget) return;
    setDeletingAy(true);
    try {
      const qs = deleteAyWithClasses ? '?delete_classes=1' : '';
      const res = await apiFetch<{ message?: string }>(`/api/students/academic-years/${deleteAyTarget.id}${qs}`, {
        method: 'DELETE',
      });
      notify('success', res.message || `Tahun ajaran ${deleteAyTarget.name} berhasil dihapus.`);
      if (classFilterAyId === String(deleteAyTarget.id)) setClassFilterAyId('all');
      if (newClassAyId === String(deleteAyTarget.id)) setNewClassAyId('');
      setDeleteAyTarget(null);
      await loadAcademic();
    } catch (err) {
      notify('error', (err as Error).message);
    } finally {
      setDeletingAy(false);
    }
  };

  const handleActivateAy = async (id: number, semester: 'Ganjil' | 'Genap') => {
    try {
      await apiFetch(`/api/students/academic-years/${id}/activate`, {
        method: 'PUT',
        body: JSON.stringify({ active_semester: semester }),
      });
      notify('success', 'Tahun ajaran & semester aktif diperbarui.');
      loadAcademic();
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  const handleAddClass = async () => {
    if (!newClassName.trim() || !newClassAyId) return;
    try {
      await apiFetch('/api/students/classes', {
        method: 'POST',
        body: JSON.stringify({
          name: newClassName.trim(),
          grade_level: newClassGrade,
          academic_year_id: Number(newClassAyId),
        }),
      });
      setNewClassName('');
      notify('success', 'Kelas baru berhasil ditambahkan.');
      loadAcademic();
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  const handleToggleClassState = async (cls: SchoolClass, patch: { is_active?: number; is_archived?: number }) => {
    try {
      const res = await apiFetch<{ message: string }>(`/api/students/classes/${cls.id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      notify('success', res.message || `Status kelas ${cls.name} diperbarui.`);
      loadAcademic();
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  const handleConfirmDeleteClass = async () => {
    if (!deleteClassTarget) return;
    setDeletingClass(true);
    try {
      const qs = confirmForceDeleteClass ? '?force=1' : '';
      const res = await apiFetch<{ message?: string }>(`/api/students/classes/${deleteClassTarget.id}${qs}`, {
        method: 'DELETE',
      });
      notify('success', res.message || `Kelas ${deleteClassTarget.name} berhasil dihapus.`);
      setDeleteClassTarget(null);
      setConfirmForceDeleteClass(false);
      await loadAcademic();
    } catch (err) {
      notify('error', (err as Error).message);
    } finally {
      setDeletingClass(false);
    }
  };

  const getAyStats = (ayId: number) => {
    const linked = classes.filter((c) => c.academic_year_id === ayId);
    const studentCount = linked.reduce((acc, c) => acc + (c.student_count ?? 0), 0);
    return { classCount: linked.length, studentCount };
  };

  const visibleClasses =
    classFilterAyId === 'all'
      ? classes
      : classes.filter((c) => String(c.academic_year_id) === classFilterAyId);

  const deleteAyStats = deleteAyTarget ? getAyStats(deleteAyTarget.id) : { classCount: 0, studentCount: 0 };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pengaturan Identitas Sekolah, Dokumen &amp; Sistem</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola identitas resmi sekolah (NPSN {form.npsn}), kop surat, penomoran otomatis, pejabat penandatangan, serta tahun ajaran.
          </p>
        </div>
        {onNavigate && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('letterheads')}
              className="px-3.5 py-2 text-xs font-semibold bg-sky-50 border border-[#0B4EA2]/30 text-[#0B4EA2] hover:bg-sky-100 rounded-lg cursor-pointer"
            >
              Kelola Profil Kop Surat (Kop 1 &amp; Kop 2) →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('master-data')}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer"
            >
              Pusat Data Master →
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. School Identity & NPSN */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">1. Pengaturan Identitas Sekolah</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Resmi Sekolah</label>
              <input
                type="text"
                value={form.school_name || ''}
                onChange={(e) => setForm({ ...form, school_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NPSN Sekolah {canEditNpsn ? '' : '(Terkunci)'}
              </label>
              <input
                type="text"
                disabled={!canEditNpsn}
                value={form.npsn || '20102080'}
                onChange={(e) => setForm({ ...form, npsn: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono font-semibold disabled:bg-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang</label>
                <input
                  type="text"
                  value={form.jenjang || 'SD'}
                  onChange={(e) => setForm({ ...form, jenjang: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <input
                  type="text"
                  value={form.status_sekolah || 'Negeri'}
                  onChange={(e) => setForm({ ...form, status_sekolah: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap Sekolah</label>
              <input
                type="text"
                value={form.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Telepon</label>
              <input
                type="text"
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Resmi Sekolah</label>
              <input
                type="email"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Official Logo Upload */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-5">
            <img
              src={form.logo_path || '/assets/logo-jaya-raya.jpg'}
              alt="Logo Resmi Sekolah"
              className="w-16 h-16 object-contain border border-slate-200 rounded-lg p-1 bg-white"
            />
            <div>
              <div className="text-xs font-semibold text-slate-800">Logo Resmi Sekolah</div>
              <p className="text-xs text-slate-500 mb-2">
                Ditampilkan pada halaman login, sidebar, profil sekolah, dan opsi kop surat.
              </p>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                Perbarui Logo Sekolah
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => handleAssetUpload('logo_path', e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>
        </div>

        {/* 2. Kop Surat & Penomoran */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">2. Pengaturan Kop Surat, Penomoran &amp; Penandatangan</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kop Baris 1</label>
              <input type="text" value={form.kop_line1 || ''} onChange={(e) => setForm({ ...form, kop_line1: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kop Baris 2</label>
              <input type="text" value={form.kop_line2 || ''} onChange={(e) => setForm({ ...form, kop_line2: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kop Baris 3 (Nama Sekolah di Kop)</label>
              <input type="text" value={form.kop_line3 || ''} onChange={(e) => setForm({ ...form, kop_line3: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Kop Baris 1</label>
              <input type="text" value={form.kop_address_line1 || ''} onChange={(e) => setForm({ ...form, kop_address_line1: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Kop Baris 2</label>
              <input type="text" value={form.kop_address_line2 || ''} onChange={(e) => setForm({ ...form, kop_address_line2: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mode Kop Surat</label>
              <select value={form.kop_mode || 'template'} onChange={(e) => setForm({ ...form, kop_mode: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="template">Template Digital Sesuai PDF Referensi</option>
                <option value="custom_image">Gambar Kop Kustom yang Diunggah</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.kop_show_npsn === '1'}
                onChange={(e) => setForm({ ...form, kop_show_npsn: e.target.checked ? '1' : '0' })}
              />
              Tampilkan NPSN di dalam header Kop Surat (default nonaktif mengikuti contoh PDF)
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.kop_show_school_logo_right === '1'}
                onChange={(e) => setForm({ ...form, kop_show_school_logo_right: e.target.checked ? '1' : '0' })}
              />
              Tampilkan Logo Sekolah di sisi kanan Kop Surat
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pola Nomor Surat</label>
              <input type="text" value={form.letter_number_pattern || '[NOMOR]/[KODE]/[BULAN]/[TAHUN]'} onChange={(e) => setForm({ ...form, letter_number_pattern: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Surat Default</label>
              <input type="text" value={form.letter_default_code || 'SDDK04'} onChange={(e) => setForm({ ...form, letter_default_code: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reset Nomor Otomatis</label>
              <select value={form.letter_reset_period || 'yearly'} onChange={(e) => setForm({ ...form, letter_reset_period: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="yearly">Setiap Tahun</option>
                <option value="monthly">Setiap Bulan</option>
                <option value="never">Berlanjut Terus</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kota Surat</label>
              <input type="text" value={form.city_name || 'Jakarta'} onChange={(e) => setForm({ ...form, city_name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Pejabat Penandatangan</label>
              <input type="text" value={form.signer_name || ''} onChange={(e) => setForm({ ...form, signer_name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan Penandatangan</label>
              <input type="text" value={form.signer_title || ''} onChange={(e) => setForm({ ...form, signer_title: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIP Penandatangan</label>
              <input type="text" value={form.signer_nip || ''} onChange={(e) => setForm({ ...form, signer_nip: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Zona Waktu Sistem</label>
              <input type="text" value={form.timezone || 'Asia/Jakarta'} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
            </div>
          </div>

          {/* Asset Uploads for Kop, Signature, Stamp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
            <label className="p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 block">
              <div className="font-semibold text-slate-800 mb-1">Logo Kiri Kop (Jaya Raya)</div>
              <span className="text-[#0B4EA2] underline">Unggah Gambar Baru</span>
              <input type="file" accept=".png,.jpg,.jpeg" className="hidden" onChange={(e) => handleAssetUpload('kop_logo_path', e.target.files?.[0] || null)} />
            </label>
            <label className="p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 block">
              <div className="font-semibold text-slate-800 mb-1">Gambar Kop Surat Kustom</div>
              <span className="text-[#0B4EA2] underline">Unggah Gambar Kop</span>
              <input type="file" accept=".png,.jpg,.jpeg" className="hidden" onChange={(e) => handleAssetUpload('kop_custom_image_path', e.target.files?.[0] || null)} />
            </label>
            <label className="p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 block">
              <div className="font-semibold text-slate-800 mb-1">Tanda Tangan Digital</div>
              <span className="text-[#0B4EA2] underline">{form.signature_image_path ? 'Ganti Tanda Tangan' : 'Unggah PNG/JPG'}</span>
              <input type="file" accept=".png,.jpg,.jpeg" className="hidden" onChange={(e) => handleAssetUpload('signature_image_path', e.target.files?.[0] || null)} />
            </label>
            <label className="p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 block">
              <div className="font-semibold text-slate-800 mb-1">Stempel Sekolah</div>
              <span className="text-[#0B4EA2] underline">{form.stamp_image_path ? 'Ganti Stempel' : 'Unggah PNG/JPG'}</span>
              <input type="file" accept=".png,.jpg,.jpeg" className="hidden" onChange={(e) => handleAssetUpload('stamp_image_path', e.target.files?.[0] || null)} />
            </label>
          </div>
        </div>

        {/* 4. Pengaturan Keamanan Login & Akun Google */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            3. Pengaturan Keamanan Login &amp; Akses Akun Google
          </h2>
          <p className="text-xs text-slate-500">
            Atur apakah pengguna dapat masuk memakai akun Google, serta batasi akses login Google berdasarkan domain atau alamat email terdaftar. Login Google selalu ditautkan ke akun terdaftar di Manajemen Pengguna (tanpa membuat akun ganda).
          </p>

          <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.google_login_enabled !== '0'}
              onChange={(e) => setForm({ ...form, google_login_enabled: e.target.checked ? '1' : '0' })}
            />
            Aktifkan tombol &ldquo;Masuk dengan Google&rdquo; pada halaman login
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Domain Email Google yang Diizinkan (Opsional)
              </label>
              <input
                type="text"
                value={form.google_allowed_domains || ''}
                onChange={(e) => setForm({ ...form, google_allowed_domains: e.target.value })}
                placeholder="contoh: belajar.id, sd.belajar.id (kosongkan = semua domain terdaftar)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Pisahkan dengan tanda koma jika lebih dari satu domain.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Daftar Email Google Khusus yang Diizinkan (Opsional)
              </label>
              <textarea
                rows={2}
                value={form.google_allowed_emails || ''}
                onChange={(e) => setForm({ ...form, google_allowed_emails: e.target.value })}
                placeholder="contoh: admin@gmail.com, ibu.rury@belajar.id (kosongkan = semua email terdaftar)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Jika diisi, hanya email Google pada daftar ini yang dapat login lewat Google.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold bg-[#0B4EA2] hover:bg-[#083D82] text-white rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan Sekolah'}
          </button>
        </div>
      </form>

      {/* Live Preview Kop Surat */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Pratinjau Kop Surat Resmi Saat Ini</h2>
        <div className="bg-slate-100 p-4 rounded-lg overflow-x-auto">
          <LetterheadPreview
            letter={{
              layout_style: 'centered_title',
              letter_number: '203/PK.01.01',
              subject: 'CONTOH PRATINJAU KOP SURAT RESMI',
              letter_date: new Date().toISOString().slice(0, 10),
              opening_salutation: 'Yang bertanda tangan di bawah ini:',
              body_html: '<p>Pratinjau susunan kop surat sesuai referensi resmi PDF sekolah.</p>',
              signer_name: form.signer_name,
              signer_title: form.signer_title,
              signer_nip: form.signer_nip,
            }}
            settings={form}
          />
        </div>
      </div>

      {/* 4. Academic Years & Classes */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">4. Pengaturan Tahun Ajaran &amp; Daftar Kelas</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambah, aktifkan, nonaktifkan, arsipkan, atau hapus tahun ajaran dan rombel kelas yang tidak terpakai.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-medium">
            {academicYears.length} tahun ajaran · {classes.length} total kelas
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Nama tahun ajaran baru"
                value={newAyName}
                onChange={(e) => setNewAyName(e.target.value)}
                placeholder="Tambah Tahun Ajaran (mis. 2027/2028)"
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={handleAddAy}
                className="px-3.5 py-2 text-xs font-semibold bg-[#0B4EA2] hover:bg-[#083D82] text-white rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg text-xs">
              {academicYears.map((ay) => {
                const stats = getAyStats(ay.id);
                const isRedundant = hasRedundantTaPrefix(ay.name);
                const cannotDeleteReason =
                  academicYears.length <= 1
                    ? 'Tidak dapat menghapus satu-satunya tahun ajaran'
                    : ay.is_active === 1
                      ? 'Tahun ajaran aktif tidak dapat dihapus'
                      : stats.studentCount > 0
                        ? `Masih berisi ${stats.studentCount} siswa aktif`
                        : '';

                return (
                  <div key={ay.id} className="p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900">{formatAcademicYearLabel(ay.name)}</span>
                          <span className="text-slate-500">Semester {ay.active_semester}</span>
                          {ay.is_active === 1 && (
                            <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                            </span>
                          )}
                          {isRedundant && (
                            <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                              Prefix &ldquo;TA&rdquo; ganda
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {stats.classCount} kelas · {stats.studentCount} siswa aktif
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleActivateAy(ay.id, 'Ganjil')}
                          className="px-2 py-1 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                        >
                          Set Ganjil
                        </button>
                        <button
                          type="button"
                          onClick={() => handleActivateAy(ay.id, 'Genap')}
                          className="px-2 py-1 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                        >
                          Set Genap
                        </button>
                        {canDeleteAcademic && (
                          <button
                            type="button"
                            aria-label={`Hapus Tahun Ajaran ${ay.name}`}
                            disabled={Boolean(cannotDeleteReason)}
                            title={cannotDeleteReason || `Hapus ${formatAcademicYearLabel(ay.name)}`}
                            onClick={() => {
                              setDeleteAyWithClasses(stats.classCount > 0 && stats.studentCount === 0);
                              setDeleteAyTarget(ay);
                            }}
                            className="px-2 py-1 border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 rounded inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Nama kelas baru"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Nama kelas (mis. 1C, 7A)"
                  className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  aria-label="Tingkat kelas"
                  min={1}
                  max={99}
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(Math.max(1, Number(e.target.value) || 1))}
                  placeholder="Tingkat"
                  title="Tingkat kelas (bebas 1–99 sesuai jenjang)"
                  className="w-20 shrink-0 px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono text-center"
                />
              </div>
              <div className="flex gap-2">
                <select
                  aria-label="Pilih tahun ajaran kelas baru"
                  value={newClassAyId}
                  onChange={(e) => setNewClassAyId(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {academicYears.map((ay) => (
                    <option key={ay.id} value={ay.id}>{formatAcademicYearLabel(ay.name)}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddClass}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#007D99] hover:bg-[#00637A] text-white rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Kelas
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-2 text-slate-600">
                <span>Filter Tahun Ajaran:</span>
                <select
                  aria-label="Filter daftar kelas berdasarkan tahun ajaran"
                  value={classFilterAyId}
                  onChange={(e) => setClassFilterAyId(e.target.value)}
                  className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-xs text-slate-800"
                >
                  <option value="all">Semua ({classes.length} kelas)</option>
                  {academicYears.map((ay) => {
                    const stats = getAyStats(ay.id);
                    return (
                      <option key={ay.id} value={String(ay.id)}>
                        {formatAcademicYearLabel(ay.name)} ({stats.classCount} kelas)
                      </option>
                    );
                  })}
                </select>
              </label>
              <span className="text-slate-500">Menampilkan {visibleClasses.length} kelas</span>
            </div>

            <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {visibleClasses.length === 0 ? (
                <div className="p-4 text-center text-slate-500">Belum ada kelas pada tahun ajaran yang dipilih.</div>
              ) : (
                visibleClasses.map((c) => {
                  const isActive = c.is_active !== 0;
                  const isArchived = c.is_archived === 1;
                  return (
                    <div key={c.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900">Kelas {c.name}</span>
                        <span className="ml-1.5 text-slate-500">· Tingkat {c.grade_level}</span>
                        <span className="ml-1.5 text-slate-500">· {formatAcademicYearLabel(c.academic_year_name || '')}</span>
                        <span className="ml-1.5 text-slate-500">· {c.student_count ?? 0} siswa</span>
                        {isArchived && <span className="ml-2 text-amber-700 font-semibold">(Diarsipkan)</span>}
                        {!isArchived && !isActive && <span className="ml-2 text-slate-400 font-semibold">(Nonaktif)</span>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleClassState(c, { is_active: isActive ? 0 : 1 })}
                          className="px-2 py-0.5 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                        >
                          {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleClassState(c, { is_archived: isArchived ? 0 : 1 })}
                          className="px-2 py-0.5 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                        >
                          {isArchived ? 'Pulihkan' : 'Arsipkan'}
                        </button>
                        {canDeleteAcademic && (
                          <button
                            type="button"
                            aria-label={`Hapus Kelas ${c.name} ${formatAcademicYearLabel(c.academic_year_name || '')}`}
                            title={`Hapus Kelas ${c.name}`}
                            onClick={() => {
                              setConfirmForceDeleteClass(false);
                              setDeleteClassTarget(c);
                            }}
                            className="px-2 py-0.5 border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 rounded inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi Hapus Tahun Ajaran */}
      {deleteAyTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-ay-title"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="delete-ay-title" className="text-base font-bold text-slate-900">
                    Hapus Tahun Ajaran?
                  </h3>
                  <p className="text-xs text-slate-500">{formatAcademicYearLabel(deleteAyTarget.name)}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog hapus tahun ajaran"
                onClick={() => setDeleteAyTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p>
                Tahun ajaran ini memiliki <strong className="text-slate-900">{deleteAyStats.classCount} kelas</strong> dan{' '}
                <strong className="text-slate-900">{deleteAyStats.studentCount} siswa aktif</strong>.
              </p>
              {deleteAyStats.studentCount > 0 ? (
                <p className="text-rose-700 font-medium">
                  Tidak dapat dihapus karena masih ada siswa aktif. Pindahkan atau hapus siswa terlebih dahulu.
                </p>
              ) : deleteAyStats.classCount > 0 ? (
                <label className="flex items-start gap-2 pt-1 cursor-pointer text-slate-800 font-medium">
                  <input
                    type="checkbox"
                    checked={deleteAyWithClasses}
                    onChange={(e) => setDeleteAyWithClasses(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Hapus sekaligus {deleteAyStats.classCount} kelas kosong di tahun ajaran ini</span>
                </label>
              ) : (
                <p>Data tahun ajaran akan dihapus permanen dari sistem.</p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteAyTarget(null)}
                className="px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  deletingAy ||
                  deleteAyStats.studentCount > 0 ||
                  (deleteAyStats.classCount > 0 && !deleteAyWithClasses)
                }
                onClick={handleConfirmDeleteAy}
                className="px-3.5 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deletingAy ? 'Menghapus...' : 'Ya, Hapus Tahun Ajaran'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Kelas */}
      {deleteClassTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-class-title"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="delete-class-title" className="text-base font-bold text-slate-900">
                    Hapus Kelas {deleteClassTarget.name}?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tingkat {deleteClassTarget.grade_level} · {formatAcademicYearLabel(deleteClassTarget.academic_year_name || '')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog hapus kelas"
                onClick={() => setDeleteClassTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
              {(deleteClassTarget.student_count ?? 0) > 0 ? (
                <>
                  <p className="text-amber-800 font-medium">
                    Kelas ini masih memiliki <strong>{deleteClassTarget.student_count} siswa aktif</strong>. Jika dihapus,
                    siswa tersebut akan dilepas dari kelas ini.
                  </p>
                  <label className="flex items-start gap-2 pt-1 cursor-pointer text-slate-800 font-medium">
                    <input
                      type="checkbox"
                      checked={confirmForceDeleteClass}
                      onChange={(e) => setConfirmForceDeleteClass(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>Saya memahami risikonya dan ingin tetap menghapus kelas ini</span>
                  </label>
                </>
              ) : (
                <p>Kelas ini kosong (0 siswa) dan akan dihapus permanen dari daftar kelas.</p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteClassTarget(null)}
                className="px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingClass || ((deleteClassTarget.student_count ?? 0) > 0 && !confirmForceDeleteClass)}
                onClick={handleConfirmDeleteClass}
                className="px-3.5 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deletingClass ? 'Menghapus...' : 'Ya, Hapus Kelas'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
