<?php

namespace App\Jobs;

use App\Events\ResumePdfReady;
use App\Events\ResumePdfProgress;
use App\Models\Resume;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use App\Services\BrevoService;

class GenerateResumePdf implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $timeout = 120;

    public function __construct(public Resume $resume)
    {
    }

    public function handle(): void
    {
        $resume = $this->resume;
        $resume->update(['status' => 'processing']);
        
        $this->safeBroadcast(new ResumePdfProgress($resume, 10, 'Initializing generation engine...'));

        try {
            // Build the HTML for the resume
            $html = $this->buildHtml($resume);
            $this->safeBroadcast(new ResumePdfProgress($resume, 30, 'Templates applied. Rendering PDF...'));

            $filename = "resumes/resume_{$resume->id}.pdf";

            // Use the browserless /pdf HTTP endpoint directly.
            $browserlessUrl = rtrim(config('services.browserless.url', 'http://browserless:3000'), '/');

            $response = Http::timeout(90)
                ->withHeaders(['Content-Type' => 'application/json'])
                ->post("{$browserlessUrl}/pdf", [
                    'html' => $html,
                    'options' => [
                        'format'          => 'A4',
                        'printBackground' => true,
                        'margin' => [
                            'top'    => '10mm',
                            'right'  => '10mm',
                            'bottom' => '10mm',
                            'left'   => '10mm',
                        ],
                    ],
                ]);

            if (!$response->successful()) {
                throw new \RuntimeException(
                     "Browserless returned HTTP {$response->status()}: " . $response->body()
                );
            }

            $this->safeBroadcast(new ResumePdfProgress($resume, 80, 'Render complete. Finalizing file...'));

            if (Storage::exists($filename)) {
                Storage::delete($filename);
            }
            Storage::put($filename, $response->body());

            $resume->update([
                'pdf_path' => $filename,
                'status'   => 'ready',
            ]);

            // --- Brevo: Send Success Email ---
            try {
                $brevo = app(BrevoService::class);
                $downloadUrl = config('app.url') . "/api/resume/{$resume->id}/download";
                
                $htmlContent = view('emails.resume-ready', [
                    'user_name' => $resume->full_name,
                    'download_url' => $downloadUrl
                ])->render();

                $brevo->sendEmail(
                    $resume->email, 
                    $resume->full_name, 
                    'Your Professional Resume is Ready!', 
                    $htmlContent
                );
            } catch (\Exception $e) {
                Log::error("Failed to send resume ready email for #{$resume->id}: " . $e->getMessage());
            }

            $this->safeBroadcast(new ResumePdfProgress($resume, 100, 'Ready for download!'));

        } catch (\Throwable $e) {
            Log::error("Resume PDF generation failed for resume #{$resume->id}: " . $e->getMessage());
            $resume->update(['status' => 'failed']);
            $this->safeBroadcast(new ResumePdfProgress($resume, 0, 'Generation failed. Please try again.'));
        }

        // Broadcast the final result
        $this->safeBroadcast(new ResumePdfReady($resume->fresh()));
    }

    private function safeBroadcast($event): void
    {
        try {
            broadcast($event);
        } catch (\Throwable $e) {
            Log::warning("WebSocket broadcasting failed: " . $e->getMessage());
        }
    }


    private function buildHtml(Resume $resume): string
    {
        // Load the template from the database
        $template = $resume->template;

        // Fallback to a basic template if none selected or found
        if (!$template) {
            return $this->buildFallbackHtml($resume);
        }

        $m = new \Mustache_Engine([
            'entity_flags' => ENT_QUOTES,
        ]);

        // Prepare structured data for Mustache
        $data = [
            'personal' => [
                'full_name' => $resume->full_name,
                'email'     => $resume->email,
                'phone'     => $resume->phone,
                'location'  => $resume->location,
                'website'   => $resume->website,
                'job_title' => $resume->job_title,
                'summary'   => $resume->summary,
            ],
            'experience'     => $resume->experience ?? [],
            'education'      => $resume->education ?? [],
            'skills'         => $resume->skills ?? [],
            'projects'       => $resume->projects ?? [],
            'certifications' => $resume->certifications ?? [],
            'languages'      => $resume->languages ?? [],
            'references'     => $resume->references ?? [],
            'social_links'   => array_map(function($link) {
                $link = (object)$link;
                $icons = [
                    'LinkedIn' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z"/></svg>',
                    'GitHub' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>',
                    'X (Twitter)' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865l8.875 11.633Z"/></svg>',
                    'Portfolio' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0M2.04 4.326c.325 1.329 2.532 2.54 3.717 3.19.14.08.202.247.141.378-.492 1.063-1.125 2.115-1.617 3.179-.081.173-.306.216-.445.087a7 7 0 0 1-1.796-6.834m1.116 8.358c.241-.336.5-.662.774-.972.18-.21.127-.534-.112-.663-.984-.53-1.927-1.134-2.67-1.996a7 7 0 0 0 2.008 3.631m11.776-3.834c-1.132-.23-2.316-.402-3.328-.15a.33.33 0 0 0-.214.168 15 15 0 0 0-1.136 3.093c-.066.21.133.407.337.332a7 7 0 0 0 4.341-3.443m-1.424-6.43c.123.095.305.076.403-.044a7 7 0 0 0-3.32-2.152c.11.137.228.272.355.405.286.3.61.597.942.871l.011.008c.51.41 1.066.75 1.61 1.009z"/></svg>',
                    'Facebook' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8.049c0-4.446-3.582-8.05-8-8.05C3.58 0-.002 3.603-.002 8.05c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.748V6.235c0-2.01 1.192-3.12 3.02-3.12.875 0 1.79.156 1.79.156v1.968h-1.008c-.994 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951z"/></svg>',
                    'Instagram' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.417-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.9 3.9 0 0 0-.923-1.417A3.9 3.9 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0zm-.003 1.444c2.146 0 2.398.008 3.246.047.785.036 1.211.167 1.493.277.373.146.639.32.92.602.282.281.456.547.602.919.11.282.241.708.277 1.494.038.847.047 1.1.047 3.246s-.009 2.399-.047 3.246c-.036.785-.167 1.211-.277 1.493-.146.372-.32.64-.602.92-.281.282-.547.456-.919.602-.282.11-.708.241-1.494.277-.847.039-1.1.047-3.246.047s-2.399-.009-3.246-.047c-.785-.036-1.211-.167-1.493-.277a2.1 2.1 0 0 1-.92-.602 2.1 2.1 0 0 1-.602-.919c-.11-.282-.241-.708-.277-1.494-.039-.847-.047-1.1-.047-3.246s.008-2.399.047-3.246c.036-.785.167-1.211.277-1.493.146-.373.32-.639.602-.92s.547-.456.919-.602c.282-.11.708-.241 1.494-.277.847-.038 1.1-.047 3.246-.047zm.003 2.436a4.12 4.12 0 1 0 0 8.241 4.12 4.12 0 0 0 0-8.241zm0 6.797a2.677 2.677 0 1 1 0-5.354 2.677 2.677 0 0 1 0 5.354zm4.108-6.91a.962.962 0 1 1-1.923 0 .962.962 0 0 1 1.923 0z"/></svg>',
                    'Behance' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M4.654 3c.461 0 .887.035 1.278.14.39.105.71.258.961.454a1.8 1.8 0 0 1 .593.733c.153.3.23.647.23 1.041 0 .422-.098.787-.293 1.095-.195.308-.475.558-.837.754.48.196.848.473 1.103.829.255.356.383.77.383 1.24 0 .432-.085.822-.256 1.17a2.1 2.1 0 0 1-.744.827c-.324.209-.733.366-1.225.473-.491.106-1.07.16-1.734.16H0V3h4.654zM4.211 6.56c.437 0 .756-.102.957-.306.2-.204.3-.481.3-.832 0-.342-.102-.605-.306-.788-.204-.182-.527-.273-.969-.273H1.32v2h2.891zm.556 4.382c.504 0 .878-.119 1.123-.355.245-.236.367-.564.367-.984 0-.442-.128-.775-.384-.997-.256-.221-.65-.332-1.183-.332H1.32v2.668h3.447zM11.603 3h2.366v.778h-2.366V3zm3.858 6.416c0 .484-.047.935-.142 1.353a3.7 3.7 0 0 1-.443 1.155 3 3 0 0 1-.787.852 3.5 3.5 0 0 1-1.171.493c-.456.106-.983.16-1.583.16-.688 0-1.3-.112-1.834-.337a3.6 3.6 0 0 1-1.346-.928 3.5 3.5 0 0 1-.795-1.385 5.3 5.3 0 0 1-.264-1.63c0-.529.043-1.018.128-1.467a4 4 0 0 1 .402-1.217c.273-.497.647-.905 1.121-1.225.474-.319 1.066-.479 1.774-.479.625 0 1.177.102 1.656.306.48.204.877.491 1.192.86.315.37.545.812.69 1.326.145.514.218 1.08.218 1.696v.46h-4.962c.023.633.197 1.117.521 1.453.324.335.792.503 1.403.503.491 0 .894-.075 1.21-.225a2.2 2.2 0 0 0 .762-.647l.775.462zm-1.304-1.436c-.035-.504-.187-.893-.456-1.168-.269-.275-.662-.413-1.178-.413-.483 0-.874.137-1.174.413-.3.275-.484.664-.551 1.168h3.359z"/></svg>',
                    'Dribbble' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C3.584 0 0 3.584 0 8s3.584 8 8 8c4.41 0 8-3.584 8-8s-3.59-8-8-8zm5.284 3.688a6.8 6.8 0 0 1 1.545 4.251c-.103.007-2.392.003-4.72-.929-.07-.166-.146-.332-.23-.497 2.325-.967 3.333-2.735 3.405-2.825zm-1.924-1.088c-.03.04-1.02 1.588-3.3 2.57a6.7 6.7 0 0 1-1.413-2.36 6.8 6.8 0 0 1 4.713-.21zm-6.003.977a7.7 7.7 0 0 0 1.504 2.509c-2.433.918-5.196.918-5.501.918a6.8 6.8 0 0 1 3.997-3.427zm-4.04 6.036c.09 0 3.308.018 5.895-.994.067.138.131.278.193.418-2.614.865-5.1 3.623-5.31 3.871a6.8 6.8 0 0 1-1.425-3.295zm2.344 4.021c.15-.193 2.447-2.904 5.031-3.807a7.7 7.7 0 0 0 1.137 2.9c-2.452.83-4.814.872-4.993.877a6.9 6.9 0 0 1-1.175.03zm9.51-1.01a6.7 6.7 0 0 1-1.377-2.618c2.162.751 3.676.753 3.762.753a6.8 6.8 0 0 1-2.385 1.865z"/></svg>',
                    'Medium' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M9.025 8c0 2.485-2.02 4.5-4.513 4.5S0 10.485 0 8s2.02-4.5 4.512-4.5A4.51 4.51 0 0 1 9.025 8zm4.95 0c0 2.34-1.01 4.236-2.256 4.236-1.246 0-2.256-1.897-2.256-4.236s1.01-4.236 2.256-4.236c1.246 0 2.256 1.897 2.256 4.236zM16 8c0 2.096-.355 3.795-.794 3.795-.438 0-.793-1.7-.793-3.795s.355-3.795.793-3.795c.439 0 .794 1.699.794 3.795z"/></svg>',
                    'Stack Overflow' => '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M12.412 14.571V10.29h1.428V16H1V10.29h1.428v4.281h9.984z"/><path d="M3.857 12.027h7.143V10.6H3.857v1.427zm.131-2.473 7.143 1.429.286-1.428-7.143-1.429-.286 1.428zm1.071-2.35 6.785 2.5.535-1.393-6.785-2.5-.535 1.393zm2.142-2.143 5.715 4.285.857-1.142-5.715-4.285-.857 1.142zm3.357-1.928 4.285 5.714 1.143-.857-4.285-5.714-1.143.857z"/></svg>',
                ];
                return [
                    'platform'      => $link->platform,
                    'url'           => $link->url,
                    'platform_icon' => $icons[$link->platform] ?? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M4.715 6.542 3.343 7.914a3 3 0 1 0 4.243 4.243l1.828-1.829A3 3 0 0 0 8.586 5.5L8 6.086a1 1 0 0 0-.154.199 2 2 0 0 1 .861 3.337L6.88 11.45a2 2 0 1 1-2.83-2.83l.793-.792a4 4 0 0 1-.128-1.287z"/><path d="M6.586 4.672A3 3 0 0 0 7.414 9.5l.586-.586a1 1 0 0 0 .154-.199 2 2 0 0 1-.861-3.337L8.88 4.55a2 2 0 0 1 2.83 2.83l-.793.792a4 4 0 0 1 .128 1.287l1.372-1.372a3 3 0 1 0-4.243-4.243z"/></svg>',
                ];
            }, $resume->social_links ?? []),
            'hobbies'        => $resume->hobbies ?? [],
            // Boolean flags for easy template conditional logic
            'has_experience'     => count($resume->experience ?? []) > 0,
            'has_education'      => count($resume->education ?? []) > 0,
            'has_skills'         => count($resume->skills ?? []) > 0,
            'has_projects'       => count($resume->projects ?? []) > 0,
            'has_certifications' => count($resume->certifications ?? []) > 0,
            'has_languages'      => count($resume->languages ?? []) > 0,
            'has_references'     => count($resume->references ?? []) > 0,
            'has_social_links'   => count($resume->social_links ?? []) > 0,
            'has_hobbies'        => count($resume->hobbies ?? []) > 0,
        ];

        // Render the HTML using Mustache
        $renderedHtml = $m->render($template->html_content, $data);

        // Inject CSS and handle final structure
        return "
<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
    <link rel='stylesheet' href='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css'>
    <style>
        /* Base styles */
        body { font-family: 'Helvetica Neue', sans-serif; color: #1a202c; margin: 0; padding: 0; }
        
        /* Template Specific CSS */
        {$template->css_content}
    </style>
</head>
<body>
    {$renderedHtml}
</body>
</html>";
    }

    private function buildFallbackHtml(Resume $resume): string
    {
        $experience = collect($resume->experience ?? [])->map(function ($exp) {
            return "
                <div class='exp'>
                    <div class='exp-header'>
                        <strong>{$exp['role']}</strong> at {$exp['company']}
                        <span class='dates'>{$exp['from']} – {$exp['to']}</span>
                    </div>
                    <p>{$exp['description']}</p>
                </div>
            ";
        })->implode('');

        $education = collect($resume->education ?? [])->map(function ($edu) {
            return "<div class='exp'><strong>{$edu['degree']}</strong> — {$edu['institution']} ({$edu['from']} – {$edu['to']})</div>";
        })->implode('');

        $skills = collect($resume->skills ?? [])->map(fn($s) => "<span class='skill'>{$s}</span>")->implode('');

        $websiteHtml = $resume->website ? " | {$resume->website}" : "";

        return <<<HTML
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: 'Helvetica Neue', sans-serif; color: #1a202c; margin: 0; padding: 40px; font-size: 13px; }
  h1 { font-size: 28px; font-weight: 800; margin: 0 0 4px; }
  .subtitle { color: #4A5568; margin-bottom: 4px; }
  .contact { color: #718096; font-size: 11px; margin-bottom: 24px; }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #A0AEC0; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; margin-top: 24px; margin-bottom: 12px; }
  .exp { margin-bottom: 12px; }
  .exp-header { display: flex; justify-content: space-between; font-weight: 600; }
  .dates { color: #718096; font-size: 11px; }
  p { margin: 4px 0; color: #4A5568; line-height: 1.6; }
  .skill { display: inline-block; background: #EBF8FF; color: #2B6CB0; border-radius: 4px; padding: 2px 8px; margin: 2px; font-size: 11px; font-weight: 600; }
  .summary { background: #F7FAFC; border-left: 4px solid #4299E1; padding: 12px 16px; border-radius: 4px; color: #4A5568; line-height: 1.7; }
</style>
</head>
<body>
  <h1>{$resume->full_name}</h1>
  <div class="subtitle">{$resume->job_title}</div>
  <div class="contact">{$resume->email} | {$resume->phone} | {$resume->location}{$websiteHtml}</div>

  <h2>Profile Summary</h2>
  <div class="summary">{$resume->summary}</div>

  <h2>Experience</h2>
  {$experience}

  <h2>Education</h2>
  {$education}

  <h2>Skills</h2>
  <div>{$skills}</div>
</body>
</html>
HTML;
    }

}
