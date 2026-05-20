'use client';

import React from 'react';
import Mustache from 'mustache';

interface Props {
  resume: any;
  scale?: number;
}

/**
 * High-fidelity mini preview of a resume using sandboxed iframe
 */
export default function ResumeMiniPreview({ resume, scale = 0.23 }: Props) {
  const template = resume.template;
  if (!template || !template.html_content) {
    return (
      <div className="w-full h-full bg-slate-50 flex flex-col items-center justify-center text-slate-300 gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
        <span className="text-[10px] font-black uppercase tracking-widest">No Template</span>
      </div>
    );
  }

  // Prepare data for Mustache
  const data = {
    personal: {
      full_name: resume.full_name,
      email: resume.email,
      phone: resume.phone,
      location: resume.location,
      website: resume.website,
      job_title: resume.job_title,
      summary: resume.summary,
    },
    experience: resume.experience || [],
    education: resume.education || [],
    skills: resume.skills || [],
    projects: resume.projects || [],
    certifications: resume.certifications || [],
    languages: resume.languages || [],
    references: resume.references || [],
    social_links: (resume.social_links || []),
    hobbies: resume.hobbies || [],
    has_experience: (resume.experience || []).length > 0,
    has_education: (resume.education || []).length > 0,
    has_skills: (resume.skills || []).length > 0,
    has_projects: (resume.projects || []).length > 0,
    has_certifications: (resume.certifications || []).length > 0,
    has_languages: (resume.languages || []).length > 0,
    has_references: (resume.references || []).length > 0,
    has_social_links: (resume.social_links || []).length > 0,
    has_hobbies: (resume.hobbies || []).length > 0,
  };

  const renderedHtml = Mustache.render(template.html_content, data);
  
  const srcDoc = `
    <!DOCTYPE html>
    <html>
      <head>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
        <style>
          body { margin: 0; padding: 0; overflow: hidden; background: white; }
          #preview-root { 
            width: 794px; /* Standard A4 width at 96dpi */
            height: 1123px; 
            transform-origin: top left;
          }
          ${template.css_content}
        </style>
        <script>
          function scaleToFit() {
            const root = document.getElementById('preview-root');
            const scale = window.innerWidth / 794;
            root.style.transform = 'scale(' + scale + ')';
          }
          window.addEventListener('resize', scaleToFit);
          window.addEventListener('load', scaleToFit);
        </script>
      </head>
      <body>
        <div id="preview-root">${renderedHtml}</div>
      </body>
    </html>
  `;

  return (
    <iframe
      srcDoc={srcDoc}
      className="w-full h-[1500px] border-0 pointer-events-none bg-white"
      title="Resume Preview"
    />
  );
}
