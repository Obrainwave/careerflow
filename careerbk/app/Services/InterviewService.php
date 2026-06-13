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
        $interview->scheduled_date = $data['scheduled_date'] ?? null;
        $interview->scheduled_time = $data['scheduled_time'] ?? null;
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
        app(TimelineService::class)->log(
            $application->id,
            'interview_scheduled',
            [
                'interview_id' => $interview->id, 
                'scheduled_date' => $interview->scheduled_date, 
                'scheduled_time' => $interview->scheduled_time,
                'duration' => $interview->duration_minutes,
                'meeting_link' => $interview->meeting_link,
                'interviewer_name' => $interview->interviewers->pluck('name')->join(', ')
            ]
        );

        // Notify Candidate and Interviewers
        if ($interview->scheduled_date && $interview->scheduled_time) {
            try {
                if ($application->user && $application->user->email) {
                    \Illuminate\Support\Facades\Mail::to($application->user->email)->send(new \App\Mail\InterviewScheduled($interview, 'candidate'));
                }
                foreach ($interview->interviewers as $interviewer) {
                    \Illuminate\Support\Facades\Mail::to($interviewer->email)->send(new \App\Mail\InterviewScheduled($interview, 'interviewer'));
                }
            } catch (\Exception $e) {
                Log::error('Failed to send InterviewScheduled emails: ' . $e->getMessage());
            }
        }

        return $interview;
    }

    /**
     * Update an existing interview.
     */
    public function update(Interview $interview, array $data): Interview
    {
        $wasUnscheduled = is_null($interview->scheduled_date) || is_null($interview->scheduled_time);
        $wasPending = $interview->status === 'pending';

        $interview->scheduled_date = isset($data['scheduled_date']) ? $data['scheduled_date'] : null;
        $interview->scheduled_time = isset($data['scheduled_time']) ? $data['scheduled_time'] : null;
        $interview->duration_minutes = isset($data['duration_minutes']) ? $data['duration_minutes'] : null;
        $interview->meeting_link = isset($data['meeting_link']) ? $data['meeting_link'] : null;
        $interview->save();

        if ($interview->status === 'pending' && !is_null($interview->scheduled_date) && !is_null($interview->scheduled_time)) {
            $interview->status = 'scheduled';
            $interview->save();
        }

        if (isset($data['interviewer_ids']) && is_array($data['interviewer_ids'])) {
            $interview->interviewers()->sync($data['interviewer_ids']);
        }

        $justScheduled = false;
        if ($wasPending && $interview->status === 'scheduled') {
            $justScheduled = true;
        } elseif ($wasUnscheduled && $interview->scheduled_date && $interview->scheduled_time) {
            $justScheduled = true;
        }

        if ($justScheduled) {
            // Add timeline event
            app(TimelineService::class)->log(
                $interview->application_id,
                'interview_scheduled',
                [
                    'interview_id' => $interview->id, 
                    'scheduled_date' => $interview->scheduled_date, 
                    'scheduled_time' => $interview->scheduled_time,
                    'duration' => $interview->duration_minutes,
                    'meeting_link' => $interview->meeting_link,
                    'interviewer_name' => $interview->interviewers->pluck('name')->join(', ')
                ]
            );

            // Notify Candidate and Interviewers
            try {
                if ($interview->application->user && $interview->application->user->email) {
                    \Illuminate\Support\Facades\Mail::to($interview->application->user->email)->send(new \App\Mail\InterviewScheduled($interview, 'candidate'));
                }
                foreach ($interview->interviewers as $interviewer) {
                    \Illuminate\Support\Facades\Mail::to($interviewer->email)->send(new \App\Mail\InterviewScheduled($interview, 'interviewer'));
                }
            } catch (\Exception $e) {
                Log::error('Failed to send InterviewScheduled emails on update: ' . $e->getMessage());
            }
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

        app(TimelineService::class)->log(
            $interview->application_id,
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

        app(TimelineService::class)->log(
            $interview->application_id,
            'interview_completed',
            ['interview_id' => $interview->id]
        );
    }

    /**
     * Resend interview reminder to candidate and interviewers.
     */
    public function resendReminder(Interview $interview): void
    {
        if (!$interview->scheduled_date || !$interview->scheduled_time) {
            throw new \Exception('Cannot send reminder for an unscheduled interview.');
        }

        try {
            if ($interview->application->user && $interview->application->user->email) {
                \Illuminate\Support\Facades\Mail::to($interview->application->user->email)->send(new \App\Mail\InterviewScheduled($interview, 'candidate'));
            }
            foreach ($interview->interviewers as $interviewer) {
                \Illuminate\Support\Facades\Mail::to($interviewer->email)->send(new \App\Mail\InterviewScheduled($interview, 'interviewer'));
            }
        } catch (\Exception $e) {
            Log::error('Failed to resend InterviewScheduled emails: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Create a pending interview automatically when stage changes to interview.
     */
    public function createPendingInterview(JobApplication $application, $pipelineStageId): void
    {
        // Avoid creating duplicate if one already exists for this stage
        $existing = Interview::where('application_id', $application->id)
            ->where('pipeline_stage_id', $pipelineStageId)
            ->first();

        if ($existing) {
            return;
        }

        $interview = new Interview();
        $interview->application_id = $application->id;
        $interview->pipeline_stage_id = $pipelineStageId;
        $interview->type = 'video_offline'; // Default
        $interview->scheduled_date = null;
        $interview->scheduled_time = null;
        $interview->status = 'pending';
        $interview->save();

        // Attach assigned interviewers from the job posting
        $assignedInterviewerIds = $application->jobPosting->assignedInterviewers()->pluck('users.id')->toArray();
        if (!empty($assignedInterviewerIds)) {
            $interview->interviewers()->sync($assignedInterviewerIds);
        }
    }
}
