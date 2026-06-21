<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AssessmentQuestion;
use App\Models\QuestionGroup;
use App\Models\AiProvider;
use App\Services\AiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AssessmentQuestionController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['group_id' => 'required|exists:question_groups,id']);
        
        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $query = $group->questions();

        if ($request->filled('search')) {
            $query->where('prompt', 'ilike', '%' . $request->search . '%');
        }

        if ($request->filled('type')) {
            $typeMap = [
                'mcq' => 'multiple_choice',
                'multiselect' => 'multiple_select',
                'coding' => 'coding_challenge',
            ];
            $dbType = $typeMap[$request->type] ?? $request->type;
            $query->where('type', $dbType);
        }

        if ($request->filled('difficulty')) {
            $query->where('difficulty', $request->difficulty);
        }

        $query->orderBy('created_at', 'desc');

        $perPage = $request->input('per_page', 10);
        $questions = $query->paginate($perPage);
            
        return response()->json($questions);
    }

    public function stats(Request $request)
    {
        $request->validate(['group_id' => 'required|exists:question_groups,id']);
        
        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $stats = $group->questions()
            ->selectRaw('type, count(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type');

        $mappedStats = [
            'mcq' => $stats['multiple_choice'] ?? 0,
            'multiselect' => $stats['multiple_select'] ?? 0,
            'true_false' => $stats['true_false'] ?? 0,
            'essay' => $stats['essay'] ?? 0,
            'coding' => $stats['coding_challenge'] ?? 0,
        ];

        return response()->json($mappedStats);
    }

    public function store(Request $request)
    {
        $request->validate([
            'group_id' => 'required|exists:question_groups,id',
            'type' => 'required|in:mcq,multiselect,true_false,essay,coding',
            'prompt' => 'required|string',
            'options' => 'nullable|array',
            'correct_answer' => 'nullable',
            'explanation' => 'nullable|string',
            'score' => 'required|integer|min:1',
            'difficulty' => 'nullable|in:easy,medium,hard',
            'language' => 'nullable|string',
            'starter_code' => 'nullable|string',
        ]);

        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $question = AssessmentQuestion::create([
            'question_group_id' => $group->id,
            'company_id' => null,
            'is_global' => true,
            'type' => $request->type,
            'prompt' => $request->prompt,
            'options' => $request->options,
            'correct_answer' => $request->correct_answer,
            'explanation' => $request->explanation,
            'score' => $request->score,
            'difficulty' => $request->difficulty,
            'language' => $request->language,
            'starter_code' => $request->starter_code,
            'is_archived' => false,
        ]);

        return response()->json($question, 201);
    }

    public function show($id)
    {
        $question = AssessmentQuestion::whereNull('company_id')->findOrFail($id);
        return response()->json($question);
    }

    public function update(Request $request, $id)
    {
        $question = AssessmentQuestion::whereNull('company_id')->findOrFail($id);

        $request->validate([
            'type' => 'sometimes|in:mcq,multiselect,true_false,essay,coding',
            'prompt' => 'sometimes|string',
            'options' => 'nullable|array',
            'correct_answer' => 'nullable',
            'explanation' => 'nullable|string',
            'score' => 'sometimes|integer|min:1',
            'difficulty' => 'nullable|in:easy,medium,hard',
            'language' => 'nullable|string',
            'starter_code' => 'nullable|string',
            'is_archived' => 'sometimes|boolean',
        ]);

        $question->update($request->all());

        return response()->json($question);
    }

    public function destroy($id)
    {
        $question = AssessmentQuestion::whereNull('company_id')->findOrFail($id);
        $question->delete();

        return response()->json(null, 204);
    }

    public function aiGenerate(Request $request, AiService $aiService)
    {
        $request->validate([
            'group_id' => 'required|exists:question_groups,id',
            'num_questions' => 'required|integer|min:1|max:5',
            'ai_provider_id' => 'required|exists:ai_providers,id',
            'clean_provider_id' => 'nullable|exists:ai_providers,id',
            'difficulty' => 'required|in:easy,medium,hard',
            'score' => 'required|integer|min:1',
            'type' => 'required|in:mcq,multiselect,true_false,essay,coding',
        ]);

        $provider = AiProvider::findOrFail($request->ai_provider_id);
        $cleanProvider = $request->clean_provider_id ? AiProvider::findOrFail($request->clean_provider_id) : null;
        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $typeMap = [
            'mcq' => 'Multiple Choice Question (MCQ)',
            'multiselect' => 'Multiple Select (Checkbox)',
            'true_false' => 'True/False',
            'essay' => 'Essay / Long Answer',
            'coding' => 'Coding Challenge',
        ];

        $prompt = "Generate {$request->num_questions} standard {$typeMap[$request->type]} questions. 
Difficulty: {$request->difficulty}. ";

        if (!empty($group->description)) {
            $prompt .= "\nGroup Context / Angle: {$group->description}\n";
        }

        $prompt .= "
Return ONLY a valid JSON object with a key 'questions' containing an array of objects.
Each object must have these exact keys based on the question type:
- type: '{$request->type}'
- prompt: (string, markdown format allowed, the question text)
- score: {$request->score}
- difficulty: '{$request->difficulty}'
- explanation: (string, markdown format allowed, explaining the answer)
";

        if (in_array($request->type, ['mcq', 'multiselect'])) {
            $prompt .= "- options: (array of strings, markdown allowed)\n";
            if ($request->type === 'mcq') {
                $prompt .= "- correct_answer: (string, MUST exactly match one of the options)\n";
            } else {
                $prompt .= "- correct_answer: (array of strings, MUST exactly match the correct options)\n";
            }
        } elseif ($request->type === 'true_false') {
            $prompt .= "- correct_answer: (string, either 'true' or 'false')\n";
        } elseif ($request->type === 'coding') {
            $prompt .= "- language: (string, e.g., 'python', 'javascript')\n";
            $prompt .= "- starter_code: (string, the initial code snippet)\n";
        }

        try {
            // Add a public method on AiService, or we can use reflection. 
            // Better to add generateQuestions to AiService or reuse existing logic.
            // Since callProvider is protected, we can just use rewriteContent with a hack, but let's assume we modify AiService to add generateJson()
            $response = $aiService->generateQuestions($provider, $prompt);

            if ($cleanProvider && $response) {
                $cleanPrompt = "Review and clean the following generated questions. Ensure they strictly follow the requested JSON format, fix any markdown issues, make sure options and correct answers match perfectly, and improve the explanation. Return ONLY the valid JSON object with the 'questions' array.\n\nGenerated Questions:\n{$response}";
                $cleanResponse = $aiService->generateQuestions($cleanProvider, $cleanPrompt);
                if ($cleanResponse) {
                    $response = $cleanResponse;
                }
            }

            if (!$response) {
                return response()->json(['error' => 'AI generation failed to return a response.'], 500);
            }

            $cleaned = preg_replace('/^```json\s*|\s*```$/s', '', trim($response));
            $data = json_decode($cleaned, true);

            if (json_last_error() !== JSON_ERROR_NONE) {
                return response()->json(['error' => 'Failed to parse AI response as JSON.', 'raw' => $response], 500);
            }

            $questions = $data['questions'] ?? $data; // Handle if AI returns array directly

            return response()->json($questions);

        } catch (\Exception $e) {
            Log::error("aiGenerate failed: " . $e->getMessage());
            return response()->json(['error' => 'AI generation failed: ' . $e->getMessage()], 500);
        }
    }

    public function importCsv(Request $request)
    {
        $request->validate([
            'group_id' => 'required|exists:question_groups,id',
            'csv_file' => 'required|file|mimes:csv,txt|max:5120',
        ]);

        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $path = $request->file('csv_file')->getRealPath();
        $file = fopen($path, 'r');
        $header = fgetcsv($file);
        
        if (!$header) {
            return response()->json(['error' => 'Invalid CSV format'], 400);
        }

        // Normalize header
        $header = array_map(function($val) {
            return strtolower(trim(preg_replace('/[^A-Za-z0-9_]/', '', $val)));
        }, $header);

        $successCount = 0;
        $errors = [];
        $rowNum = 1;

        while (($row = fgetcsv($file)) !== false) {
            $rowNum++;
            if (count($header) !== count($row)) {
                $errors[] = "Row $rowNum: Column count mismatch.";
                continue;
            }
            $data = array_combine($header, $row);

            $type = $data['type'] ?? 'mcq';
            $prompt = $data['prompt'] ?? '';
            $score = intval($data['score'] ?? 1);
            $difficulty = $data['difficulty'] ?? 'medium';
            $explanation = $data['explanation'] ?? null;

            if (empty($prompt)) {
                $errors[] = "Row $rowNum: Prompt is required.";
                continue;
            }

            $options = null;
            $correctAnswer = $data['correct_answer'] ?? null;

            if (in_array($type, ['mcq', 'multiselect'])) {
                if (!empty($data['options'])) {
                    $options = array_map('trim', explode('|', $data['options']));
                }
                if ($type === 'multiselect' && $correctAnswer) {
                    $correctAnswer = array_map('trim', explode('|', $correctAnswer));
                }
            }

            try {
                AssessmentQuestion::create([
                    'question_group_id' => $group->id,
                    'company_id' => null,
                    'is_global' => true,
                    'type' => $type,
                    'prompt' => $prompt,
                    'options' => $options,
                    'correct_answer' => $correctAnswer,
                    'explanation' => $explanation,
                    'score' => $score,
                    'difficulty' => strtolower($difficulty),
                    'language' => $data['language'] ?? null,
                    'starter_code' => $data['starter_code'] ?? null,
                    'is_archived' => false,
                ]);
                $successCount++;
            } catch (\Exception $e) {
                $errors[] = "Row $rowNum: Failed to save - " . $e->getMessage();
            }
        }

        fclose($file);

        return response()->json([
            'message' => "Successfully imported $successCount questions.",
            'success_count' => $successCount,
            'errors' => $errors
        ]);
    }
}
