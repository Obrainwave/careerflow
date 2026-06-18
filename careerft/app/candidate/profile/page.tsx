'use client';

import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Save, 
  Loader2, 
  Lock, 
  Upload, 
  Image as ImageIcon,
  Globe
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';

export default function CandidateProfilePage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Personal Info Form State
  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    website: '',
    location: '',
    avatar: '',
    email: ''
  });

  // Password state
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    password: '',
    password_confirmation: ''
  });

  // Avatar Upload States
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');

  useEffect(() => {
    loadCandidateData();
  }, []);

  const loadCandidateData = async () => {
    setLoading(true);
    try {
      // Load user details from localStorage
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setProfileData({
          name: parsed.name || '',
          phone: parsed.phone || '',
          website: parsed.website || '',
          location: parsed.location || '',
          avatar: parsed.avatar || '',
          email: parsed.email || ''
        });
      }
    } catch (err) {
      console.error('Failed to load candidate profile:', err);
      toast.error('Failed to load profile details.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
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

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const dataPayload = new FormData();
      dataPayload.append('name', profileData.name);
      dataPayload.append('phone', profileData.phone || '');
      dataPayload.append('website', profileData.website || '');
      dataPayload.append('location', profileData.location || '');

      if (selectedFile) {
        dataPayload.append('avatar_file', selectedFile);
      }

      const res = await authApi.updateProfile(dataPayload);
      if (res && res.status === 'success') {
        toast.success('Personal profile details updated successfully!');
        
        // Update user state inside localStorage
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          const updated = { ...parsed, ...res.user };
          localStorage.setItem('user', JSON.stringify(updated));
          window.dispatchEvent(new Event('userUpdated'));
          
          setProfileData(prev => ({
            ...prev,
            website: res.user.website || prev.website,
            avatar: res.user.avatar || prev.avatar
          }));
        }
        
        setSelectedFile(null);
        setImagePreviewUrl('');
      } else {
        toast.error(res?.message || 'Failed to update profile.');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred while updating profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.password !== passwordData.password_confirmation) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await authApi.changePassword(passwordData);
      if (res && res.status === 'success') {
        toast.success('Password changed successfully!');
        setPasswordData({
          current_password: '',
          password: '',
          password_confirmation: ''
        });
      } else {
        toast.error(res?.message || 'Failed to change password.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Validation failed. Ensure new password is at least 8 characters and contains an uppercase letter, lowercase letter, and a number.');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="animate-spin text-secondary mx-auto mb-3" size={32} />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading profile details...</p>
      </div>
    );
  }

  // Resolve active avatar preview src
  const activeAvatarPreview = imagePreviewUrl || (profileData.avatar ? (profileData.avatar.startsWith('/') ? `http://localhost:8300${profileData.avatar}` : profileData.avatar) : '');

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300 pb-20">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-primary">My Profile</h1>
        <p className="text-slate-500 font-medium mt-1 text-sm md:text-base">Manage your personal credentials, contact address, and professional profile image.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column: Profile Details Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleProfileSubmit} className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 space-y-6 shadow-sm">
            <h3 className="text-md font-black text-primary border-b border-slate-100 pb-3 flex items-center gap-2">
              <User className="text-secondary" size={18} />
              Personal Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="text"
                    name="name"
                    value={profileData.name}
                    onChange={handleProfileChange}
                    required
                    placeholder="e.g. John Doe"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>
              </div>

              {/* Email Address (disabled) */}
              <div className="space-y-1.5 opacity-60">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Email Address (Read-only)</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="email"
                    value={profileData.email}
                    disabled
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary bg-slate-100 cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="text"
                    name="phone"
                    value={profileData.phone}
                    onChange={handleProfileChange}
                    placeholder="e.g. +234 803 123 4567"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>
              </div>

              {/* Personal Website */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Personal Website</label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="url"
                    name="website"
                    value={profileData.website}
                    onChange={handleProfileChange}
                    placeholder="e.g. https://myportfolio.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
              {/* Location (Address) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Location Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="text"
                    name="location"
                    value={profileData.location}
                    onChange={handleProfileChange}
                    placeholder="e.g. Victoria Island, Lagos"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                  />
                </div>
              </div>
            </div>

            {/* Profile Photo Upload Panel */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Profile Avatar Photo</label>
              
              <div className="flex flex-col md:flex-row gap-5 items-start">
                <div className="w-20 h-20 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm relative">
                  {activeAvatarPreview ? (
                    <img 
                      src={activeAvatarPreview} 
                      alt="Profile Avatar" 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://placehold.co/150?text=Avatar';
                      }}
                    />
                  ) : (
                    <ImageIcon className="text-slate-300" size={24} />
                  )}
                </div>

                <div className="space-y-3 flex-1 w-full">
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-100 hover:border-slate-300 transition-all">
                      <div className="flex flex-col items-center justify-center pt-3 pb-3 text-center px-4">
                        <Upload className="w-5 h-5 mb-2.5 text-slate-400" />
                        <p className="text-xs font-bold text-slate-500">
                          {selectedFile ? (
                            <span className="text-secondary">{selectedFile.name}</span>
                          ) : (
                            <span>Click to upload profile photo</span>
                          )}
                        </p>
                        <p className="text-[9px] font-semibold text-slate-400 mt-1">PNG, JPG or JPEG (Max 2MB)</p>
                      </div>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleFileChange}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 bg-secondary text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-secondary/15 disabled:opacity-50"
              >
                {savingProfile ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                <span className="hidden md:block">Save Profile Details</span>
                <span className="block md:hidden">Save Details</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right column: Change Password Form */}
        <div>
          <form onSubmit={handlePasswordSubmit} className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 space-y-6 shadow-sm">
            <h3 className="text-md font-black text-primary border-b border-slate-100 pb-3 flex items-center gap-2">
              <Lock className="text-secondary" size={18} />
              Change Password
            </h3>

            <div className="space-y-4">
              {/* Current Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Current Password</label>
                <input
                  type="password"
                  name="current_password"
                  value={passwordData.current_password}
                  onChange={handlePasswordChange}
                  required
                  placeholder="Enter current password..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                />
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">New Password</label>
                <input
                  type="password"
                  name="password"
                  value={passwordData.password}
                  onChange={handlePasswordChange}
                  required
                  placeholder="Enter new password..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                />
              </div>

              {/* Confirm New Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Confirm Password</label>
                <input
                  type="password"
                  name="password_confirmation"
                  value={passwordData.password_confirmation}
                  onChange={handlePasswordChange}
                  required
                  placeholder="Confirm new password..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-secondary transition-all bg-slate-50/50"
                />
              </div>
            </div>

            {/* Submit Action */}
            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={changingPassword}
                className="w-full py-3 bg-primary text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/10 disabled:opacity-50"
              >
                {changingPassword ? <Loader2 className="animate-spin" size={16} /> : <Lock size={16} />}
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
