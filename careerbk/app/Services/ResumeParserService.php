<?php

namespace App\Services;

use App\Models\KeywordDictionary;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;

class ResumeParserService
{
    /**
     * Parse uploaded resume file (PDF or DOCX) into structured data.
     *
     * @param UploadedFile $file
     * @return array
     */
    public function parse(UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $filePath = $file->getRealPath();

        // 1. Extract raw text
        $rawText = '';
        if ($extension === 'pdf') {
            $rawText = $this->extractTextFromPdf($filePath);
        } elseif ($extension === 'docx') {
            $rawText = $this->extractTextFromDocx($filePath);
        }

        // Clean UTF-8 malformations immediately
        $rawText = mb_convert_encoding($rawText, 'UTF-8', 'UTF-8');

        // 2. Normalize text
        $normalizedText = $this->normalizeText($rawText);

        // 3. Segment into sections
        $sections = $this->detectSections($normalizedText);

        // 4. Parse contact info and socials from header/whole text
        $contactInfo = $this->parseContactInfo($sections['header'] ?? $normalizedText);

        // 5. Smart reverse skill extraction
        $skills = $this->parseSkills($normalizedText);

        // 6. Parse education block
        $education = $this->parseEducation($sections['education'] ?? '');

        // 7. Parse experience block
        $experience = $this->parseExperience($sections['experience'] ?? '');

        // 8. Parse projects block
        $projects = $this->parseProjects($sections['projects'] ?? '');

        // 9. Parse other details
        $certifications = $this->parseCertifications($sections['certifications'] ?? '');
        $languages = $this->parseLanguages($sections['languages'] ?? '');
        $hobbies = $this->parseHobbies($sections['hobbies'] ?? '');
        $references = $this->parseReferences($sections['references'] ?? '');

        // Gather all elements in the final ResumeDraft structure
        $parsed = [
            'full_name' => $contactInfo['full_name'],
            'email' => $contactInfo['email'],
            'phone' => $contactInfo['phone'],
            'location' => $contactInfo['location'],
            'website' => $contactInfo['website'],
            'job_title' => $contactInfo['job_title'],
            'summary' => $sections['summary'] ?? '',
            'skills' => $skills,
            'experience' => $experience,
            'education' => $education,
            'projects' => $projects,
            'certifications' => $certifications,
            'languages' => $languages,
            'references' => $references,
            'social_links' => $contactInfo['social_links'],
            'hobbies' => $hobbies,
        ];

        // Sanitize to prevent JSON encoding errors
        return $this->sanitizeUtf8($parsed);
    }

    /**
     * Recursively sanitize values to ensure valid UTF-8 encoding.
     */
    protected function sanitizeUtf8($data)
    {
        if (is_array($data)) {
            foreach ($data as $key => $value) {
                $data[$key] = $this->sanitizeUtf8($value);
            }
            return $data;
        }
        if (is_string($data)) {
            return mb_convert_encoding($data, 'UTF-8', 'UTF-8');
        }
        return $data;
    }

    /**
     * Extract raw text from PDF using smalot/pdfparser.
     */
    protected function extractTextFromPdf(string $filePath): string
    {
        try {
            if (class_exists(\Smalot\PdfParser\Parser::class)) {
                $parser = new \Smalot\PdfParser\Parser();
                $pdf = $parser->parseFile($filePath);
                return $pdf->getText();
            }
            Log::error('Smalot PdfParser class not found. Make sure package is installed.');
        } catch (\Exception $e) {
            Log::error('PDF parsing failed: ' . $e->getMessage());
        }
        return '';
    }

    /**
     * Extract raw text from DOCX by unzipping and parsing word/document.xml.
     */
    protected function extractTextFromDocx(string $filePath): string
    {
        $stripedText = '';
        $zip = new \ZipArchive();
        
        if ($zip->open($filePath) === true) {
            if (($index = $zip->locateName('word/document.xml')) !== false) {
                $data = $zip->getFromIndex($index);
                $zip->close();
                
                try {
                    $xml = new \SimpleXMLElement($data);
                    $xml->registerXPathNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');
                    $paragraphs = $xml->xpath('//w:p');
                    
                    foreach ($paragraphs as $paragraph) {
                        $runs = $paragraph->xpath('.//w:t');
                        foreach ($runs as $run) {
                            $stripedText .= (string)$run;
                        }
                        $stripedText .= "\n";
                    }
                } catch (\Exception $e) {
                    Log::warning('SimpleXMLElement docx parse failed, falling back to strip_tags: ' . $e->getMessage());
                    // Fallback: strip tags
                    $stripedText = html_entity_decode(strip_tags(preg_replace('/<w:p\b[^>]*>/', "\n", $data)));
                }
            } else {
                $zip->close();
            }
        }
        return $stripedText;
    }

