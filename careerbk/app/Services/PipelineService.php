<?php

namespace App\Services;

use App\Models\RecruitmentPipeline;
use App\Models\JobPosting;
use App\Models\JobApplication;
use Illuminate\Support\Facades\DB;

class PipelineService
{
    /**
     * Apply a template to a job posting by cloning its stages.
     */
    public function applyTemplate(JobPosting $job, RecruitmentPipeline $template): void
    {
        // Deep clone the template pipeline
        $newPipeline = $template->replicate();
        $newPipeline->name = $job->title . ' Pipeline';
        $newPipeline->company_id = $job->company_id;
        $newPipeline->is_template = false;
        $newPipeline->is_locked = false;
        $newPipeline->save();

        foreach ($template->stages as $stage) {
            $newStage = $stage->replicate();
            $newStage->pipeline_id = $newPipeline->id;
            $newStage->save();
        }

        // Attach to job posting and create snapshot
        $job->update([
            'pipeline_id' => $newPipeline->id,
            'pipeline_snapshot' => $newPipeline->load('stages')->toArray()
        ]);
    }

    /**
     * Lock a pipeline if it has any active candidates.
     */
    public function lockIfCandidatesExist(int $pipelineId): void
    {
        $pipeline = RecruitmentPipeline::find($pipelineId);
        if (!$pipeline || $pipeline->is_locked) {
            return;
        }

        $hasCandidates = JobApplication::whereHas('jobPosting', function($q) use ($pipelineId) {
            $q->where('pipeline_id', $pipelineId);
        })->exists();

        if ($hasCandidates) {
            $pipeline->update(['is_locked' => true]);
        }
    }

    /**
     * Automatically progress an application through pipeline stages based on progression_mode and rules.
     */
    public function autoProgressApplication(JobApplication $application): void
    {
        // Load the current stage
        $currentStage = \App\Models\PipelineStage::find($application->pipeline_stage_id);
        if (!$currentStage) {
            return;
        }

        // We only care about stages with automatic progression mode
        if ($currentStage->progression_mode !== 'automatic') {
            return;
        }

        $shouldMove = false;

        // If it's an assessment stage (quiz or coding), candidate must have an attempt
        if (in_array(strtolower($currentStage->type), ['quiz', 'coding'])) {
            $assessment = $currentStage->assessment;
            if ($assessment) {
                // Check if candidate has completed this assessment for this application
                $attempt = \App\Models\CandidateAttempt::where('application_id', $application->id)
                    ->where('assessment_id', $assessment->id)
                    ->where('status', 'completed')
                    ->latest()
                    ->first();

                if ($attempt) {
                    $minScore = $currentStage->min_score ?? 0;
                    if ($attempt->score >= $minScore) {
                        $shouldMove = true;
                    } else {
                        // Failed the assessment minimum score requirement. 
                        // We do not move them forward. They remain here or could be auto-rejected.
                        // Currently we just stop auto-progression.
                        return;
                    }
                } else {
                    // Assessment not completed yet. Stop auto progression and wait.
                    return;
                }
            } else {
                // Assessment stage but no assessment attached, just move forward
                $shouldMove = true;
            }
        } else {
            // Any other stage type on automatic just skips through
            $shouldMove = true;
        }

        if ($shouldMove) {
            // Find the next stage
            $nextStage = \App\Models\PipelineStage::where('pipeline_id', $currentStage->pipeline_id)
                ->where('order', '>', $currentStage->order)
                ->orderBy('order')
                ->first();

            if ($nextStage) {
                $application->update([
                    'pipeline_stage_id' => $nextStage->id,
                    'stage_changed_at' => now(),
                ]);

                // Refresh so in-memory model reflects the new pipeline_stage_id
                // before NotificationService reads it for spam-guard and stage lookup.
                $application->refresh();

                // Log to timeline
                app(\App\Services\TimelineService::class)->log(
                    $application->id,
                    'stage_moved_auto',
                    ['from_stage_id' => $currentStage->id, 'to_stage_id' => $nextStage->id, 'from_stage' => $currentStage->name, 'to_stage' => $nextStage->name, 'reason' => 'automatic_progression'],
                    null // system action
                );

                // Notify candidate if the new stage requires notification (e.g. assessment)
                // We use NotificationService
                app(\App\Services\NotificationService::class)->notifyCandidateOfStageUpdate($application);
            }
        }
    }
}
