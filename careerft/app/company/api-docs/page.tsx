'use client';

import React, { useState } from 'react';
import { BookOpen, Copy, Code, CheckCircle2, Server, Key } from 'lucide-react';

const ENDPOINTS = [
  {
    title: 'Get Jobs',
    method: 'GET',
    path: '/api/v1/jobs',
    description: 'Fetch a paginated list of public job postings. Excludes the job description.',
    parameters: [
      { name: 'category', type: 'string', desc: 'Category slug' },
      { name: 'q', type: 'string', desc: 'Keyword search' },
      { name: 'date_from', type: 'string', desc: 'Format: YYYY-MM-DD' },
      { name: 'date_to', type: 'string', desc: 'Format: YYYY-MM-DD' },
      { name: 'page', type: 'integer', desc: 'Page number for pagination' }
    ],
    exampleResponse: `{
  "current_page": 1,
  "data": [
    {
      "id": 1,
      "title": "Senior Software Engineer",
      "slug": "senior-software-engineer",
      "location": "Remote",
      "job_type": "Full-time",
      "category": {
        "name": "Engineering",
        "slug": "engineering"
      }
    }
  ],
  "total": 50
}`
  },
  {
    title: 'Get Blogs',
    method: 'GET',
    path: '/api/v1/blogs',
    description: 'Fetch a paginated list of published blogs. Excludes the actual HTML blog content.',
    parameters: [
      { name: 'category', type: 'string', desc: 'Category slug' },
      { name: 'q', type: 'string', desc: 'Keyword search' },
      { name: 'date_from', type: 'string', desc: 'Format: YYYY-MM-DD' },
      { name: 'date_to', type: 'string', desc: 'Format: YYYY-MM-DD' },
      { name: 'page', type: 'integer', desc: 'Page number for pagination' }
    ],
    exampleResponse: `{
  "current_page": 1,
  "data": [
    {
      "id": 1,
      "title": "10 Interview Tips",
      "slug": "10-interview-tips",
      "excerpt": "A brief overview of how to ace your interview...",
      "read_time": "5 min",
      "image": "url-to-image.jpg",
      "category": {
        "name": "Career Advice",
        "slug": "career-advice"
      }
    }
  ],
  "total": 24
}`
  },
  {
    title: 'Get Categories',
    method: 'GET',
    path: '/api/v1/categories',
    description: 'Fetch categories, optionally filtered by the type of content they belong to.',
    parameters: [
      { name: 'type', type: 'string', desc: 'Can be "job" or "blog"' }
    ],
    exampleResponse: `[
  {
    "id": 1,
    "name": "Engineering",
    "slug": "engineering",
    "type": "job"
  },
  {
    "id": 2,
    "name": "Career Advice",
    "slug": "career-advice",
    "type": "blog"
  }
]`
  }
];