    /**
     * Standardize carriage returns, whitespace, and clean excessive newlines.
     */
    protected function normalizeText(string $text): string
    {
        // Convert carriage returns and tabs
        $text = str_replace(["\r", "\t"], ["\n", " "], $text);
        
        // Remove duplicate spaces
        $text = preg_replace('/[ \x{00A0}]+/u', ' ', $text);
        
        // Remove three or more consecutive newlines
        $text = preg_replace('/\n{3,}/', "\n\n", $text);
        
        return trim($text);
    }

    /**
     * Slices the text into section blocks based on pre-defined header dictionaries.
     */
    protected function detectSections(string $text): array
    {
        $lines = explode("\n", $text);
        $sections = [];
        $currentSection = 'header'; // content before first heading is labeled 'header'

        foreach ($lines as $line) {
            $trimmedLine = trim($line);
            if (empty($trimmedLine)) {
                continue;
            }

            // Clean line of non-letters/spaces to match against dictionaries reliably
            $cleaned = strtolower(trim(preg_replace('/[^a-zA-Z\s]/', ' ', $trimmedLine)));
            $cleaned = preg_replace('/\s+/', ' ', $cleaned);

            // Check if this line is a short section header using word boundary regexes
            $detectedSection = null;
            if (strlen($cleaned) < 35) {
                if (preg_match('/\bprojects?\b/i', $cleaned)) {
                    $detectedSection = 'projects';
                } elseif (preg_match('/\b(experiences?|employment|work|history)\b/i', $cleaned)) {
                    $detectedSection = 'experience';
                } elseif (preg_match('/\b(educations?|academic|academics|qualifications?)\b/i', $cleaned)) {
                    $detectedSection = 'education';
                } elseif (preg_match('/\b(skills?|competencies?|expertise)\b/i', $cleaned)) {
                    $detectedSection = 'skills';
                } elseif (preg_match('/\b(certifications?|licenses?|certificates?|courses?)\b/i', $cleaned)) {
                    $detectedSection = 'certifications';
                } elseif (preg_match('/\b(languages?)\b/i', $cleaned)) {
                    $detectedSection = 'languages';
                } elseif (preg_match('/\b(hobbies|interests|hobby)\b/i', $cleaned)) {
                    $detectedSection = 'hobbies';
                } elseif (preg_match('/\b(references?)\b/i', $cleaned)) {
                    $detectedSection = 'references';
                } elseif (preg_match('/\b(summary|profile|objective|objectives|about)\b/i', $cleaned)) {
                    $detectedSection = 'summary';
                } elseif (preg_match('/\b(highlights?|additional|achievements?|awards?|publications?|volunteering|other)\b/i', $cleaned)) {
                    $detectedSection = 'other';
                }
            }

            if ($detectedSection) {
                $currentSection = $detectedSection;
            } else {
                if (!isset($sections[$currentSection])) {
                    $sections[$currentSection] = [];
                }
                $sections[$currentSection][] = $line;
            }
        }

        // Convert arrays back to text blocks
        $blocks = [];
        foreach ($sections as $key => $secLines) {
            $blocks[$key] = trim(implode("\n", $secLines));
        }

        return $blocks;
    }

