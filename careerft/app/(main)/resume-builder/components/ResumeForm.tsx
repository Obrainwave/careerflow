'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ResumeDraft, Section } from '../page';

interface ResumeFormProps {
  section: Section;
  draft: ResumeDraft;
  onUpdate: (updates: Partial<ResumeDraft>) => void;
  errors?: Record<string, string[]>;
}

export default function ResumeForm({ section, draft, onUpdate, errors = {} }: ResumeFormProps) {
  const renderSection = () => {
    switch (section) {
      case 'Personal Info':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field 
                label="Full Name" 
                value={draft.full_name} 
                onChange={v => onUpdate({ full_name: v })} 
                placeholder="John David"
                error={errors.full_name}
              />
              <Field 
                label="Job Title" 
                value={draft.job_title} 
                onChange={v => onUpdate({ job_title: v })} 
                placeholder="Frontend Developer"
                error={errors.job_title}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field 
                label="Email" 
                value={draft.email} 
                onChange={v => onUpdate({ email: v })} 
                placeholder="johndavid@email.com"
                error={errors.email}
              />
              <Field 
                label="Phone" 
                value={draft.phone} 
                onChange={v => onUpdate({ phone: v })} 
                placeholder="+234 801 234 5678"
                error={errors.phone}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field 
                label="Location" 
                value={draft.location} 
                onChange={v => onUpdate({ location: v })} 
                placeholder="Lagos, Nigeria"
                error={errors.location}
              />
              <Field 
                label="Website" 
                value={draft.website} 
                onChange={v => onUpdate({ website: v })} 
                placeholder="https://yourportfolio.com"
                error={errors.website}
              />
            </div>
            <TextArea 
              label="Professional Summary" 
              value={draft.summary} 
              onChange={v => onUpdate({ summary: v })} 
              placeholder="Tell us about yourself..."
              rows={6}
              error={errors.summary}
            />
          </div>
        );

      case 'Experience':
        return (
          <div className="space-y-8">
            {draft.experience.map((exp, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-soft relative group">
                <button 
                  onClick={() => {
                    const newExp = [...draft.experience];
                    newExp.splice(idx, 1);
                    onUpdate({ experience: newExp });
                  }}
                  className="absolute top-4 right-4 p-2 text-softer hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Field 
                    label="Company" 
                    value={exp.company} 
                    onChange={v => {
                      const newExp = [...draft.experience];
                      newExp[idx] = { ...exp, company: v };
                      onUpdate({ experience: newExp });
                    }} 
                  />
                  <Field 
                    label="Role" 
                    value={exp.role} 
                    onChange={v => {
                      const newExp = [...draft.experience];
                      newExp[idx] = { ...exp, role: v };
                      onUpdate({ experience: newExp });
                    }} 
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <Field 
                    label="From" 
                    value={exp.from} 
                    onChange={v => {
                      const newExp = [...draft.experience];
                      newExp[idx] = { ...exp, from: v };
                      onUpdate({ experience: newExp });
                    }} 
                  />
                  <Field 
                    label="To" 
                    value={exp.to} 
                    onChange={v => {
                      const newExp = [...draft.experience];
                      newExp[idx] = { ...exp, to: v };
                      onUpdate({ experience: newExp });
                    }} 
                  />
                </div>
                <div className="mt-6">
                  <TextArea 
                    label="Description" 
                    value={exp.description} 
                    onChange={v => {
                      const newExp = [...draft.experience];
                      newExp[idx] = { ...exp, description: v };
                      onUpdate({ experience: newExp });
                    }} 
                  />
                </div>
              </div>
            ))}
            <button 
              onClick={() => onUpdate({ 
                experience: [...draft.experience, { company: '', role: '', from: '', to: '', description: '' }] 
              })}
              className="w-full py-4 border-2 border-dashed border-soft rounded-2xl text-soft font-bold flex items-center justify-center gap-2 hover:border-[var(--secondary)] hover:text-[var(--secondary)] transition-all"
            >
              <Plus size={20} />
              Add Experience
            </button>
          </div>
        );

      case 'Education':
        return (
          <div className="space-y-8">
            {draft.education.map((edu, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-soft relative group">
                <button 
                  onClick={() => {
                    const newEdu = [...draft.education];
                    newEdu.splice(idx, 1);
                    onUpdate({ education: newEdu });
                  }}
                  className="absolute top-4 right-4 p-2 text-softer hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Field 
                    label="Institution" 
                    value={edu.institution} 
                    onChange={v => {
                      const newEdu = [...draft.education];
                      newEdu[idx] = { ...edu, institution: v };
                      onUpdate({ education: newEdu });
                    }} 
                  />
                  <Field 
                    label="Degree" 
                    value={edu.degree} 
                    onChange={v => {
                      const newEdu = [...draft.education];
                      newEdu[idx] = { ...edu, degree: v };
                      onUpdate({ education: newEdu });
                    }} 
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <Field 
                    label="From" 
                    value={edu.from} 
                    onChange={v => {
                      const newEdu = [...draft.education];
                      newEdu[idx] = { ...edu, from: v };
                      onUpdate({ education: newEdu });
                    }} 
                  />
                  <Field 
                    label="To" 
                    value={edu.to} 
                    onChange={v => {
                      const newEdu = [...draft.education];
                      newEdu[idx] = { ...edu, to: v };
                      onUpdate({ education: newEdu });
                    }} 
                  />
                </div>
              </div>
            ))}
            <button 
              onClick={() => onUpdate({ 
                education: [...draft.education, { institution: '', degree: '', from: '', to: '' }] 
              })}
              className="w-full py-4 border-2 border-dashed border-soft rounded-2xl text-soft font-bold flex items-center justify-center gap-2 hover:border-[var(--secondary)] hover:text-[var(--secondary)] transition-all"
            >
              <Plus size={20} />
              Add Education
            </button>
          </div>
        );

      case 'Skills':
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-3">
              {draft.skills.map((skill, idx) => (
                <div key={idx} className="flex items-center gap-2 px-4 py-2 bg-soft rounded-xl text-sm font-bold text-[var(--primary)] group">
                  {skill}
                  <button 
                    onClick={() => {
                      const newSkills = [...draft.skills];
                      newSkills.splice(idx, 1);
                      onUpdate({ skills: newSkills });
                    }}
                    className="text-softer hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input 
                id="skill-input"
                className="flex-1 h-12 px-5 rounded-2xl border-none outline-none bg-soft font-medium transition-all focus:ring-2 focus:ring-[var(--secondary)]"
                placeholder="Enter a skill (e.g. JavaScript)"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = (e.target as HTMLInputElement).value.trim();
                    if (val && !draft.skills.includes(val)) {
                      onUpdate({ skills: [...draft.skills, val] });
                      (e.target as HTMLInputElement).value = '';
                    }
                  }
                }}
              />
              <button 
                onClick={() => {
                  const el = document.getElementById('skill-input') as HTMLInputElement;
                  const val = el.value.trim();
                  if (val && !draft.skills.includes(val)) {
                    onUpdate({ skills: [...draft.skills, val] });
                    el.value = '';
                  }
                }}
                className="h-12 w-12 flex items-center justify-center rounded-2xl bg-[var(--primary)] text-white shadow-premium hover:scale-105 transition-all"
              >
                <Plus size={24} />
              </button>
            </div>
          </div>
        );

      case 'Projects':
        return (
          <div className="space-y-8">
            {draft.projects.map((proj, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-soft relative group">
                <button 
                  onClick={() => {
                    const newProj = [...draft.projects];
                    newProj.splice(idx, 1);
                    onUpdate({ projects: newProj });
                  }}
                  className="absolute top-4 right-4 p-2 text-softer hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
                
                <Field 
                  label="Project Name" 
                  value={proj.name} 
                  onChange={v => {
                    const newProj = [...draft.projects];
                    newProj[idx] = { ...proj, name: v };
                    onUpdate({ projects: newProj });
                  }} 
                />
                <div className="mt-6">
                  <Field 
                    label="Project Link (Optional)" 
                    value={proj.link || ''} 
                    onChange={v => {
                      const newProj = [...draft.projects];
                      newProj[idx] = { ...proj, link: v };
                      onUpdate({ projects: newProj });
                    }} 
                  />
                </div>
                <div className="mt-6">
                  <TextArea 
                    label="Description" 
                    value={proj.description} 
                    onChange={v => {
                      const newProj = [...draft.projects];
                      newProj[idx] = { ...proj, description: v };
                      onUpdate({ projects: newProj });
                    }} 
                  />
                </div>
              </div>
            ))}
            <button 
              onClick={() => onUpdate({ 
                projects: [...draft.projects, { name: '', description: '' }] 
              })}
              className="w-full py-4 border-2 border-dashed border-soft rounded-2xl text-soft font-bold flex items-center justify-center gap-2 hover:border-[var(--secondary)] hover:text-[var(--secondary)] transition-all"
            >
              <Plus size={20} />
              Add Project
            </button>
          </div>
        );

      case 'Certifications':
        return (
          <div className="space-y-8">
            {draft.certifications.map((cert, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-soft relative group">
                <button 
                  onClick={() => {
                    const newCert = [...draft.certifications];
                    newCert.splice(idx, 1);
                    onUpdate({ certifications: newCert });
                  }}
                  className="absolute top-4 right-4 p-2 text-softer hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Field 
                    label="Certification Name" 
                    value={cert.name} 
                    onChange={v => {
                      const newCert = [...draft.certifications];
                      newCert[idx] = { ...cert, name: v };
                      onUpdate({ certifications: newCert });
                    }} 
                  />
                  <Field 
                    label="Issuer" 
                    value={cert.issuer} 
                    onChange={v => {
                      const newCert = [...draft.certifications];
                      newCert[idx] = { ...cert, issuer: v };
                      onUpdate({ certifications: newCert });
                    }} 
                  />
                </div>
                <div className="mt-6">
                  <Field 
                    label="Date (Optional)" 
                    value={cert.date || ''} 
                    onChange={v => {
                      const newCert = [...draft.certifications];
                      newCert[idx] = { ...cert, date: v };
                      onUpdate({ certifications: newCert });
                    }} 
                  />
                </div>
              </div>
            ))}
            <button 
              onClick={() => onUpdate({ 
                certifications: [...draft.certifications, { name: '', issuer: '' }] 
              })}
              className="w-full py-4 border-2 border-dashed border-soft rounded-2xl text-soft font-bold flex items-center justify-center gap-2 hover:border-[var(--secondary)] hover:text-[var(--secondary)] transition-all"
            >
              <Plus size={20} />
              Add Certification
            </button>
          </div>
        );

      case 'Languages':
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-3">
              {draft.languages.map((lang, idx) => (
                <div key={idx} className="flex items-center gap-2 px-4 py-2 bg-soft rounded-xl text-sm font-bold text-[var(--primary)]">
                  {lang}
                  <button 
                    onClick={() => {
                      const newLangs = [...draft.languages];
                      newLangs.splice(idx, 1);
                      onUpdate({ languages: newLangs });
                    }}
                    className="text-softer hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input 
                id="language-input"
                className="flex-1 h-12 px-5 rounded-2xl border-none outline-none bg-soft font-medium transition-all focus:ring-2 focus:ring-[var(--secondary)]"
                placeholder="Enter a language (e.g. French)"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = (e.target as HTMLInputElement).value.trim();
                    if (val && !draft.languages.includes(val)) {
                      onUpdate({ languages: [...draft.languages, val] });
                      (e.target as HTMLInputElement).value = '';
                    }
                  }
                }}
              />
              <button 
                onClick={() => {
                  const el = document.getElementById('language-input') as HTMLInputElement;
                  const val = el.value.trim();
                  if (val && !draft.languages.includes(val)) {
                    onUpdate({ languages: [...draft.languages, val] });
                    el.value = '';
                  }
                }}
                className="h-12 w-12 flex items-center justify-center rounded-2xl bg-[var(--primary)] text-white shadow-premium hover:scale-105 transition-all"
              >
                <Plus size={24} />
              </button>
            </div>
          </div>
        );

      case 'References':
        return (
          <div className="space-y-8">
            {draft.references.map((ref, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-soft relative group">
                <button 
                  onClick={() => {
                    const newRefs = [...draft.references];
                    newRefs.splice(idx, 1);
                    onUpdate({ references: newRefs });
                  }}
                  className="absolute top-4 right-4 p-2 text-softer hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Field 
                    label="Reference Name" 
                    value={ref.name} 
                    onChange={v => {
                      const newRefs = [...draft.references];
                      newRefs[idx] = { ...ref, name: v };
                      onUpdate({ references: newRefs });
                    }} 
                    placeholder="John Doe"
                  />
                  <Field 
                    label="Phone (Optional)" 
                    value={ref.phone || ''} 
                    onChange={v => {
                      const newRefs = [...draft.references];
                      newRefs[idx] = { ...ref, phone: v };
                      onUpdate({ references: newRefs });
                    }} 
                    placeholder="+234..."
                  />
                </div>
              </div>
            ))}
            <button 
              onClick={() => onUpdate({ 
                references: [...draft.references, { name: '', phone: '' }] 
              })}
              className="w-full py-4 border-2 border-dashed border-soft rounded-2xl text-soft font-bold flex items-center justify-center gap-2 hover:border-[var(--secondary)] hover:text-[var(--secondary)] transition-all"
            >
              <Plus size={20} />
              Add Reference
            </button>
          </div>
        );

      case 'Hobbies':
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-3">
              {draft.hobbies.map((hobby, idx) => (
                <div key={idx} className="flex items-center gap-2 px-4 py-2 bg-soft rounded-xl text-sm font-bold text-[var(--primary)]">
                  {hobby}
                  <button 
                    onClick={() => {
                      const newHobbies = [...draft.hobbies];
                      newHobbies.splice(idx, 1);
                      onUpdate({ hobbies: newHobbies });
                    }}
                    className="text-softer hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input 
                id="hobby-input"
                className="flex-1 h-12 px-5 rounded-2xl border-none outline-none bg-soft font-medium transition-all focus:ring-2 focus:ring-[var(--secondary)]"
                placeholder="Enter a hobby (e.g. Chess)"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = (e.target as HTMLInputElement).value.trim();
                    if (val && !draft.hobbies.includes(val)) {
                      onUpdate({ hobbies: [...draft.hobbies, val] });
                      (e.target as HTMLInputElement).value = '';
                    }
                  }
                }}
              />
              <button 
                onClick={() => {
                  const el = document.getElementById('hobby-input') as HTMLInputElement;
                  const val = el.value.trim();
                  if (val && !draft.hobbies.includes(val)) {
                    onUpdate({ hobbies: [...draft.hobbies, val] });
                    el.value = '';
                  }
                }}
                className="h-12 w-12 flex items-center justify-center rounded-2xl bg-[var(--primary)] text-white shadow-premium hover:scale-105 transition-all"
              >
                <Plus size={20} />
              </button>
            </div>
          </div>
        );

      case 'Social Links':
        return (
          <div className="space-y-8">
            {draft.social_links.map((link, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-soft relative group">
                <button 
                  onClick={() => {
                    const newLinks = [...draft.social_links];
                    newLinks.splice(idx, 1);
                    onUpdate({ social_links: newLinks });
                  }}
                  className="absolute top-4 right-4 p-2 text-softer hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SelectField 
                    label="Platform" 
                    value={link.platform} 
                    onChange={v => {
                      const newLinks = [...draft.social_links];
                      newLinks[idx] = { ...link, platform: v };
                      onUpdate({ social_links: newLinks });
                    }} 
                    options={['LinkedIn', 'GitHub', 'X (Twitter)', 'Portfolio', 'Behance', 'Dribbble', 'Medium', 'Stack Overflow', 'Instagram', 'Facebook']}
                  />
                  <Field 
                    label="Profile URL" 
                    value={link.url} 
                    onChange={v => {
                      const newLinks = [...draft.social_links];
                      newLinks[idx] = { ...link, url: v };
                      onUpdate({ social_links: newLinks });
                    }} 
                    placeholder="https://..."
                  />
                </div>
              </div>
            ))}
            <button 
              onClick={() => onUpdate({ 
                social_links: [...draft.social_links, { platform: '', url: '' }] 
              })}
              className="w-full py-4 border-2 border-dashed border-soft rounded-2xl text-soft font-bold flex items-center justify-center gap-2 hover:border-[var(--secondary)] hover:text-[var(--secondary)] transition-all"
            >
              <Plus size={20} />
              Add Social Link
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-black text-[var(--primary)]">{section}</h2>
        <p className="text-sm text-softer mt-1">Provide your {section.toLowerCase()} details below.</p>
      </div>
      {renderSection()}
    </div>
  );
}

