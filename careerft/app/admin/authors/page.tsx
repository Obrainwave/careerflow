'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { Edit2, Trash2, Plus, X, Users, Loader2, CheckCircle2, AlertCircle, MailCheck, UserCheck, Ban, Play } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AuthorsPage() {
  const [authors, setAuthors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Drawer & Modals
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState<any>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [authorToDelete, setAuthorToDelete] = useState<any>(null);

  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [authorToApprove, setAuthorToApprove] = useState<any>(null);

  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [authorToVerify, setAuthorToVerify] = useState<any>(null);

  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [authorToSuspend, setAuthorToSuspend] = useState<any>(null);

  const [isUnsuspendModalOpen, setIsUnsuspendModalOpen] = useState(false);
  const [authorToUnsuspend, setAuthorToUnsuspend] = useState<any>(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSuspending, setIsSuspending] = useState(false);
  const [isUnsuspending, setIsUnsuspending] = useState(false);

  const [formLoading, setFormLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    name: '',
    email: '',
    password: '',
    specialty: '',
    website: '',
    about: '',
    avatar: null as File | string | null,
    social_media: [] as { platform: string; url: string }[]
  });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const PLATFORMS = ['Facebook', 'Twitter', 'Instagram', 'LinkedIn', 'Reddit', 'Quora', 'Medium', 'Tiktok', 'Pinterest'];

  const fetchAuthors = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAuthors();
      setAuthors(res.data?.data || res.data || res || []);
    } catch (error) {
      toast.error('Failed to fetch authors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuthors();
  }, []);

  // Drawer Animation Logic
  useEffect(() => {
    if (isDrawerOpen) {
      setShouldRender(true);
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isDrawerOpen]);

  const handleOpenDrawer = (author: any = null) => {
    if (author) {
      setEditingAuthor(author);
      setFormData({
        title: author.title || '',
        name: author.name || '',
        email: author.user?.email || '',
        password: '', // We don't populate password for editing
        specialty: author.specialty || '',
        website: author.website || '',
        about: author.about || '',
        avatar: author.avatar || null,
        social_media: Array.isArray(author.social_media) ? author.social_media : []
      });
      setAvatarPreview(author.avatar || null);
    } else {
      setEditingAuthor(null);
      setFormData({
        title: '',
        name: '',
        email: '',
        password: '',
        specialty: '',
        website: '',
        about: '',
        avatar: null,
        social_media: []
      });
      setAvatarPreview(null);
    }
    setSuccessMsg('');
    setErrorMsg('');
    setIsDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.about.length < 100 || formData.about.length > 200) {
      setErrorMsg('About section must be between 100 and 200 characters.');
      return;
    }

    setFormLoading(true);
    setErrorMsg('');

    try {
      if (editingAuthor) {
        await adminApi.updateAuthor(editingAuthor.id, formData);
        setSuccessMsg('Author updated successfully');
      } else {
        await adminApi.createAuthor(formData);
        setSuccessMsg('Author created successfully');
      }
      fetchAuthors();
      setTimeout(() => setIsDrawerOpen(false), 1500);
    } catch (error: any) {
      setErrorMsg(error.message || 'Failed to save author');
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!authorToDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteAuthor(authorToDelete.id);
      toast.success('Author deleted successfully');
      setIsDeleteModalOpen(false);
      fetchAuthors();
    } catch (error) {
      toast.error('Failed to delete author');
    } finally {
      setIsDeleting(false);
    }
  };

  const addSocialMedia = () => {
    setFormData({
      ...formData,
      social_media: [...formData.social_media, { platform: 'LinkedIn', url: '' }]
    });
  };

  const updateSocialMedia = (index: number, field: 'platform' | 'url', value: string) => {
    const updated = [...formData.social_media];
    updated[index][field] = value;
    setFormData({ ...formData, social_media: updated });
  };

  const removeSocialMedia = (index: number) => {
    const updated = [...formData.social_media];
    updated.splice(index, 1);
    setFormData({ ...formData, social_media: updated });
  };

  const confirmApprove = async () => {
    if (!authorToApprove) return;
    setIsApproving(true);
    try {
      await adminApi.approveAuthor(authorToApprove.id);
      toast.success('Author approved successfully!');
      setIsApproveModalOpen(false);
      fetchAuthors();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve author');
    } finally {
      setIsApproving(false);
    }
  };

  const confirmVerifyEmail = async () => {
    if (!authorToVerify) return;
    setIsVerifying(true);
    try {
      await adminApi.verifyAuthorEmail(authorToVerify.id);
      toast.success('Author email verified successfully!');
      setIsVerifyModalOpen(false);
      fetchAuthors();
    } catch (err: any) {
      toast.error(err?.message || err?.error || 'Failed to verify email');
    } finally {
      setIsVerifying(false);
    }
  };

  const confirmSuspend = async () => {
    if (!authorToSuspend) return;
    setIsSuspending(true);
    try {
      await adminApi.suspendAuthor(authorToSuspend.id);
      toast.success('Author suspended successfully!');
      setIsSuspendModalOpen(false);
      fetchAuthors();
    } catch (err: any) {
      toast.error(err?.message || err?.error || 'Failed to suspend author');
    } finally {
      setIsSuspending(false);
    }
  };

  const confirmUnsuspend = async () => {
    if (!authorToUnsuspend) return;
    setIsUnsuspending(true);
    try {
      await adminApi.unsuspendAuthor(authorToUnsuspend.id);
      toast.success('Author unsuspended successfully!');
      setIsUnsuspendModalOpen(false);
      fetchAuthors();
    } catch (err: any) {
      toast.error(err?.message || err?.error || 'Failed to unsuspend author');
    } finally {
      setIsUnsuspending(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Authors</h1>
          <p className="text-sm mt-1 text-slate-500">
            Manage author profiles, review pending registrations, and verify author emails manually.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleOpenDrawer()}
            className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
          >
            <Plus size={18} />
            <span>Add Author</span>
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Name</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Title & Status</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Specialty</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Wallet Balance</th>
                <th className="px-8 py-5 text-right text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <Loader2 size={32} className="animate-spin mx-auto mb-4 text-blue-600" />
                    <span className="text-sm font-medium text-slate-400">Fetching authors...</span>
                  </td>
                </tr>
              ) : authors.length === 0 ? (
                <tr className="border-y border-gray-200">
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <Users size={24} className="text-slate-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">No authors found</h3>
                    <p className="text-xs mt-1 text-slate-500">Add an author to assign to your blog posts.</p>
                  </td>
                </tr>
              ) : authors.map((author) => (
                <tr key={author.id} className="group hover:bg-slate-100 transition-colors">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      {author.avatar ? (
                        <img src={author.avatar} alt={author.name} className="w-10 h-10 rounded-xl object-cover shadow-sm border border-gray-100" />
                      ) : (
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm bg-slate-50 text-slate-500 border border-gray-100 font-black uppercase">
                          {author.name?.[0] || 'A'}
                        </div>
                      )}
                      <div>
                        <span className="text-sm font-bold block text-slate-900">{author.name}</span>
                        {author.user?.email && (
                          <span className="text-[11px] font-medium text-slate-400 block">{author.user.email}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="text-sm font-bold text-slate-700 block">{author.title || '-'}</span>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full inline-block ${author.is_approved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {author.is_approved ? 'Approved' : 'Pending Approval'}
                      </span>
                      {author.user && (
                        <>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full inline-block ${author.user.email_verified_at ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'}`}>
                            {author.user.email_verified_at ? 'Email Verified' : 'Email Unverified'}
                          </span>
                          {author.user.suspended_at && (
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full inline-block bg-red-100 text-red-800">
                              Suspended
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="text-sm font-medium text-slate-600">{author.specialty || '-'}</span>
                  </td>
                  <td className="px-6 py-5">
                    <span className="text-sm font-extrabold text-emerald-600">
                      ${Number(author.wallet?.balance || 0).toFixed(2)}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {author.user && !author.user.email_verified_at && (
                        <button
                          onClick={() => {
                            setAuthorToVerify(author);
                            setIsVerifyModalOpen(true);
                          }}
                          className="p-2.5 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all shadow-sm flex items-center justify-center"
                          title="Verify author email"
                        >
                          <MailCheck size={16} />
                        </button>
                      )}
                      {!author.is_approved && (
                        <button
                          onClick={() => {
                            setAuthorToApprove(author);
                            setIsApproveModalOpen(true);
                          }}
                          className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all shadow-sm flex items-center justify-center"
                          title="Approve author account"
                        >
                          <UserCheck size={16} />
                        </button>
                      )}
                      {author.user && author.user.email_verified_at && author.is_approved && !author.user.suspended_at && (
                        <button
                          onClick={() => {
                            setAuthorToSuspend(author);
                            setIsSuspendModalOpen(true);
                          }}
                          className="p-2.5 rounded-xl bg-orange-50 text-orange-600 hover:bg-orange-600 hover:text-white transition-all shadow-sm flex items-center justify-center"
                          title="Suspend author account"
                        >
                          <Ban size={16} />
                        </button>
                      )}
                      {author.user && author.user.suspended_at && (
                        <button
                          onClick={() => {
                            setAuthorToUnsuspend(author);
                            setIsUnsuspendModalOpen(true);
                          }}
                          className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-600 hover:text-white transition-all shadow-sm flex items-center justify-center"
                          title="Unsuspend author account"
                        >
                          <Play size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => handleOpenDrawer(author)}
                        className="p-2.5 rounded-xl hover:bg-white hover:shadow-md hover:text-blue-600 transition-all text-slate-400"
                        title="Edit author"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => {
                          setAuthorToDelete(author);
                          setIsDeleteModalOpen(true);
                        }}
                        className="p-2.5 rounded-xl hover:bg-red-50 hover:text-red-500 transition-all text-slate-400"
                        title="Delete author"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </div>

      {/* Slide-over Drawer */}
      {shouldRender && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div
            className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
            onClick={() => setIsDrawerOpen(false)}
          />

          <div
            className={`relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
          >
            <div className="px-8 py-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black tracking-tight text-slate-900">
                  {editingAuthor ? 'Edit Author' : 'Create Author'}
                </h2>
                <p className="text-sm mt-1 text-slate-500">
                  Enter details for the author profile.
                </p>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="p-3 rounded-2xl hover:bg-slate-100 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
              {successMsg && (
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <CheckCircle2 size={20} />
                  <span className="text-sm font-bold">{successMsg}</span>
                </div>
              )}
              {errorMsg && (
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 text-red-700 border border-red-100">
                  <AlertCircle size={20} />
                  <span className="text-sm font-bold">{errorMsg}</span>
                </div>
              )}

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="John Doe"
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Email {!editingAuthor && <span className="text-red-500">*</span>}</label>
                  <input
                    type="email"
                    required={!editingAuthor}
                    disabled={!!editingAuthor}
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="john@example.com"
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900 disabled:opacity-50"
                  />
                </div>

                {!editingAuthor && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Password <span className="text-red-500">*</span></label>
                    <input
                      type="password"
                      required
                      value={formData.password}
                      onChange={e => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Min 8 characters"
                      className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Title</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Senior Editor"
                      className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Specialty</label>
                    <input
                      type="text"
                      value={formData.specialty}
                      onChange={e => setFormData({ ...formData, specialty: e.target.value })}
                      placeholder="Tech & Career"
                      className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Avatar</label>
                  <div className="flex items-center gap-4">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar Preview" className="w-16 h-16 rounded-2xl object-cover shadow-sm border border-gray-100" />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 border border-gray-100 border-dashed">
                        <Users size={24} />
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setFormData({ ...formData, avatar: file });
                          setAvatarPreview(URL.createObjectURL(file));
                        }
                      }}
                      className="flex-1 h-12 file:h-full file:px-5 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-600 file:font-bold file:text-xs file:uppercase file:tracking-widest file:cursor-pointer hover:file:bg-blue-100 px-0 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-500 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Website URL</label>
                  <input
                    type="text"
                    value={formData.website}
                    onChange={e => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://johndoe.com"
                    className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 bg-slate-50 text-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">
                    <span>About <span className="text-red-500">*</span></span>
                    <span className="text-slate-400">({formData.about.length} / 200) min 100</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={formData.about}
                    onChange={e => setFormData({ ...formData, about: e.target.value })}
                    placeholder="A short biography (100 - 200 characters)"
                    className="w-full p-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm transition-all focus:border-blue-100 resize-none bg-slate-50 text-slate-900"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-900">Social Media (Dynamic)</label>
                    <button
                      type="button"
                      onClick={addSocialMedia}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      + Add Link
                    </button>
                  </div>
                  {formData.social_media.map((social, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <select
                        value={social.platform}
                        onChange={(e) => updateSocialMedia(index, 'platform', e.target.value)}
                        className="flex-1 h-10 px-3 rounded-lg border-2 border-transparent outline-none font-bold text-sm focus:border-blue-100 bg-slate-50"
                      >
                        {PLATFORMS.map(platform => (
                          <option key={platform} value={platform}>{platform}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="URL"
                        value={social.url}
                        onChange={(e) => updateSocialMedia(index, 'url', e.target.value)}
                        className="flex-[2] h-10 px-3 rounded-lg border-2 border-transparent outline-none font-bold text-sm focus:border-blue-100 bg-slate-50"
                      />
                      <button
                        type="button"
                        onClick={() => removeSocialMedia(index)}
                        className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            <div className="p-8 border-t border-gray-100 flex gap-4">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="flex-1 h-10 rounded-xl font-bold text-sm transition-all hover:bg-slate-100 text-slate-900"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={formLoading}
                className="flex-[2] h-10 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:scale-100"
              >
                {formLoading ? <Loader2 size={20} className="animate-spin" /> : editingAuthor ? 'Update Author' : 'Create Author'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-primary mb-2">Delete Author?</h3>
            <p className="text-sm text-center text-slate-500 font-medium mb-8">
              Are you sure you want to delete <span className="font-bold text-slate-800">{authorToDelete?.name}</span>? This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-900 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeleting ? <Loader2 size={16} className="animate-spin" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {isApproveModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsApproveModalOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserCheck size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-primary mb-2">Approve Author?</h3>
            <p className="text-sm text-center text-slate-500 font-medium mb-8">
              Are you sure you want to approve <span className="font-bold text-slate-800">{authorToApprove?.name}</span>? This will grant them access to author features.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setIsApproveModalOpen(false)}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-900 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmApprove}
                disabled={isApproving}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isApproving ? <Loader2 size={16} className="animate-spin" /> : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verify Email Modal */}
      {isVerifyModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsVerifyModalOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <MailCheck size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-primary mb-2">Verify Author Email?</h3>
            <p className="text-sm text-center text-slate-500 font-medium mb-8">
              Are you sure you want to manually verify the email for <span className="font-bold text-slate-800">{authorToVerify?.name}</span> ({authorToVerify?.user?.email})?
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-900 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmVerifyEmail}
                disabled={isVerifying}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isVerifying ? <Loader2 size={16} className="animate-spin" /> : 'Verify'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend Modal */}
      {isSuspendModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsSuspendModalOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Ban size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-primary mb-2">Suspend Author?</h3>
            <p className="text-sm text-center text-slate-500 font-medium mb-8">
              Are you sure you want to suspend <span className="font-bold text-slate-800">{authorToSuspend?.name}</span>? They will no longer be able to log in or access author features.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setIsSuspendModalOpen(false)}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-900 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmSuspend}
                disabled={isSuspending}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSuspending ? <Loader2 size={16} className="animate-spin" /> : 'Suspend'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsuspend Modal */}
      {isUnsuspendModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsUnsuspendModalOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-slate-50 text-slate-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Play size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-primary mb-2">Unsuspend Author?</h3>
            <p className="text-sm text-center text-slate-500 font-medium mb-8">
              Are you sure you want to unsuspend <span className="font-bold text-slate-800">{authorToUnsuspend?.name}</span>? Their access will be restored immediately.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setIsUnsuspendModalOpen(false)}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-900 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmUnsuspend}
                disabled={isUnsuspending}
                className="flex-1 h-10 rounded-xl font-bold text-sm bg-slate-800 hover:bg-slate-900 text-white shadow-lg shadow-slate-800/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isUnsuspending ? <Loader2 size={16} className="animate-spin" /> : 'Unsuspend'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