    /**
     * Parses contact information, name, and social handles from header text.
     */
    protected function parseContactInfo(string $text): array
    {
        // 1. Email
        $email = '';
        if (preg_match('/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i', $text, $emailMatches)) {
            $email = trim($emailMatches[0]);
        }

        // 2. Phone
        $phone = '';
        if (preg_match('/(\+?[0-9]{1,4}[\s\-]?)?(\(?[0-9]{2,5}\)?[\s\-]?)?[0-9\s\-]{6,}/', $text, $phoneMatches)) {
            $matchedPhone = trim($phoneMatches[0]);
            // Verify it's a realistic phone number length (at least 7 digits)
            if (strlen(preg_replace('/[^0-9]/', '', $matchedPhone)) >= 7) {
                $phone = $matchedPhone;
            }
        }

        // 3. Socials
        $socials = [];
        if (preg_match('/linkedin\.com\/in\/([a-zA-Z0-9\-_]+)/i', $text, $liMatches)) {
            $socials[] = [
                'platform' => 'LinkedIn',
                'url' => 'https://linkedin.com/in/' . $liMatches[1]
            ];
        }
        if (preg_match('/github\.com\/([a-zA-Z0-9\-_]+)/i', $text, $ghMatches)) {
            $socials[] = [
                'platform' => 'GitHub',
                'url' => 'https://github.com/' . $ghMatches[1]
            ];
        }
        if (preg_match('/(?:twitter\.com|x\.com)\/([a-zA-Z0-9\-_]+)/i', $text, $twMatches)) {
            $socials[] = [
                'platform' => 'Twitter',
                'url' => 'https://x.com/' . $twMatches[1]
            ];
        }

        // 4. Website
        $website = '';
        if (preg_match('/https?:\/\/(?!www\.linkedin\.com|linkedin\.com|www\.github\.com|github\.com|www\.twitter\.com|twitter\.com|x\.com|www\.x\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}(?:\/[^\s]*)?/i', $text, $webMatches)) {
            $website = trim($webMatches[0]);
        }

        // 5. Name (first non-empty, non-contact line of header)
        $lines = array_filter(array_map('trim', explode("\n", $text)));
        $fullName = '';
        foreach ($lines as $line) {
            if (empty($line)) continue;
            if (strpos($line, '@') !== false) continue;
            if (preg_match('/[0-9]{4}/', $line)) continue; // ignore lines with dates
            if (preg_match('/(linkedin|github|portfolio|curriculum|resume|phone|email)/i', $line)) continue;
            
            if (preg_match('/^[a-zA-Z\s\.\,\-]+$/', $line) && strlen($line) > 3 && strlen($line) < 40) {
                $fullName = $line;
                break;
            }
        }
        if (empty($fullName) && !empty($lines)) {
            $fullName = substr(reset($lines), 0, 50); // Fallback to first line
        }

        // 6. Job Title (robust checks: capture full title line for any role indicator)
        $jobTitle = '';
        $titleKeywordsPattern = '/\b(developer|engineer|designer|manager|architect|consultant|analyst|specialist|administrator|director|lead|head|founder|ceo|cto|cpo|vp|president|officer|coordinator|executive|lead|scientist|auditor|accountant|writer|copywriter|recruiting|recruiter|strategist|supervisor)\b/i';

        foreach (array_slice($lines, 0, 15) as $line) {
            $cleanedLine = trim(preg_replace('/^[\*\-\•\s]+/', '', $line));
            if (empty($cleanedLine)) continue;
            if (strpos($cleanedLine, '@') !== false) continue;
            if (preg_match('/(linkedin\.com|github\.com|twitter\.com|x\.com|http)/i', $cleanedLine)) continue;
            if (strlen($cleanedLine) > 65) continue;

            if (preg_match($titleKeywordsPattern, $cleanedLine)) {
                $jobTitle = $cleanedLine;
                break;
            }
        }

        if (empty($jobTitle) && !empty($fullName)) {
            $foundName = false;
            foreach ($lines as $line) {
                $cleanedLine = trim(preg_replace('/^[\*\-\•\s]+/', '', $line));
                if ($cleanedLine === $fullName) {
                    $foundName = true;
                    continue;
                }
                if ($foundName) {
                    if (empty($cleanedLine)) continue;
                    if (strpos($cleanedLine, '@') !== false) continue;
                    if (preg_match('/[0-9]{5,}/', $cleanedLine)) continue; // ignore long numbers (phones)
                    if (preg_match('/(linkedin|github|portfolio|curriculum|resume|phone|email|location|address|street|state|country|zip|postal)/i', $cleanedLine)) continue;
                    
                    if (strlen($cleanedLine) > 3 && strlen($cleanedLine) < 60) {
                        $jobTitle = $cleanedLine;
                        break;
                    }
                }
            }
        }

        // 7. Location
        $location = '';
        if (preg_match('/([a-zA-Z\s]+,\s*[a-zA-Z\s]{2,})/i', $text, $locMatches)) {
            $location = trim($locMatches[1]);
        }

        return [
            'full_name' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'website' => $website,
            'job_title' => $jobTitle,
            'location' => $location,
            'social_links' => $socials,
        ];
    }

