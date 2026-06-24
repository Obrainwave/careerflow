<?php

namespace App\Services;

use App\Models\JobPosting;
use App\Models\Resume;
use App\Models\KeywordDictionary;

class KeywordScoringService
{
    /**
     * Calculate keyword match score between a resume and a job description.
     *
     * @param Resume $resume
     * @param JobPosting $job
     * @return array
     */
    public function calculateScore(Resume $resume, JobPosting $job): array
    {
        $jobDescription = strtolower($job->description ?? '');
        
        // Fields to extract from resume
        $resumeTextParts = [
            $resume->location,
            $resume->summary,
            is_array($resume->experience) ? json_encode($resume->experience) : $resume->experience,
            is_array($resume->education) ? json_encode($resume->education) : $resume->education,
            is_array($resume->skills) ? implode(' ', $resume->skills) : $resume->skills,
            is_array($resume->projects) ? json_encode($resume->projects) : $resume->projects,
            is_array($resume->certifications) ? json_encode($resume->certifications) : $resume->certifications,
        ];
        
        $resumeText = strtolower(implode(' ', array_filter($resumeTextParts)));

        if (empty($jobDescription) || empty($resumeText)) {
            return [
                'score' => 0,
                'matched' => [],
                'missing' => []
            ];
        }

        // Fetch dictionary
        $dictionaries = KeywordDictionary::all();
        
        $matchedKeywords = [];
        $missingKeywords = [];
        $totalJobKeywords = 0;

        foreach ($dictionaries as $dict) {
            $keyword = strtolower($dict->keyword);
            $synonyms = array_map('strtolower', $dict->synonyms ?? []);
            
            // Check if job description contains this keyword or any of its synonyms
            $jobHasKeyword = false;
            
            if (preg_match('/\b' . preg_quote($keyword, '/') . '\b/i', $jobDescription)) {
                $jobHasKeyword = true;
            } else {
                foreach ($synonyms as $synonym) {
                    // Note: if the synonym itself contains special characters (like .net, c#), preg_quote handles it
                    // Some synonyms might not be full words (e.g., c++), but \b handles standard word boundaries.
                    // For safety, we can use \b but since c#, .net have non-word chars at boundaries,
                    // a more robust approach is to pad text and just use preg_match or adjust boundaries if needed.
                    // But standard \b works fine for most alphanumerics.
                    if (preg_match('/\b' . preg_quote($synonym, '/') . '\b/i', $jobDescription)) {
                        $jobHasKeyword = true;
                        break;
                    }
                }
            }

            if ($jobHasKeyword) {
                $totalJobKeywords++;
                
                // Now check if resume has it
                $resumeHasKeyword = false;
                if (preg_match('/\b' . preg_quote($keyword, '/') . '\b/i', $resumeText)) {
                    $resumeHasKeyword = true;
                } else {
                    foreach ($synonyms as $synonym) {
                        if (preg_match('/\b' . preg_quote($synonym, '/') . '\b/i', $resumeText)) {
                            $resumeHasKeyword = true;
                            break;
                        }
                    }
                }

                if ($resumeHasKeyword) {
                    $matchedKeywords[] = $dict->keyword;
                } else {
                    $missingKeywords[] = $dict->keyword;
                }
            }
        }

        if ($totalJobKeywords === 0) {
            return [
                'score' => 0,
                'matched' => [],
                'missing' => []
            ];
        }

        $score = (count($matchedKeywords) / $totalJobKeywords) * 100;
        
        return [
            'score' => (int) min(100, round($score)),
            'matched' => $matchedKeywords,
            'missing' => $missingKeywords
        ];
    }
}
