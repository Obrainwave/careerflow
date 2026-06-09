<?php

namespace App\Services;

use App\Models\Interview;
use App\Models\JobApplication;
use Illuminate\Support\Facades\Log;

class InterviewService
{
    /**
     * Create a new interview for a job application.
     */
    public function schedule(JobApplication $application, array $data): Interview
    {
        $interview = new Interview();
        $interview->application_id = $application->id;
        $interview->pipeline_stage_id = $data['pipeline_stage_id'];
        $interview->type = $data['type'];
        $interview->scheduled_at = $data['scheduled_at'];
        $interview->duration_minutes = $data['duration_minutes'] ?? null;
        $interview->meeting_link = $data['meeting_link'] ?? null;
        $interview->physical_address = $data['physical_address'] ?? null;
        $interview->notes = $data['notes'] ?? null;
        $interview->status = 'scheduled';
        $interview->save();

        if (isset($data['interviewer_ids']) && is_array($data['interviewer_ids'])) {
            $interview->interviewers()->sync($data['interviewer_ids']);
        }

        // Add timeline event
        app(TimelineService::class)->record(
            $application,
            'interview_scheduled',
            ['interview_id' => $interview->id, 'scheduled_at' => $interview->scheduled_at]
        );

        // Notify Candidate
        // TODO: Trigger Brevo email to Candidate and Interviewers

        return $interview;
    }

    /**
     * Update an existing interview.
     */
    public function update(Interview $interview, array $data): Interview
    {
        $interview->update($data);

        if (isset($data['interviewer_ids']) && is_array($data['interviewer_ids'])) {
            $interview->interviewers()->sync($data['interviewer_ids']);
        }

        return $interview;
    }

    /**
     * Cancel an interview.
     */
    public function cancel(Interview $interview): void
    {
        $interview->status = 'cancelled';
        $interview->save();

        app(TimelineService::class)->record(
            $interview->application,
            'interview_cancelled',
            ['interview_id' => $interview->id]
        );
    }

    /**
     * Complete an interview.
     */
    public function complete(Interview $interview): void
    {
        $interview->status = 'completed';
        $interview->completed_at = now();
        $interview->save();

        app(TimelineService::class)->record(
            $interview->application,
            'interview_completed',
            ['interview_id' => $interview->id]
        );
    }
}
