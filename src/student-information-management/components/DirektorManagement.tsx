import { useState, useMemo, useEffect } from 'react';
import { useSimAuth } from '../contexts/SimAuthContext';
import { Direktor } from '../types/direktor';
import { regions, districtsData } from '../data/uzbekistan-regions';
import { getSimRoleTheme } from '../theme';
import { SimPageHeader } from './SimPageHeader';
import { SimEmptyState } from './SimEmptyState';
import { SimModal } from './SimModal';
import { SimFormField, simBaseInputClass } from './SimFormField';
import { simSelect, simBtnPrimary, simBtnSecondary } from '../sim-ui';
import { UserPlus, Edit2, Trash2, UserCog, Eye, EyeOff, Download, Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { buildDirektorEmail, generatePassword } from '../utils/direktor-credentials';
import * as XLSX from 'xlsx';

export function DirektorManagement() {
  const {
    direktorlar,
    addDirektor,
    updateDirektor,
    deleteDirektor,
    blockDirektor,
    unblockDirektor,
    getDirektorCredentialsForExport,
  } = useSimAuth();
  const theme = getSimRoleTheme('admin');
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    schoolName: '',
    phone: '',
    region: '',
    districtOrCity: '',
  });

  const availableDistricts = useMemo(() => {
    if (!selectedRegionId) return [];
    return districtsData[selectedRegionId] || [];
  }, [selectedRegionId]);

  const pageSize = 10;
  const pageCount = Math.ceil(direktorlar.length / pageSize);
  const visibleDirektorlar = useMemo(
    () => direktorlar.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [currentPage, direktorlar],
  );

  useEffect(() => {
    setCurrentPage(page => Math.min(page, Math.max(pageCount, 1)));
  }, [pageCount]);

  useEffect(() => {
    if (editingId) return;

    const email = buildDirektorEmail(
      formData.region,
      formData.districtOrCity,
      formData.schoolName,
    );

    setFormData(prev => {
      if (prev.email === email) return prev;
      return { ...prev, email };
    });
  }, [formData.region, formData.districtOrCity, formData.schoolName, editingId]);

  const openAddForm = () => {
    setEditingId(null);
    setSelectedRegionId(null);
    setFormData({
      fullName: '',
      email: '',
      password: generatePassword(),
      schoolName: '',
      phone: '',
      region: '',
      districtOrCity: '',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      fullName: '',
      email: '',
      password: '',
      schoolName: '',
      phone: '',
      region: '',
      districtOrCity: '',
    });
    setSelectedRegionId(null);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingId) {
      const existingDirektor = direktorlar.find(d => d.id === editingId);
      await updateDirektor(editingId, {
        ...formData,
        id: editingId,
        createdAt: existingDirektor?.createdAt || new Date().toISOString(),
      });
      resetForm();
      return;
    }

    const newDirektor: Direktor = {
      id: Date.now().toString(),
      ...formData,
      createdAt: new Date().toISOString(),
    };
    await addDirektor(newDirektor);
    resetForm();
  };

  const handleEdit = (direktor: Direktor) => {
    const region = regions.find(r => r.name === direktor.region);
    setFormData({
      fullName: direktor.fullName,
      email: direktor.email,
      password: direktor.password,
      schoolName: direktor.schoolName,
      phone: direktor.phone,
      region: direktor.region,
      districtOrCity: direktor.districtOrCity,
    });
    setSelectedRegionId(region?.id || null);
    setEditingId(direktor.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Direktorni o\'chirishni xohlaysizmi?')) {
      deleteDirektor(id);
      toast.success('Direktor o\'chirildi');
    }
  };

  const handleBlock = async (direktor: Direktor) => {
    try {
      if (direktor.isBlocked) {
        await unblockDirektor(direktor.id);
        toast.success('Direktor bloki ochildi');
      } else {
        if (!confirm('Direktorni bloklashni xohlaysizmi?')) return;
        await blockDirektor(direktor.id);
        toast.success('Direktor bloklandi');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Amalni bajarishda xatolik');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const regionId = parseInt(e.target.value);
    const region = regions.find(r => r.id === regionId);
    setSelectedRegionId(regionId);
    setFormData(prev => ({
      ...prev,
      region: region?.name || '',
      districtOrCity: ''
    }));
  };

  const exportToExcel = async () => {
    if (direktorlar.length === 0) {
      toast.error("Eksport qilish uchun direktorlar mavjud emas");
      return;
    }

    setIsExporting(true);
    try {
      const credentialList = await getDirektorCredentialsForExport();
      const data = credentialList.map(direktor => ({
        'Viloyat': direktor.region,
        'Tuman/Shahar': direktor.districtOrCity,
        'Maktab raqami': direktor.schoolName,
        'F.I.Sh': direktor.fullName,
        'Email': direktor.email,
        'Parol': direktor.password,
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Direktorlar');
      XLSX.writeFile(wb, 'direktorlar.xlsx');
      toast.success('Excel fayl yuklab olindi');
      if (credentialList.some(direktor => !direktor.password)) {
        toast.warning('Avval qo‘shilgan ayrim direktorlarning paroli mavjud emas va Excel’da bo‘sh qoladi');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Excel faylni yuklashda xatolik');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SimPageHeader
        title="Direktorlar boshqaruvi"
        subtitle="Maktab direktorlarini qo'shish va tahrirlash"
        role="admin"
        count={direktorlar.length}
        countLabel="ta direktor"
        actions={
          <>
            <button
              onClick={exportToExcel}
              disabled={isExporting}
              className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-white border border-gray-300 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-60"
            >
              <Download className="w-5 h-5 !text-gray-600" />
              {isExporting ? 'Excel tayyorlanmoqda...' : 'Excel yuklab olish'}
            </button>
            <button
              onClick={openAddForm}
              className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold shadow-sm hover:bg-blue-700"
            >
              <UserPlus className="w-5 h-5 !text-gray-600" />
              Direktor qo&apos;shish
            </button>
          </>
        }
      />

      {showForm && (
        <SimModal
          title={editingId ? 'Direktorni tahrirlash' : "Direktor qo'shish"}
          onClose={resetForm}
          maxWidth="max-w-3xl"
          footer={
            <>
              <button
                type="button"
                onClick={resetForm}
                className={`${simBtnSecondary} !text-gray-600 !p-2`}
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                form="direktor-form"
                className={`${simBtnPrimary} bg-gradient-to-r !text-gray-600 ${theme.gradient} ${theme.gradientHover} !p-2`}
              >
                {editingId ? 'Yangilash' : "Qo'shish"}
              </button>
            </>
          }
        >
          <form id="direktor-form" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SimFormField label="F.I.Sh" required className="md:col-span-2">
                <input
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleChange}
                  className={`${simBaseInputClass} !pl-4 !text-gray-600 !placeholder-gray-600`}
                  placeholder="Ismi, Familiya va Sharifini kiriting"
                  required
                />
              </SimFormField>

              <SimFormField label="Viloyat" required>
                <select
                  value={selectedRegionId || ''}
                  onChange={handleRegionChange}
                  className={`${simSelect} !pl-4 !text-gray-600 !placeholder-gray-600`}
                  required
                >
                  <option value="">Viloyatni tanlang</option>
                  {regions.map(region => (
                    <option key={region.id} value={region.id} >{region.name}</option>
                  ))}
                </select>
              </SimFormField>

              <SimFormField label="Tuman/Shahar" required>
                <select
                  name="districtOrCity"
                  value={formData.districtOrCity}
                  onChange={handleChange}
                  className={`${simSelect} !pl-4 !text-gray-600 !placeholder-gray-600`}
                  required
                  disabled={!selectedRegionId}
                >
                  <option value="">
                    {selectedRegionId ? 'Tuman/Shaharni tanlang' : 'Avval viloyatni tanlang'}
                  </option>
                  {availableDistricts.map((district, i) => (
                    <option key={`${district}-${i}`} value={district}>{district}</option>
                  ))}
                </select>
              </SimFormField>

              <SimFormField label="Maktab raqami" required>
                <input
                  name="schoolName"
                  type="text"
                  inputMode="numeric"
                  value={formData.schoolName}
                  onChange={handleChange}
                  className={`${simBaseInputClass} !pl-4 !text-gray-600 !placeholder-gray-600`}
                  placeholder="Masalan: 12"
                  required
                />
              </SimFormField>

              <SimFormField label="Telefon" required>
                <input
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  className={`${simBaseInputClass} !pl-4 !text-gray-600 !placeholder-gray-600`}
                  placeholder="+998 90 123 45 67"
                  required
                />
              </SimFormField>

              <SimFormField
                label="Email"
                required
                hint={!editingId ? "Viloyat, tuman va maktab raqamidan avtomatik yaratiladi" : undefined}
              >
                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`${simBaseInputClass} !pl-4 !text-gray-600 !placeholder-gray-600 ${!editingId ? 'bg-gray-50 text-gray-600' : ''}`}
                  placeholder="email@gmail.com"
                  readOnly={!editingId}
                  required
                />
              </SimFormField>

              <SimFormField
                label="Parol"
                required
                hint={!editingId ? "Avtomatik yaratilgan parol" : undefined}
              >
                <div className="relative">
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleChange}
                    className={`${simBaseInputClass} !pl-4 !text-gray-600 !placeholder-gray-600 pr-12 ${!editingId ? 'bg-gray-50 text-gray-600' : ''}`}
                    readOnly={!editingId}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 !p-1"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5 !text-gray-600" /> : <Eye className="w-5 h-5 !text-gray-600" />}
                  </button>
                </div>
              </SimFormField>
            </div>
          </form>
        </SimModal>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-indigo-50/50 to-white">
          <p className="text-sm font-semibold text-gray-600">
            Ro&apos;yxatdagi barcha direktorlar va ularning maktab ma&apos;lumotlari
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1300px] table-fixed">
            <colgroup>
              <col className="w-[17%]" />
              <col className="w-[18%]" />
              <col className="w-[8%]" />
              <col className="w-[12%]" />
              <col className="w-[14%]" />
              <col className="w-[14%]" />
              <col className="w-[17%]" />
            </colgroup>
            <thead>
              <tr className="border-b-2 border-gray-200 bg-gray-50">
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">F.I.Sh</th>
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">Email</th>
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">Maktab</th>
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">Viloyat</th>
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">Tuman/Shahar</th>
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">Telefon</th>
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">Holat</th>
                <th className="text-left py-4 px-6 font-bold text-gray-800 text-base whitespace-nowrap">Amallar</th>
              </tr>
            </thead>
            <tbody>
                {direktorlar.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <SimEmptyState
                      icon={UserCog}
                      title="Direktorlar yo'q"
                      description="Yangi direktor qo'shish uchun yuqoridagi tugmani bosing"
                    />
                  </td>
                </tr>
              ) : (
                visibleDirektorlar.map((direktor, i) => (
                  <tr
                    key={direktor.id || direktor.email || `direktor-${i}`}
                    className="border-b border-gray-100 hover:bg-indigo-50/40 transition-all"
                  >
                    <td className="py-4 px-6 font-semibold text-gray-900 text-base break-words">{direktor.fullName}</td>
                    <td className="py-4 px-6 text-gray-700 text-base break-all">{direktor.email}</td>
                    <td className="py-4 px-6 text-gray-700 text-base break-words">{direktor.schoolName}</td>
                    <td className="py-4 px-6 text-gray-700 text-base break-words">{direktor.region}</td>
                    <td className="py-4 px-6 text-gray-700 text-base break-words">{direktor.districtOrCity}</td>
                    <td className="py-4 px-6 text-gray-700 text-base break-words">{direktor.phone}</td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${direktor.isBlocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {direktor.isBlocked ? 'Bloklangan' : 'Faol'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          onClick={() => handleEdit(direktor)}
                          className="inline-flex items-center gap-1 min-h-[44px] px-2 rounded-xl text-sm font-semibold text-indigo-600 hover:bg-indigo-50 border border-indigo-100 transition-all !text-gray-600"
                        >
                          <Edit2 className="w-5 h-5" />
                          Tahrirlash
                        </button>
                        <button
                          onClick={() => handleBlock(direktor)}
                          className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border transition-all ${
                            direktor.isBlocked
                              ? 'text-green-600 hover:bg-green-50 border-green-100'
                              : 'text-orange-600 hover:bg-orange-50 border-orange-100'
                          }`}
                          aria-label={direktor.isBlocked ? 'Blokni ochish' : 'Bloklash'}
                        >
                          {direktor.isBlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                        </button>
                        <button
                          onClick={() => handleDelete(direktor.id)}
                          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-red-600 hover:bg-red-50 border border-red-100 transition-all !text-gray-600"
                          aria-label="O'chirish"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {direktorlar.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-6 py-4">
            <p className="text-sm text-gray-600">
              {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, direktorlar.length)} / {direktorlar.length} ta direktor
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage(page => Math.max(page - 1, 1))}
                disabled={currentPage === 1}
                className="rounded-lg border !border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Oldingi
              </button>
              <span className="text-sm text-gray-600">
                {currentPage} / {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage(page => Math.min(page + 1, pageCount))}
                disabled={currentPage === pageCount}
                className="rounded-lg border !border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Keyingi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}