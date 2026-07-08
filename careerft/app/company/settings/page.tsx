'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building,
  Globe,
  MapPin,
  Mail,
  Phone,
  User,
  Image as ImageIcon,
  DollarSign,
  MessageSquare,
  Bell,
  Save,
  Loader2,
  Sparkles,
  Settings,
  Upload,
  Key,
  Trash,
  Copy
} from 'lucide-react';
import toast from 'react-hot-toast';
import { employerApi } from '@/lib/api';
import { getImageUrl, isNairaAllowed } from '@/lib/util';
import RichEditor from '@/app/components/shared/RichEditor';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'api-keys'>('profile');

  // API Key state
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [generatingKey, setGeneratingKey] = useState(false);
  const [keyToRevoke, setKeyToRevoke] = useState<number | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    website: '',
    logo: '',
    contact_person: '',
    contact_phone: '',
    contact_email: '',
    address: '',
    description: '',

    // User Settings
    currency: 'USD',
    receive_chats: true,
    receive_updates: true,
    show_image_in_comments: true,
    weekly_blog_updates_alert: true,
  });

  // Local File Upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');

  useEffect(() => {
    loadSettingsProfile();
  }, []);

  useEffect(() => {
    if (activeTab === 'api-keys') {
      loadApiKeys();
    }
  }, [activeTab]);

  const loadApiKeys = async () => {
    setLoadingKeys(true);
    try {
      const data = await employerApi.getApiKeys();
      setApiKeys(data.keys || []);
    } catch (err) {
      toast.error('Failed to load API Keys');
    } finally {
      setLoadingKeys(false);
    }
  };

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setGeneratingKey(true);
    try {
      const res = await employerApi.createApiKey({ name: newKeyName.trim() });
      if (res.token) {
        setGeneratedKey(res.token);
        setNewKeyName('');
        toast.success('API Key generated successfully.');
        loadApiKeys();
      }
    } catch (err) {
      toast.error('Failed to generate API Key');
    } finally {
      setGeneratingKey(false);
    }
  };

  const handleRevokeKey = async () => {
    if (keyToRevoke === null) return;
    setIsRevoking(true);
    try {
      await employerApi.revokeApiKey(keyToRevoke);
      toast.success('API Key revoked.');
      setKeyToRevoke(null);
      loadApiKeys();
    } catch (err) {
      toast.error('Failed to revoke API Key');
    } finally {
      setIsRevoking(false);
    }
  };

  const loadSettingsProfile = async () => {
    setLoading(true);
    try {
      const data = await employerApi.getCompanyProfile();
      if (data) {
        setFormData({
          name: data.company?.name || '',
          website: data.company?.website || '',
          logo: data.company?.logo || '',
          contact_person: data.company?.contact_person || '',
          contact_phone: data.company?.contact_phone || '',
          contact_email: data.company?.contact_email || '',
          address: data.company?.address || '',
          description: data.company?.description || '',

          // User Settings
          currency: data.settings?.currency || 'NGN',
          receive_chats: data.settings?.receive_chats !== false,
          receive_updates: data.settings?.receive_updates !== false,
          show_image_in_comments: data.settings?.preferences?.show_image_in_comments !== false,
          weekly_blog_updates_alert: data.settings?.preferences?.weekly_blog_updates_alert !== false,
        });
      }
    } catch (err) {
      console.error('Failed to load company profile settings:', err);
      toast.error('Failed to load company profile settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleToggleChange = (field: 'receive_chats' | 'receive_updates' | 'show_image_in_comments' | 'weekly_blog_updates_alert') => {
    setFormData(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  // Process file upload from computer
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);

      // Create local URL for immediate preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const dataPayload = new FormData();
      dataPayload.append('name', formData.name);
      dataPayload.append('website', formData.website || '');
      dataPayload.append('logo', formData.logo || '');
      dataPayload.append('contact_person', formData.contact_person || '');
      dataPayload.append('contact_phone', formData.contact_phone || '');
      dataPayload.append('contact_email', formData.contact_email || '');
      dataPayload.append('address', formData.address || '');
      dataPayload.append('description', formData.description || '');

      // User Settings preferences
      dataPayload.append('currency', formData.currency);
      dataPayload.append('receive_chats', formData.receive_chats ? 'true' : 'false');
      dataPayload.append('receive_updates', formData.receive_updates ? 'true' : 'false');
      dataPayload.append('show_image_in_comments', formData.show_image_in_comments ? 'true' : 'false');
      dataPayload.append('weekly_blog_updates_alert', formData.weekly_blog_updates_alert ? 'true' : 'false');

      if (selectedFile) {
        dataPayload.append('logo_file', selectedFile);
      }

      const res = await employerApi.updateCompanyProfile(dataPayload);
      if (res && res.status === 'success') {
        toast.success('Profile and user settings updated successfully!');
        if (res.company?.logo) {
          setFormData(prev => ({ ...prev, logo: res.company.logo }));
        }
        setSelectedFile(null);
        setImagePreviewUrl('');
      } else {
        toast.error(res?.error || 'Failed to update company settings.');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred while updating settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mx-auto mb-3" size={32} />
        <p className="text-xs font-bold text-soft uppercase tracking-widest">Loading corporate profile...</p>
      </div>
    );
  }

  // Resolve active logo preview src
  const activeLogoPreview = imagePreviewUrl || (formData.logo ? (formData.logo.startsWith('/') ? getImageUrl(formData.logo) : formData.logo) : '');

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-soft pb-3">
        <div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-[var(--primary)] flex items-center gap-2">
            <Settings className="text-[var(--secondary)] animate-spin-slow" size={24} />
            Company & Account Settings
          </h1>
          <p className="text-xs text-soft mt-1 font-semibold">Configure corporate identity, brand logo, preferred payout currency, and chats triggers.</p>
        </div>
      </div>

      {/* Form container */}
      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Navigation Tabs */}
        <div className="flex gap-2 p-1 bg-soft/20 rounded-xl max-w-md">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${activeTab === 'profile'
              ? 'bg-white text-[var(--primary)] shadow-sm'
              : 'text-soft hover:text-[var(--primary)]'
              }`}
          >
            <Building size={14} />
            Company Profile
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preferences')}
            className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${activeTab === 'preferences'
              ? 'bg-white text-[var(--primary)] shadow-sm'
              : 'text-soft hover:text-[var(--primary)]'
              }`}
          >
            <Sparkles size={14} />
            Preferences & Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('api-keys')}
            className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${activeTab === 'api-keys'
              ? 'bg-white text-[var(--primary)] shadow-sm'
              : 'text-soft hover:text-[var(--primary)]'
              }`}
          >
            <Key size={14} />
            API Access
          </button>
        </div>

        {/* Tab 1: Company Profile */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl border border-soft p-6 md:p-8 space-y-6 shadow-premium">
            <h3 className="text-md font-black text-[var(--primary)] border-b border-soft pb-2.5 flex items-center gap-2">
              <Building className="text-[var(--secondary)]" size={18} />
              Corporate Identity
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Company Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Company Name</label>
                <div className="relative">
                  <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-softer" size={16} />
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g. Acme Corporation"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                  />
                </div>
              </div>

              {/* Website */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Website URL</label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 text-softer" size={16} />
                  <input
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleInputChange}
                    placeholder="e.g. https://acme.org"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Office Location (Address)</label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-softer" size={16} />
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="e.g. 102 Marina Street, Lagos Island, Lagos"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Company Overview</label>
              <RichEditor
                content={formData.description || ''}
                onChange={(val) => setFormData((p) => ({ ...p, description: val }))}
                placeholder="Write a brief overview describing your company culture, domain, and vision..."
                simple={true}
                height="200px"
              />
            </div>

            {/* Logo Upload Panel */}
            <div className="space-y-3.5 border-t border-soft pt-6">
              <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Brand Logo Asset</label>

              <div className="flex flex-col md:flex-row gap-5 items-start">
                {/* Logo Preview */}
                <div className="w-20 h-20 bg-soft/10 border border-soft rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm relative">
                  {activeLogoPreview ? (
                    <img
                      src={activeLogoPreview}
                      alt="Brand Logo"
                      className="w-full h-full object-contain p-2"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://placehold.co/150?text=Logo';
                      }}
                    />
                  ) : (
                    <ImageIcon className="text-softer" size={24} />
                  )}
                </div>

                <div className="space-y-4 flex-1 w-full">
                  {/* Computer Upload Area */}
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-soft rounded-2xl cursor-pointer bg-soft/5 hover:bg-soft/10 hover:border-gray-400 transition-all">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-2.5 text-softer" />
                        <p className="text-xs font-bold text-soft">
                          {selectedFile ? (
                            <span className="text-[var(--secondary)]">{selectedFile.name}</span>
                          ) : (
                            <span>Click to upload logo from your computer</span>
                          )}
                        </p>
                        <p className="text-[9px] font-semibold text-softer mt-1">PNG, JPG, JPEG or SVG (Max 5MB)</p>
                      </div>
                      <input
                        type="file"
                        name="logo_file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileChange}
                      />
                    </label>
                  </div>

                  {/* Fallback Custom Logo Input (If needed) */}
                  <div className="relative">
                    <ImageIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-softer" size={16} />
                    <input
                      type="text"
                      name="logo"
                      value={formData.logo ? (formData.logo.startsWith('/') ? '' : formData.logo) : ''}
                      onChange={handleInputChange}
                      placeholder="Or enter logo URL address directly..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Person Details */}
            <h3 className="text-md font-black text-[var(--primary)] border-t border-soft pt-6 pb-2.5 flex items-center gap-2">
              <User className="text-[var(--secondary)]" size={18} />
              Contact Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Contact Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Contact Person</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-softer" size={16} />
                  <input
                    type="text"
                    name="contact_person"
                    value={formData.contact_person}
                    onChange={handleInputChange}
                    placeholder="e.g. Jane Doe"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                  />
                </div>
              </div>

              {/* Contact Phone */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-softer" size={16} />
                  <input
                    type="tel"
                    name="contact_phone"
                    value={formData.contact_phone}
                    onChange={handleInputChange}
                    placeholder="e.g. +234 803 123 4567"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                  />
                </div>
              </div>

              {/* Contact Email */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-soft block">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-softer" size={16} />
                  <input
                    type="email"
                    name="contact_email"
                    value={formData.contact_email}
                    onChange={handleInputChange}
                    placeholder="e.g. jane@acme.org"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Preferences & Chats */}
        {activeTab === 'preferences' && (
          <div className="bg-white rounded-2xl border border-soft p-6 md:p-8 space-y-8 shadow-premium">

            {/* Preferred Currency Section */}
            <div className="space-y-4">
              <h3 className="text-md font-black text-[var(--primary)] border-b border-soft pb-2.5 flex items-center gap-2">
                <DollarSign className="text-[var(--secondary)]" size={18} />
                Billing Preferred Currency
              </h3>
              <p className="text-xs text-soft font-semibold max-w-xl">
                Configure your preferred billing currency. This setting affects the localized pricing models and available payment gateways shown on checkout drawers.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Naira Option */}
                {isNairaAllowed() && (
                  <div
                    onClick={() => setFormData(prev => ({ ...prev, currency: 'NGN' }))}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between h-32 ${formData.currency === 'NGN'
                      ? 'border-[var(--secondary)] bg-blue-50/20 shadow-sm'
                      : 'border-soft bg-white hover:border-gray-300'
                      }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center font-black text-blue-600 text-lg">₦</span>
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${formData.currency === 'NGN' ? 'border-[var(--secondary)] bg-[var(--secondary)] text-white' : 'border-soft'
                        }`}>
                        {formData.currency === 'NGN' && <span className="w-1.5 h-1.5 bg-white rounded-full" />}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-[var(--primary)]">Nigerian Naira (NGN)</h4>
                      <p className="text-[10px] text-soft font-semibold leading-relaxed mt-0.5">Pay local rates seamlessly using Paystack, Monnify, or Flutterwave.</p>
                    </div>
                  </div>
                )}

                {/* USD Option */}
                <div
                  onClick={() => setFormData(prev => ({ ...prev, currency: 'USD' }))}
                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between h-32 ${formData.currency === 'USD'
                    ? 'border-[var(--secondary)] bg-blue-50/20 shadow-sm'
                    : 'border-soft bg-white hover:border-gray-300'
                    }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center font-black text-purple-600 text-lg">$</span>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${formData.currency === 'USD' ? 'border-[var(--secondary)] bg-[var(--secondary)] text-white' : 'border-soft'
                      }`}>
                      {formData.currency === 'USD' && <span className="w-1.5 h-1.5 bg-white rounded-full" />}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-[var(--primary)]">United States Dollar (USD)</h4>
                    <p className="text-[10px] text-soft font-semibold leading-relaxed mt-0.5">Pay standard dollar rates utilizing secure NowPayments Cryptocurrency.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Applicant Chat Trigger Section */}
            <div className="space-y-4 border-t border-soft pt-6">
              <h3 className="text-md font-black text-[var(--primary)] pb-1 flex items-center gap-2">
                <MessageSquare className="text-[var(--secondary)]" size={18} />
                Applicant Chat Trigger Controls
              </h3>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-soft/20 rounded-2xl border border-soft">
                <div className="space-y-1 max-w-xl">
                  <h4 className="text-xs font-black text-[var(--primary)]">Allow Applicants to Initiate Chats</h4>
                  <p className="text-[10px] text-soft font-semibold leading-relaxed">
                    When enabled, job seekers who have applied to your active postings can directly start a real-time messaging thread to follow up or ask questions.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleChange('receive_chats')}
                  className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${formData.receive_chats ? 'bg-[var(--secondary)]' : 'bg-soft/40'
                    }`}
                >
                  <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${formData.receive_chats ? 'right-0.75' : 'left-0.75'
                    }`} />
                </button>
              </div>
            </div>

            {/* Marketing & System updates */}
            <div className="space-y-4 border-t border-soft pt-6">
              <h3 className="text-md font-black text-[var(--primary)] pb-1 flex items-center gap-2">
                <Bell className="text-[var(--secondary)]" size={18} />
                Communication & Email Notifications
              </h3>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-soft/20 rounded-2xl border border-soft">
                <div className="space-y-1 max-w-xl">
                  <h4 className="text-xs font-black text-[var(--primary)]">Receive Platform & Campaign Updates</h4>
                  <p className="text-[10px] text-soft font-semibold leading-relaxed">
                    Stay up-to-date with automated database alerts, upcoming advertising placeholders vacancies, priority alerts, and major system upgrades.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleChange('receive_updates')}
                  className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${formData.receive_updates ? 'bg-[var(--secondary)]' : 'bg-soft/40'
                    }`}
                >
                  <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${formData.receive_updates ? 'right-0.75' : 'left-0.75'
                    }`} />
                </button>
              </div>
            </div>

            {/* Profile Image in Comments */}
            <div className="space-y-4 border-t border-soft pt-6">
              <h3 className="text-md font-black text-[var(--primary)] pb-1 flex items-center gap-2">
                <Settings className="text-[var(--secondary)]" size={18} />
                Profile Image in Blog Comments
              </h3>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-soft/20 rounded-2xl border border-soft">
                <div className="space-y-1 max-w-xl">
                  <h4 className="text-xs font-black text-[var(--primary)]">Show Logo on Blog Comments</h4>
                  <p className="text-[10px] text-soft font-semibold leading-relaxed">
                    Allow your company logo to be displayed publicly next to your comments on the platform's blog posts. If disabled, a default avatar will be shown instead.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleChange('show_image_in_comments')}
                  className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${formData.show_image_in_comments ? 'bg-[var(--secondary)]' : 'bg-soft/40'
                    }`}
                >
                  <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${formData.show_image_in_comments ? 'right-0.75' : 'left-0.75'
                    }`} />
                </button>
              </div>
            </div>

            {/* Weekly Blog Updates */}
            <div className="space-y-4 border-t border-soft pt-6">
              <h3 className="text-md font-black text-[var(--primary)] pb-1 flex items-center gap-2">
                <Bell className="text-[var(--secondary)]" size={18} />
                Weekly Blog & Article Updates
              </h3>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-soft/20 rounded-2xl border border-soft">
                <div className="space-y-1 max-w-xl">
                  <h4 className="text-xs font-black text-[var(--primary)]">Receive Weekly Blog Digest</h4>
                  <p className="text-[10px] text-soft font-semibold leading-relaxed">
                    Get a curated weekly selection of the latest career insights, hiring tips, and industry articles from the platform's blog — delivered every Monday.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleChange('weekly_blog_updates_alert')}
                  className={`w-14 h-7 rounded-full transition-colors relative shrink-0 focus:outline-none ${formData.weekly_blog_updates_alert ? 'bg-[var(--secondary)]' : 'bg-soft/40'
                    }`}
                >
                  <div className={`w-5.5 h-5.5 bg-white rounded-full absolute top-0.75 transition-all shadow-md ${formData.weekly_blog_updates_alert ? 'right-0.75' : 'left-0.75'
                    }`} />
                </button>
              </div>
            </div>

          </div>
        )}

        {/* Tab 3: API Keys */}
        {activeTab === 'api-keys' && (
          <div className="bg-white rounded-2xl border border-soft p-6 md:p-8 space-y-8 shadow-premium">
            <div className="space-y-4">
              <h3 className="text-md font-black text-[var(--primary)] border-b border-soft pb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Key className="text-[var(--secondary)]" size={18} />
                  API Access Keys
                </div>
                <Link href="/company/api-docs" className="text-xs font-bold text-[var(--secondary)] hover:underline">
                  View API Documentation
                </Link>
              </h3>
              <p className="text-xs text-soft font-semibold max-w-xl">
                Generate API keys to programmatically fetch our blogs and jobs. Keep your keys secure and do not expose them in public repositories.
              </p>

              {/* Generate New Key */}
              <div className="flex flex-col sm:flex-row gap-4 max-w-xl pt-2">
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Production Application"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-soft text-xs font-bold text-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all bg-soft/5"
                />
                <button
                  type="button"
                  onClick={handleGenerateKey}
                  disabled={!newKeyName.trim() || generatingKey}
                  className="px-6 py-2.5 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white rounded-xl font-black text-xs transition-all disabled:opacity-50 flex items-center justify-center whitespace-nowrap"
                >
                  {generatingKey ? <Loader2 className="animate-spin" size={16} /> : 'Generate New Key'}
                </button>
              </div>

              {generatedKey && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-xl space-y-2 relative">
                  <h4 className="text-xs font-black text-green-800">Key Generated Successfully</h4>
                  <p className="text-[10px] text-green-700 font-semibold">Please copy this key now. You will not be able to see it again.</p>
                  <div className="flex items-center gap-2 bg-white border border-green-200 rounded-lg p-2 mt-2">
                    <code className="text-xs text-[var(--primary)] font-mono truncate flex-1">{generatedKey}</code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedKey);
                        toast.success('Copied to clipboard');
                      }}
                      className="p-1.5 hover:bg-green-100 rounded-md text-green-700 transition-colors"
                      title="Copy"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* Existing Keys */}
              <div className="pt-6">
                <h4 className="text-xs font-black text-[var(--primary)] mb-3">Active API Keys</h4>
                {loadingKeys ? (
                  <div className="flex justify-center p-6"><Loader2 className="animate-spin text-soft" size={24} /></div>
                ) : apiKeys.length === 0 ? (
                  <div className="p-6 text-center border-2 border-dashed border-soft rounded-xl">
                    <p className="text-xs font-semibold text-soft">No active API keys found.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {apiKeys.map((key) => (
                      <div key={key.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-soft hover:bg-soft/5 transition-colors">
                        <div>
                          <p className="text-xs font-black text-[var(--primary)]">{key.name}</p>
                          <p className="text-[10px] text-soft font-semibold mt-0.5">
                            Created: {new Date(key.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setKeyToRevoke(key.id)}
                          className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors"
                        >
                          <Trash size={12} />
                          Revoke
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Submit Actions */}
        {activeTab !== 'api-keys' && (
          <div className="flex justify-between md:justify-end gap-3.5 pt-0">
            <button
              type="button"
              onClick={loadSettingsProfile}
              disabled={saving}
              className="px-6 py-3 rounded-xl border border-soft hover:bg-soft/10 text-soft text-xs font-bold transition-all disabled:opacity-50"
            >
              <span className="hidden md:block">Reset Fields</span>
              <span className="block md:hidden">Reset</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2.5 shadow-lg active:scale-95 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <Save size={16} />
              )}
              <span className="hidden md:block">Save Configuration</span>
              <span className="block md:hidden">Save</span>
            </button>
          </div>
        )}

      </form>

      {/* Revoke API Key Modal */}
      {keyToRevoke !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-black text-[var(--primary)] mb-2">Revoke API Key?</h3>
            <p className="text-sm text-soft font-semibold mb-6">
              Are you sure you want to revoke this API key? Any applications using it will immediately lose access. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setKeyToRevoke(null)}
                disabled={isRevoking}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRevokeKey}
                disabled={isRevoking}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isRevoking ? <Loader2 className="animate-spin" size={14} /> : <Trash size={14} />}
                Revoke Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