function Field({ label, value, onChange, placeholder, error }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; error?: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-black uppercase tracking-widest text-softer">{label}</label>
      <input 
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`h-12 px-6 rounded-xl border-none outline-none bg-soft font-bold text-[var(--primary)] transition-all focus:ring-2 focus:ring-[var(--secondary)] placeholder:text-blue-200/50 ${error ? 'ring-2 ring-red-500 bg-red-50' : ''}`}
      />
      {error && error.length > 0 && (
        <span className="text-xs font-bold text-red-500 mt-1">{error[0]}</span>
      )}
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder, rows = 4, error }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; error?: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-black uppercase tracking-widest text-softer">{label}</label>
      <textarea 
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={`px-6 py-4 rounded-xl border-none outline-none bg-soft font-bold text-[var(--primary)] transition-all focus:ring-2 focus:ring-[var(--secondary)] placeholder:text-blue-200/50 resize-none ${error ? 'ring-2 ring-red-500 bg-red-50' : ''}`}
      />
      {error && error.length > 0 && (
        <span className="text-xs font-bold text-red-500 mt-1">{error[0]}</span>
      )}
    </div>
  );
}
function SelectField({ label, value, onChange, options, error }: { label: string; value: string; onChange: (v: string) => void; options: string[]; error?: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-black uppercase tracking-widest text-softer">{label}</label>
      <select 
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        className={`h-12 px-6 rounded-xl border-none outline-none bg-soft font-bold text-[var(--primary)] transition-all focus:ring-2 focus:ring-[var(--secondary)] appearance-none cursor-pointer ${error ? 'ring-2 ring-red-500 bg-red-50' : ''}`}
      >
        <option value="" disabled>Select Platform</option>
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
        <option value="Other">Other</option>
      </select>
      {error && error.length > 0 && (
        <span className="text-xs font-bold text-red-500 mt-1">{error[0]}</span>
      )}
    </div>
  );
}
