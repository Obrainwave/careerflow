<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\RecruitmentPipeline;
use App\Models\PipelineStage;

class PipelineTemplatesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Standard Recruitment
        $standard = RecruitmentPipeline::updateOrCreate(
            ['name' => 'Standard Recruitment', 'company_id' => null],
            ['is_template' => true]
        );

        $standardStages = [
            ['name' => 'Application', 'type' => 'application', 'order' => 1],
            ['name' => 'HR Screen', 'type' => 'review', 'order' => 2],
            ['name' => 'Interview', 'type' => 'interview', 'order' => 3],
            ['name' => 'Offer', 'type' => 'offer', 'order' => 4],
        ];

        foreach ($standardStages as $stage) {
            PipelineStage::updateOrCreate(
                ['pipeline_id' => $standard->id, 'name' => $stage['name']],
                ['type' => $stage['type'], 'order' => $stage['order']]
            );
        }

        // 2. Technical Role
        $technical = RecruitmentPipeline::updateOrCreate(
            ['name' => 'Technical Role', 'company_id' => null],
            ['is_template' => true]
        );

        $technicalStages = [
            ['name' => 'Application', 'type' => 'application', 'order' => 1],
            ['name' => 'Coding Assessment', 'type' => 'coding', 'order' => 2],
            ['name' => 'Technical Interview', 'type' => 'interview', 'order' => 3],
            ['name' => 'HR Interview', 'type' => 'interview', 'order' => 4],
            ['name' => 'Offer', 'type' => 'offer', 'order' => 5],
        ];

        foreach ($technicalStages as $stage) {
            PipelineStage::updateOrCreate(
                ['pipeline_id' => $technical->id, 'name' => $stage['name']],
                ['type' => $stage['type'], 'order' => $stage['order']]
            );
        }

        // 3. Graduate Scheme
        $graduate = RecruitmentPipeline::updateOrCreate(
            ['name' => 'Graduate Scheme', 'company_id' => null],
            ['is_template' => true]
        );

        $graduateStages = [
            ['name' => 'Application', 'type' => 'application', 'order' => 1],
            ['name' => 'Cognitive Quiz', 'type' => 'quiz', 'order' => 2],
            ['name' => 'Video Interview', 'type' => 'video_offline', 'order' => 3],
            ['name' => 'Assessment Centre', 'type' => 'interview', 'order' => 4],
            ['name' => 'Offer', 'type' => 'offer', 'order' => 5],
        ];

        foreach ($graduateStages as $stage) {
            PipelineStage::updateOrCreate(
                ['pipeline_id' => $graduate->id, 'name' => $stage['name']],
                ['type' => $stage['type'], 'order' => $stage['order']]
            );
        }

        // 4. Aptitude Recruitment
        $aptitude = RecruitmentPipeline::updateOrCreate(
            ['name' => 'Aptitude Recruitment', 'company_id' => null],
            ['is_template' => true]
        );

        $aptitudeStages = [
            ['name' => 'Application', 'type' => 'application', 'order' => 1],
            ['name' => 'Quiz Assessment', 'type' => 'quiz', 'order' => 2],
            ['name' => 'HR Interview', 'type' => 'interview', 'order' => 3],
            ['name' => 'Offer', 'type' => 'offer', 'order' => 4],
        ];

        foreach ($aptitudeStages as $stage) {
            PipelineStage::updateOrCreate(
                ['pipeline_id' => $aptitude->id, 'name' => $stage['name']],
                ['type' => $stage['type'], 'order' => $stage['order']]
            );
        }
    }
}