    /**
     * Match skills against the KeywordDictionary database.
     */
    protected function parseSkills(string $text): array
    {
        $skills = [];
        try {
            $dictionaries = KeywordDictionary::all();
            foreach ($dictionaries as $dict) {
                $keyword = $dict->keyword;
                $synonyms = $dict->synonyms ?? [];
                
                // Match main keyword using word boundaries
                $pattern = '/\b' . preg_quote($keyword, '/') . '\b/i';
                if (preg_match('/[+#\.]/', $keyword)) {
                    $pattern = '/(?<!\w)' . preg_quote($keyword, '/') . '(?!\w)/i';
                }
                
                if (preg_match($pattern, $text)) {
                    $skills[] = $keyword;
                    continue;
                }
                
                // Match synonyms
                foreach ($synonyms as $synonym) {
                    $pattern = '/\b' . preg_quote($synonym, '/') . '\b/i';
                    if (preg_match('/[+#\.]/', $synonym)) {
                        $pattern = '/(?<!\w)' . preg_quote($synonym, '/') . '(?!\w)/i';
                    }
                    if (preg_match($pattern, $text)) {
                        $skills[] = $keyword;
                        break;
                    }
                }
            }
        } catch (\Exception $e) {
            Log::error('Skill extraction failed: ' . $e->getMessage());
        }

        return array_values(array_unique($skills));
    }

    /**
     * Parse education history out of block text.
     */
    protected function parseEducation(string $eduText): array
    {
        $education = [];
        if (empty($eduText)) {
            return $education;
        }

        $lines = array_filter(array_map('trim', explode("\n", $eduText)));
        $degreeDictionary = ['bsc', 'b.sc', 'bachelor', 'msc', 'm.sc', 'master', 'phd', 'doctorate', 'hnd', 'ond', 'associate', 'diploma', 'degree'];
        $currentEdu = null;

        foreach ($lines as $line) {
            $hasDegreeWord = false;
            foreach ($degreeDictionary as $degreeWord) {
                if (preg_match('/\b' . preg_quote($degreeWord, '/') . '\b/i', $line)) {
                    $hasDegreeWord = true;
                    break;
                }
            }

            $hasInstitutionWord = preg_match('/(university|college|school|institute|academy|polytechnic)/i', $line);

            // Date match
            $from = '';
            $to = '';
            if (preg_match('/([0-9]{4})\s*[-–—to]+\s*([0-9]{4}|present)/i', $line, $dateMatches)) {
                $from = $dateMatches[1];
                $to = $dateMatches[2];
            } elseif (preg_match('/\b([0-9]{4})\b/', $line, $yearMatch)) {
                $from = $yearMatch[1];
                $to = $yearMatch[1];
            }

            // Determine if we should start a new education block
            $startNew = false;
            if (!$currentEdu) {
                $startNew = true;
            } elseif ($hasInstitutionWord && !empty($currentEdu['institution'])) {
                $startNew = true;
            } elseif ($hasDegreeWord && !empty($currentEdu['degree'])) {
                $startNew = true;
            }

            if ($startNew) {
                if ($currentEdu) {
                    $education[] = $currentEdu;
                }
                
                $currentEdu = [
                    'institution' => $hasInstitutionWord ? $line : '',
                    'degree' => $hasDegreeWord ? $line : '',
                    'from' => $from ?: '',
                    'to' => $to ?: '',
                ];
            } else {
                if ($hasInstitutionWord) {
                    $currentEdu['institution'] = $line;
                }
                if ($hasDegreeWord) {
                    $currentEdu['degree'] = $line;
                }
                if ($from && empty($currentEdu['from'])) {
                    $currentEdu['from'] = $from;
                    $currentEdu['to'] = $to;
                }
            }
        }

        if ($currentEdu) {
            $education[] = $currentEdu;
        }

        return $education;
    }

