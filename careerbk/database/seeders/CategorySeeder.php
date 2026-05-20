<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $data = [
            'job' => [
                [
                    'name' => 'Technology',
                    'children' => [
                        ['name' => 'Software Development'],
                        ['name' => 'Data Science & AI'],
                        ['name' => 'Cybersecurity'],
                        ['name' => 'DevOps & Cloud'],
                    ]
                ],
                [
                    'name' => 'Creative & Design',
                    'children' => [
                        ['name' => 'UI/UX Design'],
                        ['name' => 'Graphic Design'],
                        ['name' => 'Motion Graphics'],
                    ]
                ],
                [
                    'name' => 'Business & Finance',
                    'children' => [
                        ['name' => 'Accounting'],
                        ['name' => 'Investment Banking'],
                        ['name' => 'Financial Analysis'],
                    ]
                ],
            ],
            'blog' => [
                [
                    'name' => 'Sports',
                    'children' => [
                        ['name' => 'Football'],
                        ['name' => 'Basketball'],
                        ['name' => 'Tennis'],
                    ]
                ],
                [
                    'name' => 'Career Growth',
                    'children' => [
                        ['name' => 'Interview Prep'],
                        ['name' => 'Salary Negotiation'],
                        ['name' => 'Resume Building'],
                    ]
                ],
            ],
            'travel' => [
                [
                    'name' => 'Digital Nomad',
                    'children' => [
                        ['name' => 'Co-working Spaces'],
                        ['name' => 'Best Cities for Nomads'],
                        ['name' => 'Travel Insurance'],
                    ]
                ],
                [
                    'name' => 'Adventure',
                    'children' => [
                        ['name' => 'Hiking & Trekking'],
                        ['name' => 'Water Sports'],
                    ]
                ],
            ],
            'resume' => [
                [
                    'name' => 'Templates',
                    'children' => [
                        ['name' => 'Modern Templates'],
                        ['name' => 'Executive Templates'],
                        ['name' => 'Creative Layouts'],
                    ]
                ],
            ],
        ];

        foreach ($data as $type => $parents) {
            foreach ($parents as $parentData) {
                // Create Parent
                $parent = Category::updateOrCreate(
                    ['slug' => Str::slug($parentData['name'] . '-' . $type)],
                    [
                        'name' => $parentData['name'],
                        'type' => $type,
                        'description' => "Main category for {$parentData['name']}"
                    ]
                );

                // Create Children
                if (isset($parentData['children'])) {
                    foreach ($parentData['children'] as $childData) {
                        Category::updateOrCreate(
                            ['slug' => Str::slug($childData['name'] . '-' . $type)],
                            [
                                'name' => $childData['name'],
                                'type' => $type,
                                'parent_id' => $parent->id,
                                'description' => "Sub-category: {$childData['name']}"
                            ]
                        );
                    }
                }
            }
        }
    }
}
