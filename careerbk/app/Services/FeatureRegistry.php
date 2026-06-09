<?php

namespace App\Services;

class FeatureRegistry
{
    public const ATS_ENABLED = 'ats_enabled';
    public const ACTIVE_JOBS_LIMIT = 'active_jobs_limit';
    public const CUSTOM_PIPELINES = 'custom_pipelines';
    public const QUIZ_ASSESSMENTS = 'quiz_assessments';
    public const CODING_ASSESSMENTS = 'coding_assessments';
    public const QUESTION_BANK = 'question_bank';
    public const GLOBAL_QUESTION_BANK = 'global_question_bank';
    public const SNAPSHOT_PROCTORING = 'snapshot_proctoring';
    public const VIDEO_PROCTORING = 'video_proctoring';
    public const ADVANCED_ANALYTICS = 'advanced_analytics';
    public const INTERVIEWER_LIMIT = 'interviewer_limit';
    public const OFFER_LETTERS = 'offer_letters';

    public static function all(): array
    {
        return [
            self::ATS_ENABLED,
            self::ACTIVE_JOBS_LIMIT,
            self::CUSTOM_PIPELINES,
            self::QUIZ_ASSESSMENTS,
            self::CODING_ASSESSMENTS,
            self::QUESTION_BANK,
            self::GLOBAL_QUESTION_BANK,
            self::SNAPSHOT_PROCTORING,
            self::VIDEO_PROCTORING,
            self::ADVANCED_ANALYTICS,
            self::INTERVIEWER_LIMIT,
            self::OFFER_LETTERS,
        ];
    }
}
