'use client';

import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Lock, 
  Upload, 
  Loader2, 
  Save, 
  ShieldCheck, 
  Check, 
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Profile data
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    avatar: ''
  });

  // Password change data
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    password: '',
    password_confirmation: ''
  });

  // Local File Upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');

  // Password strength checks
  const [passwordCriteria, setPasswordCriteria] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
  });

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    setLoading(true);
    try {
      const data = await authApi.me();
      if (data) {
        setProfileData({
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          location: data.location || '',
          avatar: data.avatar || ''
        });
      }
    } catch (err) {
      console.error('Failed to load user profile:', err);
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

    if (name === 'password') {
      setPasswordCriteria({
        length: value.length >= 8,
        uppercase: /[A-Z]/.test(value),
        lowercase: /[a-z]/.test(value),
        number: /[0-9]/.test(value),
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);

      // Create preview URL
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
      dataPayload.append('location', profileData.location || '');

      if (selectedFile) {
        dataPayload.append('avatar_file', selectedFile);
      }

      const res = await authApi.updateProfile(dataPayload);
      if (res && res.status === 'success') {
        toast.success('Profile details updated successfully!');
        if (res.user?.avatar) {
          setProfileData(prev => ({ ...prev, avatar: res.user.avatar }));
        }
        setSelectedFile(null);
        setImagePreviewUrl('');
        
        // Refresh page or trigger context updates so headers and elements reload
        setTimeout(() => {
          window.location.reload();
        }, 1000);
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
    
    // Quick validation checks
    if (!passwordCriteria.length || !passwordCriteria.uppercase || !passwordCriteria.lowercase || !passwordCriteria.number) {
      toast.error('New password does not meet all secure requirements.');
      return;
    }

    if (passwordData.password !== passwordData.password_confirmation) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await authApi.changePassword({
        current_password: passwordData.current_password,
        password: passwordData.password,
        password_confirmation: passwordData.password_confirmation
      });

      if (res && res.status === 'success') {
        toast.success('Password changed successfully!');
        setPasswordData({
          current_password: '',
          password: '',
          password_confirmation: ''
        });
        setPasswordCriteria({
          length: false,
          uppercase: false,
          lowercase: false,
          number: false
        });
      } else {
        toast.error(res?.message || 'Failed to change password.');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred while changing password.');
    } finally {
      setSavingPassword(false);
    }
  };

  // Preview logic for avatar image
  const activeAvatarPreview = imagePreviewUrl || (profileData.avatar ? (profileData.avatar.startsWith('http') ? profileData.avatar : `http://localhost:8300${profileData.avatar}`) : '');

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-[var(--accent)]" size={40} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-[var(--primary)] tracking-tight">My Profile</h1>
        <p className="text-soft font-medium mt-1 text-sm md:text-base">Manage your account information, profile image, and password credentials.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Avatar & Overview */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-soft shadow-premium text-center space-y-6">
            <div className="relative w-36 h-36 mx-auto group">
              <div className="w-full h-full rounded-full overflow-hidden ring-4 ring-soft/60 shadow-inner bg-soft/30 flex items-center justify-center">
                {activeAvatarPreview ? (
                  <img 
                    src={activeAvatarPreview} 
                    alt={profileData.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User size={64} className="text-softer" />
                )}
              </div>
              
              <label 
                htmlFor="avatar-upload"
                className="absolute bottom-1 right-1 bg-[var(--accent)] text-white p-2.5 rounded-full cursor-pointer shadow-md hover:scale-105 transition-all flex items-center justify-center"
              >
                <Upload size={16} />
              </label>
              <input 
                id="avatar-upload"
                type="file" 
                accept="image/*"
                className="hidden" 
                onChange={handleFileChange}
              />
            </div>

            <div>
              <h2 className="text-xl font-black text-[var(--primary)]">{profileData.name || 'Your Name'}</h2>
              <p className="text-xs text-soft font-bold uppercase tracking-wider mt-1">Employer Account</p>
            </div>

            <div className="pt-4 border-t border-soft text-left space-y-3">
              <div className="flex items-center gap-3 text-sm font-medium text-soft">
                <Mail size={16} className="text-softer shrink-0" />
                <span className="truncate">{profileData.email}</span>
              </div>
              {profileData.phone && (
                <div className="flex items-center gap-3 text-sm font-medium text-soft">
                  <Phone size={16} className="text-softer shrink-0" />
                  <span>{profileData.phone}</span>
                </div>
              )}
              {profileData.location && (
                <div className="flex items-center gap-3 text-sm font-medium text-soft">
                  <MapPin size={16} className="text-softer shrink-0" />
                  <span>{profileData.location}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Update Profile & Change Password forms */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Profile Form */}
          <div className="bg-white rounded-3xl p-8 border border-soft shadow-premium">
            <h3 className="text-lg font-black text-[var(--primary)] mb-6 flex items-center gap-2">
              <User size={20} className="text-[var(--accent)]" />
              Account Details
            </h3>

            <form onSubmit={handleProfileSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-soft uppercase tracking-wider">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-softer" size={18} />
                    <input 
                      type="text"
                      name="name"
                      required
                      value={profileData.name}
                      onChange={handleProfileChange}
                      className="w-full h-12 pl-12 pr-4 bg-soft/20 border border-soft rounded-2xl font-bold text-sm text-[var(--primary)] focus:border-[var(--accent)] outline-none transition-all"
                      placeholder="e.g. John Doe"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-soft uppercase tracking-wider">Email Address (Read-only)</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-softer" size={18} />
                    <input 
                      type="email"
                      disabled
                      value={profileData.email}
                      className="w-full h-12 pl-12 pr-4 bg-soft/40 border border-soft rounded-2xl font-bold text-sm text-soft cursor-not-allowed outline-none"
                    />
                    <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-softer" size={14} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-soft uppercase tracking-wider">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-softer" size={18} />
                    <input 
                      type="text"
                      name="phone"
                      value={profileData.phone}
                      onChange={handleProfileChange}
                      className="w-full h-12 pl-12 pr-4 bg-soft/20 border border-soft rounded-2xl font-bold text-sm text-[var(--primary)] focus:border-[var(--accent)] outline-none transition-all"
                      placeholder="e.g. +234 812 345 6789"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-soft uppercase tracking-wider">Address / Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-softer" size={18} />
                    <input 
                      type="text"
                      name="location"
                      value={profileData.location}
                      onChange={handleProfileChange}
                      className="w-full h-12 pl-12 pr-4 bg-soft/20 border border-soft rounded-2xl font-bold text-sm text-[var(--primary)] focus:border-[var(--accent)] outline-none transition-all"
                      placeholder="e.g. Lagos, Nigeria"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="h-12 px-6 bg-[var(--primary)] text-white font-bold rounded-2xl flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md disabled:opacity-50 disabled:pointer-events-none"
                >
                  {savingProfile ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      Saving changes...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Change Password Form */}
          <div className="bg-white rounded-3xl p-8 border border-soft shadow-premium">
            <h3 className="text-lg font-black text-[var(--primary)] mb-6 flex items-center gap-2">
              <Lock size={20} className="text-red-500" />
              Security Settings (Change Password)
            </h3>

            <form onSubmit={handlePasswordSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-soft uppercase tracking-wider">Current Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-softer" size={18} />
                  <input 
                    type="password"
                    name="current_password"
                    required
                    value={passwordData.current_password}
                    onChange={handlePasswordChange}
                    className="w-full h-12 pl-12 pr-4 bg-soft/20 border border-soft rounded-2xl font-bold text-sm text-[var(--primary)] focus:border-[var(--accent)] outline-none transition-all"
                    placeholder="Enter current password"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-soft uppercase tracking-wider">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-softer" size={18} />
                    <input 
                      type="password"
                      name="password"
                      required
                      value={passwordData.password}
                      onChange={handlePasswordChange}
                      className="w-full h-12 pl-12 pr-4 bg-soft/20 border border-soft rounded-2xl font-bold text-sm text-[var(--primary)] focus:border-[var(--accent)] outline-none transition-all"
                      placeholder="Enter new secure password"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-soft uppercase tracking-wider">Confirm New Password</label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-softer" size={18} />
                    <input 
                      type="password"
                      name="password_confirmation"
                      required
                      value={passwordData.password_confirmation}
                      onChange={handlePasswordChange}
                      className="w-full h-12 pl-12 pr-4 bg-soft/20 border border-soft rounded-2xl font-bold text-sm text-[var(--primary)] focus:border-[var(--accent)] outline-none transition-all"
                      placeholder="Confirm new secure password"
                    />
                  </div>
                </div>
              </div>

              {/* Password secure checklist */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-soft space-y-3">
                <h4 className="text-[10px] font-black text-[var(--primary)] uppercase tracking-wider">New Password Requirements:</h4>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="flex items-center gap-2">
                    {passwordCriteria.length ? (
                      <Check className="text-emerald-500 shrink-0 animate-scale" size={14} />
                    ) : (
                      <AlertCircle className="text-slate-400 shrink-0" size={14} />
                    )}
                    <span className={passwordCriteria.length ? 'text-emerald-600' : 'text-soft'}>Min. 8 characters</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {passwordCriteria.uppercase ? (
                      <Check className="text-emerald-500 shrink-0 animate-scale" size={14} />
                    ) : (
                      <AlertCircle className="text-slate-400 shrink-0" size={14} />
                    )}
                    <span className={passwordCriteria.uppercase ? 'text-emerald-600' : 'text-soft'}>At least one uppercase</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {passwordCriteria.lowercase ? (
                      <Check className="text-emerald-500 shrink-0 animate-scale" size={14} />
                    ) : (
                      <AlertCircle className="text-slate-400 shrink-0" size={14} />
                    )}
                    <span className={passwordCriteria.lowercase ? 'text-emerald-600' : 'text-soft'}>At least one lowercase</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {passwordCriteria.number ? (
                      <Check className="text-emerald-500 shrink-0 animate-scale" size={14} />
                    ) : (
                      <AlertCircle className="text-slate-400 shrink-0" size={14} />
                    )}
                    <span className={passwordCriteria.number ? 'text-emerald-600' : 'text-soft'}>At least one number</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="h-12 px-6 bg-red-500 text-white font-bold rounded-2xl flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md disabled:opacity-50 disabled:pointer-events-none"
                >
                  {savingPassword ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      Updating password...
                    </>
                  ) : (
                    <>
                      <Lock size={18} />
                      Update Password
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
}