export default function ApiDocsPage() {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-soft pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-[var(--primary)] flex items-center gap-3">
            <BookOpen className="text-[var(--secondary)]" size={32} />
            Developer API Documentation
          </h1>
          <p className="text-sm text-soft mt-1 font-semibold max-w-2xl">
            Integrate CareerFlow data directly into your own applications. Use your generated API keys to fetch jobs, blogs, and categories securely.
          </p>
        </div>
      </div>

      {/* Authentication Section */}
      <div className="bg-white rounded-2xl border border-soft p-6 md:p-8 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-[var(--primary)] flex items-center gap-2">
          <Key className="text-[var(--secondary)]" size={20} />
          Authentication
        </h2>
        <p className="text-sm text-soft font-semibold leading-relaxed">
          All requests to CareerFlow API endpoints must be authenticated using a Bearer token. You can generate your API Key from the <strong>Company Settings &gt; API Access</strong> tab. Include the key in the HTTP <code className="bg-soft/10 text-[var(--primary)] px-1.5 py-0.5 rounded-md">Authorization</code> header.
        </p>
        <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
          <pre className="text-sm text-slate-300 font-mono">
            <span className="text-slate-500">Authorization:</span> Bearer &lt;YOUR_API_KEY&gt;
          </pre>
        </div>
      </div>

      {/* Base URL */}
      <div className="bg-white rounded-2xl border border-soft p-6 md:p-8 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-[var(--primary)] flex items-center gap-2">
          <Server className="text-[var(--secondary)]" size={20} />
          Base URL
        </h2>
        <div className="flex items-center gap-3 bg-soft/10 p-4 rounded-xl border border-soft/50">
          <code className="text-sm text-[var(--primary)] font-bold flex-1 break-all">
            https://career.zuqolab.com
          </code>
          <span className="text-xs text-soft font-semibold hidden md:block">Prepend this to all endpoint paths.</span>
        </div>
      </div>

      {/* Endpoints */}
      <div className="space-y-6">
        <h2 className="text-xl font-black text-[var(--primary)] flex items-center gap-2">
          <Code className="text-[var(--secondary)]" size={24} />
          Endpoints
        </h2>

        {ENDPOINTS.map((endpoint, idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-soft overflow-hidden shadow-sm group">
            {/* Endpoint Header */}
            <div className="border-b border-soft p-5 md:p-6 bg-soft/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-md font-black text-[var(--primary)]">{endpoint.title}</h3>
                <p className="text-xs text-soft font-semibold">{endpoint.description}</p>
              </div>
              <div className="flex items-center gap-3 bg-white px-3 py-2 rounded-lg border border-soft/50 shadow-sm self-start md:self-auto shrink-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-green-600 bg-green-50 px-2 py-0.5 rounded">
                  {endpoint.method}
                </span>
                <code className="text-xs font-bold text-[var(--primary)] font-mono">{endpoint.path}</code>
              </div>
            </div>

            <div className="p-5 md:p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Parameters */}
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-[var(--primary)]">Query Parameters</h4>
                {endpoint.parameters.length > 0 ? (
                  <div className="border border-soft rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-soft/10">
                          <th className="text-[10px] font-black uppercase tracking-wider text-soft px-4 py-3 border-b border-soft">Parameter</th>
                          <th className="text-[10px] font-black uppercase tracking-wider text-soft px-4 py-3 border-b border-soft">Type</th>
                          <th className="text-[10px] font-black uppercase tracking-wider text-soft px-4 py-3 border-b border-soft">Description</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs font-semibold text-[var(--primary)]">
                        {endpoint.parameters.map((param, pIdx) => (
                          <tr key={pIdx} className="border-b border-soft/50 last:border-0 hover:bg-soft/5">
                            <td className="px-4 py-3"><code className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded font-mono">{param.name}</code></td>
                            <td className="px-4 py-3 text-soft">{param.type}</td>
                            <td className="px-4 py-3">{param.desc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-soft font-semibold">No parameters required.</p>
                )}
              </div>

              {/* Example Response */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[var(--primary)]">Example Response</h4>
                  <button
                    onClick={() => handleCopy(endpoint.exampleResponse, idx)}
                    className="text-xs font-bold text-[var(--secondary)] hover:text-[var(--secondary)]/80 flex items-center gap-1.5 transition-colors"
                  >
                    {copiedIndex === idx ? <CheckCircle2 size={14} className="text-green-600" /> : <Copy size={14} />}
                    {copiedIndex === idx ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <div className="bg-[#0f172a] rounded-xl overflow-hidden relative shadow-sm">
                  <div className="absolute top-0 left-0 right-0 h-8 bg-[#1e293b] flex items-center px-4 gap-2 border-b border-slate-700/50">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/80"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/80"></div>
                    <span className="text-[10px] text-slate-400 font-mono ml-2">response.json</span>
                  </div>
                  <pre className="p-4 pt-12 text-[11px] leading-relaxed text-slate-300 font-mono overflow-x-auto custom-scrollbar">
                    <code>{endpoint.exampleResponse}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