    /**
     * Parse experience/employment details.
     */
    protected function parseExperience(string $expText): array
    {
        $experience = [];
        if (empty($expText)) {
            return $experience;
        }

        $lines = array_filter(array_map('trim', explode("\n", $expText)));
        $currentExp = null;

        foreach ($lines as $line) {
            if (empty($line)) continue;

            // Check if it's a bullet point
            $isBullet = preg_match('/^[\*\-\•\s]+/', $line);

            // Check if line contains a date range
            $hasDate = preg_match('/([A-Za-z]{3,9}\s*[0-9]{4}|[0-9]{4})\s*[-–—to]+\s*([A-Za-z]{3,9}\s*[0-9]{4}|[0-9]{4}|present)/i', $line, $dateMatches);

            // Check if line contains job title keywords
            $hasRole = preg_match('/(developer|engineer|manager|designer|analyst|specialist|consultant|architect|lead|writer|accountant|officer|assistant|intern|admin|lead|senior|junior)/i', $line);

            // Determine if we should start a new experience item
            $startNew = false;
            if (!$currentExp) {
                $startNew = true;
            } elseif ($hasDate) {
                // Any line with date range represents a new job entry
                $startNew = true;
            } elseif (!$isBullet && $hasRole) {
                $startNew = true;
            }

            if ($startNew) {
                if ($currentExp) {
                    $currentExp['description'] = trim($currentExp['description']);
                    $experience[] = $currentExp;
                }

                $from = '';
                $to = '';
                if ($hasDate) {
                    $from = $dateMatches[1];
                    $to = $dateMatches[2];
                    $line = trim(str_replace($dateMatches[0], '', $line));
                }

                $role = '';
                if (preg_match('/(developer|engineer|manager|designer|analyst|specialist|consultant|architect|lead|writer|accountant|officer|assistant|intern|admin|lead|senior|junior)/i', $line, $roleMatches)) {
                    $role = $line;
                }

                $company = '';
                if (preg_match('/([a-zA-Z0-9\s]+)\s+(ltd|inc|co|corp|corporation|solutions|technologies|systems|labs|group)/i', $line, $compMatches)) {
                    $company = $compMatches[0];
                }

                $currentExp = [
                    'company' => $company ?: '',
                    'role' => $role ?: '',
                    'from' => $from,
                    'to' => $to,
                    'description' => '',
                ];

                if (empty($role) && empty($company) && !empty($line)) {
                    $currentExp['description'] .= $line . "\n";
                }
            } else {
                if ($currentExp) {
                    $cleanLine = preg_replace('/^[\*\-\•\s]+/', '', $line);
                    $currentExp['description'] .= '• ' . $cleanLine . "\n";
                    
                    if (empty($currentExp['role']) && $hasRole && !$isBullet && strlen($line) < 50) {
                        $currentExp['role'] = $line;
                    } elseif (empty($currentExp['company']) && !$hasRole && !$isBullet && strlen($line) < 50 && preg_match('/(ltd|inc|co|corp|corporation|solutions|technologies|systems|labs|group)/i', $line)) {
                        $currentExp['company'] = $line;
                    }
                }
            }
        }

        if ($currentExp) {
            $currentExp['description'] = trim($currentExp['description']);
            $experience[] = $currentExp;
        }

        // Guess fields where empty
        foreach ($experience as &$exp) {
            if (empty($exp['company'])) {
                $descLines = explode("\n", $exp['description']);
                if (!empty($descLines[0]) && strlen($descLines[0]) < 40 && !preg_match('/^•/', $descLines[0])) {
                    $exp['company'] = $descLines[0];
                    array_shift($descLines);
                    $exp['description'] = implode("\n", $descLines);
                } else {
                    $exp['company'] = 'Unknown Company';
                }
            }
            if (empty($exp['role'])) {
                $exp['role'] = 'Staff Member';
            }
        }

        return $experience;
    }

    /**
     * Parse projects.
     */
    protected function parseProjects(string $projText): array
    {
        $projects = [];
        if (empty($projText)) {
            return $projects;
        }

        $lines = array_filter(array_map('trim', explode("\n", $projText)));
        $currentProj = null;

        foreach ($lines as $line) {
            if (empty($line)) continue;

            $isBullet = preg_match('/^[\*\-\•\s]+/', $line);

            // Extract link
            $link = '';
            if (preg_match('/https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}(?:\/[^\s]*)?/i', $line, $linkMatches)) {
                $link = $linkMatches[0];
                $line = trim(str_replace($link, '', $line));
            }

            // Determine separator inside bullet (e.g. - or : or |)
            $hasSeparator = preg_match('/([-:|–—])/', $line, $sepMatches);

            $startNew = false;
            if (!$currentProj) {
                $startNew = true;
            } elseif ($isBullet && $hasSeparator) {
                // If it's a bullet starting with a separator, it's highly likely a new project!
                $startNew = true;
            } elseif (!$isBullet && strlen($line) < 50) {
                $startNew = true;
            }

            if ($startNew) {
                if ($currentProj) {
                    $currentProj['description'] = trim($currentProj['description']);
                    $projects[] = $currentProj;
                }
                
                $name = preg_replace('/^[\*\-\•\s]+/', '', $line);
                $desc = '';

                // If it has a separator, split name and description
                if ($hasSeparator) {
                    $sep = $sepMatches[0];
                    if (strpos($name, $sep) !== false) {
                        $parts = explode($sep, $name, 2);
                        $name = trim($parts[0]);
                        $desc = isset($parts[1]) && trim($parts[1]) !== '' ? '• ' . trim($parts[1]) : '';
                    }
                }
                
                $currentProj = [
                    'name' => $name,
                    'link' => $link ?: '',
                    'description' => $desc,
                ];
            } else {
                if ($currentProj) {
                    if ($link && empty($currentProj['link'])) {
                        $currentProj['link'] = $link;
                    }
                    $cleanLine = preg_replace('/^[\*\-\•\s]+/', '', $line);
                    $currentProj['description'] .= "\n• " . $cleanLine;
                }
            }
        }

        if ($currentProj) {
            $currentProj['description'] = trim($currentProj['description']);
            $projects[] = $currentProj;
        }

        return $projects;
    }

