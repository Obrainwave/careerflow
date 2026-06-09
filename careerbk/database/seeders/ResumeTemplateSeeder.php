<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\ResumeTemplate;

class ResumeTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $templates = [

            // ─────────────────────────────────────────────
            // 1. MODERN PROFESSIONAL (ID 1)
            // ─────────────────────────────────────────────
            [
                'name'        => 'Modern Professional',
                'description' => 'A clean, modern design optimized for readability and high-impact layouts.',
                'is_active'   => true,
                'version'     => 1,
                'metadata'    => ['primary_color' => '#0f172a', 'font_family' => 'Inter, sans-serif'],
                'html_content' => <<<'HTML'
<div class="resume-container">
  <header>
    <h1>{{ personal.full_name }}</h1>
    <p class="tagline">{{ personal.job_title }}</p>
    <div class="contact-info">
      {{ personal.email }} | {{ personal.phone }} | {{ personal.location }}{{#personal.website}} | {{ personal.website }}{{/personal.website}}
    </div>
  </header>

  {{#personal.summary}}
  <section>
    <h2>Professional Profile</h2>
    <p>{{ personal.summary }}</p>
  </section>
  {{/personal.summary}}

  {{#has_experience}}
  <section>
    <h2>Work Experience</h2>
    {{#experience}}
    <div class="item">
      <div class="item-header">
        <strong>{{ role }}</strong> at {{ company }}
        <span class="date">{{ from }} - {{ to }}</span>
      </div>
      <p>{{ description }}</p>
    </div>
    {{/experience}}
  </section>
  {{/has_experience}}

  {{#has_education}}
  <section>
    <h2>Education</h2>
    {{#education}}
    <div class="item">
      <strong>{{ degree }}</strong>, {{ institution }}
      <span class="date">{{ from }} - {{ to }}</span>
    </div>
    {{/education}}
  </section>
  {{/has_education}}

  {{#has_skills}}
  <section>
    <h2>Expertise</h2>
    <div class="skills-grid">
      {{#skills}}
      <span class="skill-tag">{{ . }}</span>
      {{/skills}}
    </div>
  </section>
  {{/has_skills}}

  {{#has_projects}}
  <section>
    <h2>Projects</h2>
    {{#projects}}
    <div class="item">
      <strong>{{ name }}</strong>{{#link}} — <a href="{{ link }}">{{ link }}</a>{{/link}}
      <p>{{ description }}</p>
    </div>
    {{/projects}}
  </section>
  {{/has_projects}}

  {{#has_certifications}}
  <section>
    <h2>Certifications</h2>
    <div class="skills-grid">
      {{#certifications}}
      <span class="skill-tag">{{ name }} ({{ issuer }})</span>
      {{/certifications}}
    </div>
  </section>
  {{/has_certifications}}

  {{#has_languages}}
  <section>
    <h2>Languages</h2>
    <div class="skills-grid">
      {{#languages}}
      <span class="skill-tag">{{ . }}</span>
      {{/languages}}
    </div>
  </section>
  {{/has_languages}}

  {{#has_references}}
  <section>
    <h2>References</h2>
    {{#references}}
    <div class="item">
      <strong>{{ name }}</strong> {{#phone}} — {{ phone }}{{/phone}}
    </div>
    {{/references}}
  </section>
  {{/has_references}}

  {{#has_social_links}}
  <section>
    <h2>Social Links</h2>
    <div class="skills-grid">
      {{#social_links}}
      <span class="skill-tag"><a href="{{ url }}" style="text-decoration:none; color:inherit;">{{ platform }}</a></span>
      {{/social_links}}
    </div>
  </section>
  {{/has_social_links}}

  {{#has_hobbies}}
  <section>
    <h2>Hobbies</h2>
    <div class="skills-grid">
      {{#hobbies}}
      <span class="skill-tag">{{ . }}</span>
      {{/hobbies}}
    </div>
  </section>
  {{/has_hobbies}}
</div>
HTML,
                'css_content' => <<<'CSS'
.resume-container { padding: 50px; color: #334155; font-family: Inter, sans-serif; }
header { border-bottom: 3px solid #0f172a; padding-bottom: 20px; margin-bottom: 30px; }
h1 { font-size: 32px; font-weight: 900; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: -0.02em; }
.tagline { font-size: 18px; font-weight: 600; color: #64748b; margin: 5px 0 0; }
.contact-info { font-size: 12px; color: #94a3b8; margin-top: 10px; font-weight: 500; }
h2 { font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin: 30px 0 15px; }
.item { margin-bottom: 15px; }
.item-header { display: flex; justify-content: space-between; font-size: 14px; }
.date { color: #94a3b8; font-size: 12px; }
p { font-size: 13px; line-height: 1.6; color: #475569; margin: 5px 0; }
.skills-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.skill-tag { background: #f1f5f9; color: #475569; padding: 4px 12px; rounded: 6px; font-size: 11px; font-weight: 600; border-radius: 6px; }
CSS,
            ],

            // ─────────────────────────────────────────────
            // 2. CLASSIC (ID 3)
            // ─────────────────────────────────────────────
            [
                'name'        => 'Classic',
                'description' => 'A timeless two-column layout with navy accents and serif headings. Ideal for corporate roles.',
                'is_active'   => true,
                'version'     => 1,
                'metadata'    => ['primary_color' => '#1e3a5f', 'font_family' => 'Georgia, serif'],
                'html_content' => <<<'HTML'
<div class="resume">
  <div class="sidebar">
    <div class="profile">
      <h1>{{ personal.full_name }}</h1>
      <p class="title">{{ personal.job_title }}</p>
    </div>

    <div class="contact-block">
      <h2>Contact</h2>
      {{#personal.email}}<p>✉ {{ personal.email }}</p>{{/personal.email}}
      {{#personal.phone}}<p>☎ {{ personal.phone }}</p>{{/personal.phone}}
      {{#personal.location}}<p>📍 {{ personal.location }}</p>{{/personal.location}}
      {{#personal.website}}<p>🌐 {{ personal.website }}</p>{{/personal.website}}
    </div>

    {{#has_skills}}
    <div class="skills-block">
      <h2>Skills</h2>
      <ul>
        {{#skills}}<li>{{ . }}</li>{{/skills}}
      </ul>
    </div>
    {{/has_skills}}

    {{#has_languages}}
    <div class="languages-block">
      <h2>Languages</h2>
      <ul>
        {{#languages}}<li>{{ . }}</li>{{/languages}}
      </ul>
    </div>
    {{/has_languages}}

    {{#has_certifications}}
    <div class="cert-block">
      <h2>Certifications</h2>
      {{#certifications}}
        <div class="cert-item">
          <strong>{{ name }}</strong>
          <span>{{ issuer }}{{#date}} · {{ date }}{{/date}}</span>
        </div>
      {{/certifications}}
    </div>
    {{/has_certifications}}
    
    {{#has_references}}
    <div class="ref-block">
      <h2>References</h2>
      {{#references}}
        <div class="ref-item">
          <strong>{{ name }}</strong>
          {{#phone}}<span>{{ phone }}</span>{{/phone}}
        </div>
      {{/references}}
    </div>
    {{/has_references}}

    {{#has_social_links}}
    <div class="skills-block">
      <h2>Social Links</h2>
      <ul>
        {{#social_links}}<li><a href="{{ url }}" style="text-decoration:none; color:inherit;">{{ platform }}</a></li>{{/social_links}}
      </ul>
    </div>
    {{/has_social_links}}

    {{#has_hobbies}}
    <div class="skills-block">
      <h2>Hobbies</h2>
      <ul>
        {{#hobbies}}<li>{{ . }}</li>{{/hobbies}}
      </ul>
    </div>
    {{/has_hobbies}}
  </div>

  <div class="main">
    {{#personal.summary}}
    <section>
      <h2>Profile</h2>
      <p>{{ personal.summary }}</p>
    </section>
    {{/personal.summary}}

    {{#has_experience}}
    <section>
      <h2>Experience</h2>
      {{#experience}}
        <div class="item">
          <div class="item-header">
            <div>
              <strong>{{ role }}</strong>
              <span class="company">{{ company }}</span>
            </div>
            <span class="dates">{{ from }} – {{ to }}</span>
          </div>
          <p>{{ description }}</p>
        </div>
      {{/experience}}
    </section>
    {{/has_experience}}

    {{#has_education}}
    <section>
      <h2>Education</h2>
      {{#education}}
        <div class="item">
          <div class="item-header">
            <div>
              <strong>{{ degree }}</strong>
              <span class="company">{{ institution }}</span>
            </div>
            <span class="dates">{{ from }} – {{ to }}</span>
          </div>
        </div>
      {{/education}}
    </section>
    {{/has_education}}

    {{#has_projects}}
    <section>
      <h2>Projects</h2>
      {{#projects}}
        <div class="item">
          <strong>{{ name }}</strong>{{#link}} — <a href="{{ link }}">{{ link }}</a>{{/link}}
          <p>{{ description }}</p>
        </div>
      {{/projects}}
    </section>
    {{/has_projects}}
  </div>
</div>
HTML,
                'css_content' => <<<'CSS'
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Georgia, serif; font-size: 13px; color: #1a202c; }

.resume { display: flex; min-height: 100vh; }

.sidebar {
  width: 270px;
  min-width: 270px;
  background: #1e3a5f;
  color: #e8edf5;
  padding: 36px 24px;
}
.sidebar h1 { font-size: 22px; font-weight: 800; color: #fff; line-height: 1.2; margin-bottom: 4px; }
.sidebar .title { font-size: 12px; color: #93aac8; margin-bottom: 28px; text-transform: uppercase; letter-spacing: 1px; }
.sidebar h2 { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #93aac8; border-bottom: 1px solid rgba(255,255,255,.1); padding-bottom: 6px; margin: 24px 0 12px; }
.sidebar p { font-size: 12px; color: #c5d3e8; margin-bottom: 6px; line-height: 1.5; }
.sidebar ul { list-style: none; }
.sidebar li { font-size: 12px; color: #c5d3e8; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,.05); }
.cert-item strong { display: block; font-size: 12px; color: #e8edf5; }
.cert-item span { font-size: 11px; color: #93aac8; }
.ref-item strong { display: block; font-size: 12px; color: #e8edf5; margin-top: 8px; }
.ref-item span { font-size: 11px; color: #93aac8; }

.main { flex: 1; padding: 40px 36px; background: #fff; }
.main h2 { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #1e3a5f; border-bottom: 2px solid #1e3a5f; padding-bottom: 6px; margin: 28px 0 14px; }
.main section:first-child h2 { margin-top: 0; }
.main p { font-size: 13px; color: #4a5568; line-height: 1.7; margin-top: 6px; }

.item { margin-bottom: 18px; }
.item-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.item-header strong { font-size: 14px; font-weight: 700; color: #1a202c; display: block; }
.item-header .company { font-size: 12px; color: #718096; display: block; margin-top: 2px; }
.dates { font-size: 11px; color: #a0aec0; white-space: nowrap; font-style: italic; }
a { color: #1e3a5f; }
CSS,
            ],

            // ─────────────────────────────────────────────
            // 3. MODERN MINIMAL (ID 4)
            // ─────────────────────────────────────────────
            [
                'name'        => 'Modern Minimal',
                'description' => 'A clean single-column design with a bold left-border accent and generous whitespace. Great for tech roles.',
                'is_active'   => true,
                'version'     => 1,
                'metadata'    => ['primary_color' => '#6366f1', 'font_family' => 'Inter, sans-serif'],
                'html_content' => <<<'HTML'
<div class="resume">
  <header class="header">
    <div class="name-block">
      <h1>{{ personal.full_name }}</h1>
      <p class="job-title">{{ personal.job_title }}</p>
    </div>
    <div class="contact-row">
      {{#personal.email}}<span>{{ personal.email }}</span>{{/personal.email}}
      {{#personal.phone}}<span>{{ personal.phone }}</span>{{/personal.phone}}
      {{#personal.location}}<span>{{ personal.location }}</span>{{/personal.location}}
      {{#personal.website}}<span><a href="{{ personal.website }}">{{ personal.website }}</a></span>{{/personal.website}}
    </div>
  </header>

  {{#personal.summary}}
  <section class="section">
    <h2 class="section-title">About</h2>
    <p>{{ personal.summary }}</p>
  </section>
  {{/personal.summary}}

  {{#has_experience}}
  <section class="section">
    <h2 class="section-title">Experience</h2>
    {{#experience}}
      <div class="entry">
        <div class="entry-top">
          <div>
            <span class="entry-role">{{ role }}</span>
            <span class="entry-company">{{ company }}</span>
          </div>
          <span class="entry-dates">{{ from }} – {{ to }}</span>
        </div>
        <p>{{ description }}</p>
      </div>
    {{/experience}}
  </section>
  {{/has_experience}}

  {{#has_education}}
  <section class="section">
    <h2 class="section-title">Education</h2>
    {{#education}}
      <div class="entry">
        <div class="entry-top">
          <div>
            <span class="entry-role">{{ degree }}</span>
            <span class="entry-company">{{ institution }}</span>
          </div>
          <span class="entry-dates">{{ from }} – {{ to }}</span>
        </div>
      </div>
    {{/education}}
  </section>
  {{/has_education}}

  {{#has_skills}}
  <section class="section">
    <h2 class="section-title">Skills</h2>
    <div class="tags">
      {{#skills}}<span class="tag">{{ . }}</span>{{/skills}}
    </div>
  </section>
  {{/has_skills}}

  {{#has_projects}}
  <section class="section">
    <h2 class="section-title">Projects</h2>
    {{#projects}}
      <div class="entry">
        <div class="entry-top">
          <span class="entry-role">{{ name }}</span>
          {{#link}}<a href="{{ link }}" class="proj-link">{{ link }}</a>{{/link}}
        </div>
        <p>{{ description }}</p>
      </div>
    {{/projects}}
  </section>
  {{/has_projects}}

  {{#has_certifications}}
  <section class="section">
    <h2 class="section-title">Certifications</h2>
    <div class="tags">
      {{#certifications}}<span class="tag cert-tag">{{ name }} <em>· {{ issuer }}</em></span>{{/certifications}}
    </div>
  </section>
  {{/has_certifications}}

  {{#has_languages}}
  <section class="section">
    <h2 class="section-title">Languages</h2>
    <div class="tags">
      {{#languages}}<span class="tag">{{ . }}</span>{{/languages}}
    </div>
  </section>
  {{/has_languages}}
  
  {{#has_references}}
  <section class="section">
    <h2 class="section-title">References</h2>
    <div class="tags">
      {{#references}}
        <span class="tag"><strong>{{ name }}</strong> {{#phone}}<em>· {{ phone }}</em>{{/phone}}</span>
      {{/references}}
    </div>
  </section>
  {{/has_references}}

  {{#has_social_links}}
  <section class="section">
    <h2 class="section-title">Social Links</h2>
    <div class="tags">
      {{#social_links}}
        <span class="tag"><a href="{{ url }}" style="text-decoration:none; color:inherit;"><strong>{{ platform }}</strong></a></span>
      {{/social_links}}
    </div>
  </section>
  {{/has_social_links}}

  {{#has_hobbies}}
  <section class="section">
    <h2 class="section-title">Hobbies</h2>
    <div class="tags">
      {{#hobbies}}<span class="tag">{{ . }}</span>{{/hobbies}}
    </div>
  </section>
  {{/has_hobbies}}
</div>
HTML,
                'css_content' => <<<'CSS'
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Inter', 'Helvetica Neue', sans-serif; font-size: 13px; color: #1e293b; background: #fff; }

.resume { max-width: 760px; margin: 0 auto; padding: 48px 48px; }

.header { margin-bottom: 36px; padding-bottom: 28px; border-bottom: 2px solid #e2e8f0; }
h1 { font-size: 32px; font-weight: 800; color: #0f172a; letter-spacing: -1px; line-height: 1; margin-bottom: 4px; }
.job-title { font-size: 14px; color: #6366f1; font-weight: 600; margin-bottom: 16px; }
.contact-row { display: flex; flex-wrap: wrap; gap: 6px 16px; }
.contact-row span { font-size: 12px; color: #64748b; position: relative; }
.contact-row span:not(:last-child)::after { content: '·'; position: absolute; right: -10px; color: #cbd5e1; }
.contact-row a { text-decoration: none; color: inherit; }

.section { margin-bottom: 28px; padding-left: 16px; border-left: 3px solid #6366f1; }
.section-title { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 2.5px; color: #6366f1; margin-bottom: 14px; }

.entry { margin-bottom: 16px; }
.entry-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px; }
.entry-role { font-size: 14px; font-weight: 700; color: #0f172a; display: block; }
.entry-company { font-size: 12px; color: #64748b; display: block; margin-top: 1px; }
.entry-dates { font-size: 11px; color: #94a3b8; white-space: nowrap; padding-top: 2px; }
p { font-size: 12.5px; color: #475569; line-height: 1.75; margin-top: 4px; }

.tags { display: flex; flex-wrap: wrap; gap: 6px; }
.tag { font-size: 11px; font-weight: 600; padding: 4px 12px; background: #f1f5f9; color: #334155; border-radius: 6px; border: 1px solid #e2e8f0; }
.tag strong { color: #0f172a; }
.tag em { font-style: normal; color: #6366f1; }
.cert-tag em { font-style: normal; color: #6366f1; }
.proj-link { font-size: 11px; color: #6366f1; }
a { color: #6366f1; }
CSS,
            ],

            // ─────────────────────────────────────────────
            // 4. EXECUTIVE (ID 5)
            // ─────────────────────────────────────────────
            [
                'name'        => 'Executive',
                'description' => 'A bold, full-bleed dark header banner with a two-column body. Commands attention for senior roles.',
                'is_active'   => true,
                'version'     => 1,
                'metadata'    => ['primary_color' => '#0f172a', 'font_family' => 'Inter, sans-serif'],
                'html_content' => <<<'HTML'
<div class="resume">
  <div class="banner">
    <div class="banner-content">
      <div>
        <h1>{{ personal.full_name }}</h1>
        <p class="banner-title">{{ personal.job_title }}</p>
      </div>
      <div class="banner-contact">
        {{#personal.email}}<div>✉ {{ personal.email }}</div>{{/personal.email}}
        {{#personal.phone}}<div>☎ {{ personal.phone }}</div>{{/personal.phone}}
        {{#personal.location}}<div>📍 {{ personal.location }}</div>{{/personal.location}}
        {{#personal.website}}<div>🌐 {{ personal.website }}</div>{{/personal.website}}
      </div>
    </div>
  </div>

  <div class="body">
    <div class="col-main">
      {{#personal.summary}}
      <section>
        <h2>Executive Summary</h2>
        <p>{{ personal.summary }}</p>
      </section>
      {{/personal.summary}}

      {{#has_experience}}
      <section>
        <h2>Career History</h2>
        {{#experience}}
          <div class="item">
            <div class="item-row">
              <div>
                <strong>{{ role }}</strong>
                <span class="co">{{ company }}</span>
              </div>
              <span class="dates">{{ from }} – {{ to }}</span>
            </div>
            <p>{{ description }}</p>
          </div>
        {{/experience}}
      </section>
      {{/has_experience}}

      {{#has_projects}}
      <section>
        <h2>Key Projects</h2>
        {{#projects}}
          <div class="item">
            <strong>{{ name }}</strong>{{#link}} — <a href="{{ link }}">{{ link }}</a>{{/link}}
            <p>{{ description }}</p>
          </div>
        {{/projects}}
      </section>
      {{/has_projects}}
    </div>

    <div class="col-side">
      {{#has_education}}
      <section>
        <h2>Education</h2>
        {{#education}}
          <div class="side-item">
            <strong>{{ degree }}</strong>
            <span>{{ institution }}</span>
            <span class="dates">{{ from }} – {{ to }}</span>
          </div>
        {{/education}}
      </section>
      {{/has_education}}

      {{#has_skills}}
      <section>
        <h2>Skills</h2>
        <div class="tag-list">
          {{#skills}}<span class="tag">{{ . }}</span>{{/skills}}
        </div>
      </section>
      {{/has_skills}}

      {{#has_certifications}}
      <section>
        <h2>Certifications</h2>
        {{#certifications}}
          <div class="side-item">
            <strong>{{ name }}</strong>
            <span>{{ issuer }}</span>
          </div>
        {{/certifications}}
      </section>
      {{/has_certifications}}

      {{#has_languages}}
      <section>
        <h2>Languages</h2>
        <div class="tag-list">
          {{#languages}}<span class="tag">{{ . }}</span>{{/languages}}
        </div>
      </section>
      {{/has_languages}}
      
      {{#has_references}}
      <section>
        <h2>References</h2>
        {{#references}}
          <div class="side-item">
            <strong>{{ name }}</strong>
            {{#phone}}<span>{{ phone }}</span>{{/phone}}
          </div>
        {{/references}}
      </section>
      {{/has_references}}

      {{#has_social_links}}
      <section>
        <h2>Social Links</h2>
        <div class="tag-list">
          {{#social_links}}<span class="tag"><a href="{{ url }}" style="text-decoration:none; color:inherit;">{{ platform }}</a></span>{{/social_links}}
        </div>
      </section>
      {{/has_social_links}}

      {{#has_hobbies}}
      <section>
        <h2>Hobbies</h2>
        <div class="tag-list">
          {{#hobbies}}<span class="tag">{{ . }}</span>{{/hobbies}}
        </div>
      </section>
      {{/has_hobbies}}
    </div>
  </div>
</div>
HTML,
                'css_content' => <<<'CSS'
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Inter', 'Helvetica Neue', sans-serif; font-size: 13px; color: #1e293b; background: #fff; }

.resume { min-height: 100vh; }

.banner { background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 48px; }
.banner-content { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; }
h1 { font-size: 36px; font-weight: 900; color: #fff; letter-spacing: -1.5px; line-height: 1; margin-bottom: 6px; }
.banner-title { font-size: 14px; color: #93c5fd; font-weight: 500; letter-spacing: 0.5px; }
.banner-contact { text-align: right; }
.banner-contact div { font-size: 12px; color: #cbd5e1; margin-bottom: 4px; }

.body { display: grid; grid-template-columns: 1fr 260px; gap: 0; }

.col-main { padding: 36px 40px; border-right: 1px solid #f1f5f9; }
.col-main section { margin-bottom: 28px; }
.col-main h2 { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #1e3a5f; border-bottom: 2px solid #dbeafe; padding-bottom: 6px; margin-bottom: 16px; }

.col-side { padding: 36px 28px; background: #f8fafc; }
.col-side section { margin-bottom: 24px; }
.col-side h2 { font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 12px; }

.item { margin-bottom: 18px; }
.item-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 5px; }
.item-row strong { font-size: 14px; font-weight: 700; color: #0f172a; display: block; }
.item-row .co { font-size: 12px; color: #64748b; }
.dates { font-size: 11px; color: #94a3b8; white-space: nowrap; font-style: italic; }
p { font-size: 12.5px; color: #475569; line-height: 1.75; }

.side-item { margin-bottom: 12px; }
.side-item strong { font-size: 13px; font-weight: 700; color: #0f172a; display: block; }
.side-item span { font-size: 11px; color: #64748b; display: block; margin-top: 1px; }
.side-item .dates { margin-top: 2px; }

.tag-list { display: flex; flex-wrap: wrap; gap: 5px; }
.tag { font-size: 11px; font-weight: 600; padding: 3px 10px; background: #fff; color: #334155; border-radius: 6px; border: 1px solid #e2e8f0; }
a { color: #1e3a5f; }
CSS,
            ],
        ];

        foreach ($templates as $data) {
            ResumeTemplate::updateOrCreate(
                ['name' => $data['name']],
                $data
            );
        }

        $this->command->info('✅ Seeded ' . count($templates) . ' resume templates with full section support.');
    }
}
