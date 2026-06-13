<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CodeExecutionService
{
    private const BASE_URL = 'http://piston:2000';

    private const LANGUAGE_MAP = [
        'python' => [
            'language' => 'python',
            'version' => '3.12.0',
            'filename' => 'main.py'
        ],
        'py' => [
            'language' => 'python',
            'version' => '3.12.0',
            'filename' => 'main.py'
        ],
        'javascript' => [
            'language' => 'javascript',
            'version' => '20.11.1',
            'filename' => 'main.js'
        ],
        'js' => [
            'language' => 'javascript',
            'version' => '20.11.1',
            'filename' => 'main.js'
        ],
        'typescript' => [
            'language' => 'typescript',
            'version' => '5.0.3',
            'filename' => 'main.ts'
        ],
        'ts' => [
            'language' => 'typescript',
            'version' => '5.0.3',
            'filename' => 'main.ts'
        ],
        'php' => [
            'language' => 'php',
            'version' => '8.2.3',
            'filename' => 'main.php'
        ],
        'java' => [
            'language' => 'java',
            'version' => '15.0.2',
            'filename' => 'Main.java'
        ],
        'go' => [
            'language' => 'go',
            'version' => '1.16.2',
            'filename' => 'main.go'
        ],
        'golang' => [
            'language' => 'go',
            'version' => '1.16.2',
            'filename' => 'main.go'
        ],
        'rust' => [
            'language' => 'rust',
            'version' => '1.68.2',
            'filename' => 'main.rs'
        ],
        'rs' => [
            'language' => 'rust',
            'version' => '1.68.2',
            'filename' => 'main.rs'
        ],
        'cpp' => [
            'language' => 'cpp',
            'version' => '10.2.0',
            'filename' => 'main.cpp'
        ],
        'g++' => [
            'language' => 'cpp',
            'version' => '10.2.0',
            'filename' => 'main.cpp'
        ],
        'c' => [
            'language' => 'c',
            'version' => '10.2.0',
            'filename' => 'main.c'
        ],
        'gcc' => [
            'language' => 'c',
            'version' => '10.2.0',
            'filename' => 'main.c'
        ],
        'csharp' => [
            'language' => 'csharp',
            'version' => '6.12.0',
            'filename' => 'main.cs'
        ],
        'cs' => [
            'language' => 'csharp',
            'version' => '6.12.0',
            'filename' => 'main.cs'
        ],
        'ruby' => [
            'language' => 'ruby',
            'version' => '3.0.1',
            'filename' => 'main.rb'
        ],
        'rb' => [
            'language' => 'ruby',
            'version' => '3.0.1',
            'filename' => 'main.rb'
        ],
    ];

    /**
     * Execute code on Piston.
     *
     * @param string $language
     * @param string $code
     * @param string|null $stdin
     * @return array
     */
    public function execute(string $language, string $code, ?string $stdin = null): array
    {
        $normalizedLang = strtolower(trim($language));
        $config = self::LANGUAGE_MAP[$normalizedLang] ?? null;

        if (!$config) {
            throw new \InvalidArgumentException("Unsupported language: {$language}");
        }

        // PHP requires the opening tag to execute; auto-prepend it if missing
        if ($config['language'] === 'php' && !str_starts_with(ltrim($code), '<?')) {
            $code = '<?php' . PHP_EOL . $code;
        }

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
            ])->post(self::BASE_URL . '/api/v2/execute', [
                'language' => $config['language'],
                'version' => $config['version'],
                'files' => [
                    [
                        'name' => $config['filename'],
                        'content' => $code,
                    ]
                ],
                'stdin' => $stdin ?? '',
            ]);

            if ($response->failed()) {
                Log::error("Piston execution failed: " . $response->body());
                throw new \Exception("Code execution failed: " . $response->status() . " " . $response->reason());
            }

            $data = $response->json();

            // Extract outputs
            $run = $data['run'] ?? [];
            $stdout = $run['stdout'] ?? '';
            $stderr = $run['stderr'] ?? '';
            $exitCode = $run['code'] ?? 0;
            $signal = $run['signal'] ?? null;

            // Enforce 64KB size cap on output fields
            $maxOutputSize = 65536; // 64KB
            if (strlen($stdout) > $maxOutputSize) {
                $stdout = substr($stdout, 0, $maxOutputSize) . "\n[Output truncated: exceeded 64KB limit]";
            }
            if (strlen($stderr) > $maxOutputSize) {
                $stderr = substr($stderr, 0, $maxOutputSize) . "\n[Output truncated: exceeded 64KB limit]";
            }

            // Note: Piston compile property may exist for compiled languages (Java, C++, Rust, Go)
            $compile = $data['compile'] ?? null;
            $compileStderr = $compile['stderr'] ?? '';
            if (strlen($compileStderr) > $maxOutputSize) {
                $compileStderr = substr($compileStderr, 0, $maxOutputSize) . "\n[Compile output truncated: exceeded 64KB limit]";
            }

            // If compile failed, compileStderr contains details and exit code is non-zero
            $compileExitCode = $compile['code'] ?? 0;

            // Return standardized structure
            return [
                'stdout' => $stdout,
                'stderr' => $compileExitCode !== 0 ? $compileStderr : $stderr,
                'exit_code' => $compileExitCode !== 0 ? $compileExitCode : $exitCode,
                'signal' => $signal,
                'execution_time_ms' => (int) ($run['wall_time'] ?? 0),
                'memory_used_kb' => (int) round(($run['memory'] ?? 0) / 1024),
            ];
        } catch (\Exception $e) {
            Log::error("Piston connection error: " . $e->getMessage());
            throw new \Exception("Could not connect to Piston execution engine.");
        }
    }
}