    /**
     * Parse certifications.
     */
    protected function parseCertifications(string $certText): array
    {
        $certifications = [];
        if (empty($certText)) {
            return $certifications;
        }

        $lines = array_filter(array_map('trim', explode("\n", $certText)));
        foreach ($lines as $line) {
            $name = preg_replace('/^[\*\-\•\s]+/', '', $line);
            if (empty($name)) continue;

            $date = '';
            if (preg_match('/\b(19|20)\d{2}\b/', $line, $yrMatch)) {
                $date = $yrMatch[0];
            }
            $certifications[] = [
                'name' => $name,
                'issuer' => '',
                'date' => $date
            ];
        }

        return $certifications;
    }

    /**
     * Parse languages.
     */
    protected function parseLanguages(string $langText): array
    {
        $languages = [];
        if (empty($langText)) {
            return $languages;
        }

        $lines = explode("\n", $langText);
        foreach ($lines as $line) {
            $cleaned = preg_replace('/^[\*\-\•\s]+/', '', trim($line));
            if (empty($cleaned)) continue;

            // Skip instruction prompts or new section headers
            if (preg_match('/^(provide|please|list|include|select|additional|highlights|summary|experience|education|skills|projects)/i', $cleaned)) {
                continue;
            }

            $parts = explode(',', $cleaned);
            foreach ($parts as $p) {
                $item = trim(preg_replace('/\([^\)]+\)/', '', $p));
                // A valid language name is concise (<= 25 chars, <= 3 words)
                if (!empty($item) && strlen($item) <= 25 && str_word_count($item) <= 3) {
                    $languages[] = $item;
                }
            }
        }

        return array_values(array_filter(array_unique($languages)));
    }

    /**
     * Parse hobbies.
     */
    protected function parseHobbies(string $hobbyText): array
    {
        $hobbies = [];
        if (empty($hobbyText)) {
            return $hobbies;
        }

        $lines = explode("\n", $hobbyText);
        foreach ($lines as $line) {
            $cleaned = preg_replace('/^[\*\-\•\s]+/', '', trim($line));
            if (empty($cleaned)) continue;

            // Skip instruction prompts or new section headers
            if (preg_match('/^(provide|please|list|include|select|additional|highlights|summary|experience|education|skills|projects)/i', $cleaned)) {
                continue;
            }

            $parts = explode(',', $cleaned);
            foreach ($parts as $p) {
                $item = trim($p);
                if (!empty($item) && strlen($item) <= 35 && str_word_count($item) <= 5) {
                    $hobbies[] = $item;
                }
            }
        }

        return array_values(array_filter(array_unique($hobbies)));
    }

    /**
     * Parse references.
     */
    protected function parseReferences(string $refText): array
    {
        $references = [];
        if (empty($refText)) {
            return $references;
        }

        $lines = array_filter(array_map('trim', explode("\n", $refText)));
        foreach ($lines as $line) {
            $line = preg_replace('/^[\*\-\•\s]+/', '', $line);
            if (empty($line)) continue;

            $phone = '';
            if (preg_match('/(\+?[0-9\s\-]{7,})/', $line, $phMatch)) {
                $phone = trim($phMatch[1]);
                $line = trim(str_replace($phone, '', $line));
            }

            $references[] = [
                'name' => trim(rtrim($line, ',- :')),
                'phone' => $phone
            ];
        }

        return $references;
    }
}
