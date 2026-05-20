'use client';

import React from 'react';
import { 
  User, 
  GraduationCap, 
  Briefcase, 
  Wrench, 
  FolderGit2, 
  Award, 
  Languages, 
  Users,
  Layout,
  Heart,
  Share2
} from 'lucide-react';
import { Section } from '../page';

interface ResumeSidebarProps {
  activeSection: Section;
  onSectionChange: (section: Section) => void;
}

const sections: { id: Section; icon: any }[] = [
  { id: 'Template', icon: Layout },
  { id: 'Personal Info', icon: User },
  { id: 'Education', icon: GraduationCap },
  { id: 'Experience', icon: Briefcase },
  { id: 'Skills', icon: Wrench },
  { id: 'Projects', icon: FolderGit2 },
  { id: 'Certifications', icon: Award },
  { id: 'Languages', icon: Languages },
  { id: 'References', icon: Users },
  { id: 'Hobbies', icon: Heart },
  { id: 'Social Links', icon: Share2 },
];

export default function ResumeSidebar({ activeSection, onSectionChange }: ResumeSidebarProps) {
  return (
    <div className="flex flex-col gap-2">
      {sections.map((section) => {
        const Icon = section.icon;
        const isActive = activeSection === section.id;
        
        return (
          <button
            key={section.id}
            onClick={() => onSectionChange(section.id)}
            className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
              isActive 
                ? 'bg-white shadow-premium text-[var(--secondary)] border border-blue-50' 
                : 'text-soft hover:bg-soft hover:text-[var(--primary)]'
            }`}
          >
            <div className={`transition-colors ${isActive ? 'text-[var(--secondary)]' : 'text-softer'}`}>
              <Icon size={20} />
            </div>
            {section.id}
          </button>
        );
      })}
    </div>
  );
}
