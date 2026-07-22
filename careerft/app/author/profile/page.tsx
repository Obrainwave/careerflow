'use client';

import React, { useState, useEffect } from 'react';
import { User, Camera, Plus, Trash2, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { authorPortalApi } from '@/lib/api';
import { getImageUrl } from '@/lib/util';
import toast from 'react-hot-toast';

export default function AuthorProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    title: '',
    specialty: '',
    about: '',
    social_media: [
      { platform: 'LinkedIn', url: '' },
      { platform: 'Twitter', url: '' }
    ] as { platform: string; url: string }[]
  });

  const PLATFORMS = ['Facebook', 'Twitter', 'Instagram', 'LinkedIn', 'Reddit', 'Quora', 'Medium', 'Tiktok', 'Pinterest'];

  const [completeness, setCompleteness] = useState(0);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await authorPortalApi.getProfile();
        if (res && res.data) {
          const author = res.data;
          setFormData({
            name: author.user?.name || '',
            title: author.title || '',
            specialty: author.specialty || '',
            about: author.about || '',
            social_media: Array.isArray(author.social_media) && author.social_media.length >= 2
              ? author.social_media
              : [
                { platform: 'LinkedIn', url: '' },
                { platform: 'Twitter', url: '' }
              ]
          });
          if (author.avatar) {
            setAvatarPreview(getImageUrl(author.avatar));
          }
          calculateCompleteness(author);
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  const calculateCompleteness = (author: any) => {
    let score = 0;
    if (author.user?.name) score += 20;
    if (author.title) score += 20;
    if (author.specialty) score += 20;
    if (author.about) score += 20;
    if (Array.isArray(author.social_media) && author.social_media.length >= 2) score += 20;
    setCompleteness(score);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSocialChange = (index: number, field: 'platform' | 'url', value: string) => {
    const updated = [...formData.social_media];
    updated[index][field] = value;
    setFormData({ ...formData, social_media: updated });
  };

  const addSocialLink = () => {
    setFormData({ ...formData, social_media: [...formData.social_media, { platform: 'LinkedIn', url: '' }] });
  };

  const removeSocialLink = (index: number) => {
    if (formData.social_media.length <= 2) {
      alert('Minimum 2 social media profiles required.');
      return;
    }
    const updated = [...formData.social_media];
    updated.splice(index, 1);
    setFormData({ ...formData, social_media: updated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const payload = new FormData();
    payload.append('name', formData.name);
    payload.append('title', formData.title);
    payload.append('specialty', formData.specialty);
    payload.append('about', formData.about);

    formData.social_media.forEach((link, idx) => {
      payload.append(`social_media[${idx}][platform]`, link.platform);
      payload.append(`social_media[${idx}][url]`, link.url);
    });

    if (avatarFile) {
      payload.append('avatar', avatarFile);
    }

    try {
      const res = await authorPortalApi.updateProfile(payload);
      if (res && res.data) {
        toast.success('Author profile updated successfully!');
        calculateCompleteness(res.data);
        window.dispatchEvent(new CustomEvent('author-profile-updated', { detail: res.data }));
      } else {
        toast.error(res?.error || 'Failed to update profile.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Profile update failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-medium">
        Loading author profile details...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* Page Title & Completeness Bar */}
      <div className="bg-[#FFFFFF] rounded-[24px] p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#061276]">Author Profile Settings</h1>
          <p className="text-xs text-slate-500 mt-1">Manage your public bio, specialty, avatar, and social presence.</p>
        </div>

        <div className="w-full md:w-64 bg-[#F8FAFC] p-3 rounded-2xl border border-slate-100">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
            <span className="text-slate-700">Profile Completeness</span>
            <span className={completeness === 100 ? 'text-emerald-600' : 'text-amber-600'}>{completeness}%</span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${completeness === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${completeness}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="bg-white rounded-[24px] p-6 md:p-8 border border-slate-200/80 shadow-sm space-y-6">

        {/* Avatar Upload */}
        <div className="flex items-center gap-6 pb-6 border-b border-slate-100">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-slate-100 border-2 border-slate-200 flex items-center justify-center overflow-hidden shadow-sm">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar Preview" className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8 text-slate-400" />
              )}
            </div>
            <label className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#061276] text-white flex items-center justify-center cursor-pointer shadow-md hover:bg-blue-800 transition-colors">
              <Camera className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Author Photo</h3>
            <p className="text-xs text-slate-500 mt-0.5">JPG, WEBP or PNG. Max size 2MB.</p>
          </div>
        </div>

        {/* Display Name & Title */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Public Display Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Author Title / Role
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Senior Tech Columnist"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>
        </div>

        {/* Specialty */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Specialty / Core Expertise
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Software Architecture & AI Trends"
            value={formData.specialty}
            onChange={e => setFormData({ ...formData, specialty: e.target.value })}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
          />
        </div>

        {/* About / Bio */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Author Biography (About)
          </label>
          <textarea
            rows={4}
            required
            placeholder="Write a concise public biography displayed on your article pages..."
            value={formData.about}
            onChange={e => setFormData({ ...formData, about: e.target.value })}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
          />
        </div>

        {/* Social Media Links */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Social Media Links (Min 2 required)
            </label>
            <button
              type="button"
              onClick={addSocialLink}
              className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {formData.social_media.map((link, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={link.platform}
                  onChange={(e) => handleSocialChange(idx, 'platform', e.target.value)}
                  className="w-1/3 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                >
                  {PLATFORMS.map(platform => (
                    <option key={platform} value={platform}>{platform}</option>
                  ))}
                </select>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={link.url}
                  onChange={e => handleSocialChange(idx, 'url', e.target.value)}
                  className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                />
                {formData.social_media.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeSocialLink(idx)}
                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#061276] hover:bg-[#081896] text-white font-extrabold text-sm px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
