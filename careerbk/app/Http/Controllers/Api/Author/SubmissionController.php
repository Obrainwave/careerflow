<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use App\Models\ContentSubmission;
use App\Models\AuthorTopicSelection;
use App\Models\Setting;
use App\Services\AiService;
use App\Mail\NewContentSubmissionAdmin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use App\Models\BlogPost;

class SubmissionController extends Controller
{
    private function ensureSchemaUpdated()
    {
        try {
            if (!Schema::hasColumn('content_submissions', 'tags')) {
                DB::statement("ALTER TABLE content_submissions ADD COLUMN IF NOT EXISTS tags jsonb NULL;");
            }
            DB::statement("ALTER TABLE content_submissions DROP CONSTRAINT IF EXISTS content_submissions_status_check;");
            DB::statement("ALTER TABLE content_submissions ADD CONSTRAINT content_submissions_status_check CHECK (status IN ('draft', 'pending', 'approved', 'rejected'));");
        } catch (\Exception $e) {
            Log::warning('Schema update in SubmissionController skipped: ' . $e->getMessage());
        }
    }

    public function index(Request $request)
    {
        try {
            $submissions = $request->user()->author->submissions()
                ->with(['topic', 'category', 'blogPost'])
                ->orderBy('created_at', 'desc')
                ->paginate(15);
            return response()->json($submissions);
        } catch (\Exception $e) {
            Log::error('Author/SubmissionController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load submissions'], 500);
        }
    }

    public function show(Request $request, $id)
    {
        try {
            $submission = $request->user()->author->submissions()
                ->with(['topic', 'category', 'blogPost'])
                ->findOrFail($id);
            return response()->json($submission);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Submission not found'], 404);
        } catch (\Exception $e) {
            Log::error('Author/SubmissionController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load submission'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $this->ensureSchemaUpdated();

            $author = $request->user()->author;

            if ($request->has('tags') && is_string($request->tags)) {
                $request->merge(['tags' => json_decode($request->tags, true)]);
            }

            $isDraft = filter_var($request->input('is_draft', false), FILTER_VALIDATE_BOOLEAN) || $request->input('status') === 'draft';

            $data = $request->validate([
                'topic_id' => 'required|exists:author_topics,id',
                'category_id' => 'required|exists:categories,id',
                'content' => $isDraft ? 'nullable|string' : 'required|string',
                'image' => $isDraft ? 'nullable' : 'required|file|mimes:webp,jpg,jpeg,png|max:500',
                'excerpt' => $isDraft ? 'nullable|string|max:200' : 'nullable|string|min:100|max:200',
                'tags' => 'nullable|array|max:5',
                'tags.*' => 'string|max:30',
            ]);

            // Validate topic is in author's selections
            $selection = AuthorTopicSelection::where('author_id', $author->id)
                ->where('topic_id', $data['topic_id'])
                ->with('topic')
                ->first();

            if (!$selection) {
                return response()->json(['error' => 'You must select this topic before submitting to it.'], 422);
            }

            $topic = $selection->topic;

            // Prevent duplicate submissions: one active submission per author per topic
            $existingSubmission = ContentSubmission::where('author_id', $author->id)
                ->where('topic_id', $data['topic_id'])
                ->whereIn('status', ['pending', 'approved'])
                ->first();

            if ($existingSubmission) {
                $statusLabel = $existingSubmission->status === 'approved' ? 'has already been approved' : 'is currently under review';
                $actionText = $isDraft ? 'save a draft' : 'submit content';
                return response()->json([
                    'error' => "This topic {$statusLabel}. You cannot {$actionText}.",
                ], 422);
            }

            $existingDraft = ContentSubmission::where('author_id', $author->id)
                ->where('topic_id', $data['topic_id'])
                ->where('status', 'draft')
                ->first();

            $content = $data['content'] ?? '';
            $wordCount = str_word_count(strip_tags($content));

            if (!$isDraft) {
                // Enforce minimum words for final submission
                if ($wordCount < $topic->min_words) {
                    return response()->json(['error' => 'Content does not meet the minimum word count of ' . $topic->min_words], 422);
                }
            }

            $imageUri = $existingDraft ? $existingDraft->image : '';
            if ($request->hasFile('image')) {
                $imagePath = $request->file('image')->getRealPath();
                $imageSize = getimagesize($imagePath);
                if (!$imageSize) {
                    return response()->json(['error' => 'Invalid image file'], 422);
                }
                $path = $request->file('image')->store('submission-images', 'public');
                $imageUri = '/storage/' . $path;
            }

            if (!$isDraft && empty($imageUri)) {
                return response()->json(['error' => 'Please upload a WEBP featured image.'], 422);
            }

            // Generate Embedding and run similarity check (only when submitting for review)
            $similarityResults = [];
            if (!$isDraft && !empty($content)) {
                try {
                    $aiService = app(AiService::class);
                    $embedding = $aiService->generateEmbedding($content);

                    if ($embedding) {
                        $vectorLiteral = '[' . implode(',', $embedding) . ']';

                        $similarPosts = BlogPost::selectRaw("
                                id, title, slug,
                                (1 - (vector_description <=> ?::vector)) AS similarity
                            ", [$vectorLiteral])
                            ->whereNotNull('vector_description')
                            ->where('status', 'published')
                            ->orderByRaw('similarity DESC')
                            ->limit(3)
                            ->get();

                        $similarityResults = $similarPosts->map(function ($post) {
                            return [
                                'id' => $post->id,
                                'title' => $post->title,
                                'slug' => $post->slug,
                                'similarity' => round($post->similarity * 100, 2)
                            ];
                        })->toArray();
                    }
                } catch (\Exception $e) {
                    Log::warning('Vector similarity check failed on submission: ' . $e->getMessage());
                }
            }

            $submissionData = [
                'author_id' => $author->id,
                'topic_id' => $data['topic_id'],
                'category_id' => $data['category_id'],
                'title' => $selection->topic->topic,
                'content' => $content,
                'excerpt' => $data['excerpt'] ?? null,
                'image' => $imageUri ?: '',
                'word_count' => $wordCount,
                'status' => $isDraft ? 'draft' : 'pending',
                'similarity_results' => $similarityResults,
                'tags' => $data['tags'] ?? ($existingDraft ? $existingDraft->tags : null),
            ];

            if ($existingDraft) {
                $existingDraft->update($submissionData);
                $submission = $existingDraft->fresh();
            } else {
                $submission = ContentSubmission::create($submissionData);
            }

            // Dispatch admin email if submitted for review
            if (!$isDraft) {
                try {
                    $adminEmail = Setting::get('admin_email', env('ADMIN_EMAIL', 'admin@careerflow.com'));
                    if ($adminEmail) {
                        Mail::to($adminEmail)->queue(new NewContentSubmissionAdmin($submission));
                    }
                } catch (\Exception $e) {
                    Log::error('Failed to send admin notification for new submission: ' . $e->getMessage());
                }
            }

            return response()->json([
                'submission' => $submission,
                'is_draft' => $isDraft,
                'similarity_results' => $similarityResults,
            ], $isDraft ? 200 : 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Author/SubmissionController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to submit content'], 500);
        }
    }

    public function tags(Request $request)
    {
        try {
            $search = trim($request->input('q', ''));

            $posts = BlogPost::whereNotNull('tags')
                ->select('tags')
                ->get();

            $tagCounts = [];

            foreach ($posts as $post) {
                $tags = $post->tags;
                if (is_array($tags)) {
                    foreach ($tags as $tag) {
                        $tag = trim((string)$tag);
                        if ($tag === '') continue;
                        $key = mb_strtolower($tag);
                        if (!isset($tagCounts[$key])) {
                            $tagCounts[$key] = [
                                'name' => $tag,
                                'count' => 0
                            ];
                        }
                        $tagCounts[$key]['count']++;
                    }
                }
            }

            $results = array_values($tagCounts);

            if ($search !== '') {
                $searchLower = mb_strtolower($search);
                $results = array_filter($results, function ($item) use ($searchLower) {
                    return str_contains(mb_strtolower($item['name']), $searchLower);
                });
                $results = array_values($results);
            }

            usort($results, function ($a, $b) {
                return $b['count'] <=> $a['count'];
            });

            $formattedResults = array_map(function ($item) {
                $count = $item['count'];
                if ($count >= 1000000) {
                    $formatted = round($count / 1000000, 1) . 'M';
                } elseif ($count >= 1000) {
                    $formatted = round($count / 1000, 1) . 'K';
                } else {
                    $formatted = (string)$count;
                }
                return [
                    'name' => $item['name'],
                    'count' => $count,
                    'count_formatted' => $formatted,
                ];
            }, array_slice($results, 0, 20));

            return response()->json($formattedResults);
        } catch (\Exception $e) {
            Log::error('Author/SubmissionController@tags failed: ' . $e->getMessage());
            return response()->json([], 500);
        }
    }

    public function draft(Request $request)
    {
        try {
            $topicId = $request->query('topic_id');
            if (!$topicId) {
                return response()->json(null);
            }
            $author = $request->user()->author;
            $draft = ContentSubmission::where('author_id', $author->id)
                ->where('topic_id', $topicId)
                ->where('status', 'draft')
                ->first();

            return response()->json($draft);
        } catch (\Exception $e) {
            Log::error('Author/SubmissionController@draft failed: ' . $e->getMessage());
            return response()->json(null);
        }
    }
}
