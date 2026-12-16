{{--
    Resume PDF template: `modern` — single column, accent color bar,
    generous whitespace. Receives the assembled per-locale `data` (visible
    sections only) + `locale`. dompdf-rendered: self-contained CSS only,
    system fonts (DejaVu — Cyrillic-safe).
--}}
@php
    $order = collect($data['sections'])
        ->filter(fn (array $section): bool => $section['visible'])
        ->sortBy('order')
        ->keys()
        ->all();
    $period = fn (array $item): string => substr((string) $item['started_at'], 0, 4)
        .' – '
        .($item['ended_at'] === null ? __('resume.present') : substr((string) $item['ended_at'], 0, 4));
    $companyLabel = function (array $item): string {
        $parts = array_filter(
            [$item['company_name'], $item['company_country']],
            fn (?string $value): bool => $value !== null && trim($value) !== '',
        );

        return implode(', ', $parts);
    };
    $showContactsHeading = $data['options']['contacts_show_heading'] ?? true;
    $showExperienceSkills = $data['options']['experience_show_skills'] ?? true;
@endphp
<!DOCTYPE html>
<html lang="{{ $locale }}">
<head>
    <meta charset="utf-8">
    <style>
        @page { margin: 48px 56px; }
        * { box-sizing: border-box; }
        body {
            font-family: DejaVu Sans, sans-serif;
            font-size: 11pt;
            line-height: 1.5;
            color: #1f2937;
            margin: 0;
        }
        header {
            border-bottom: 3px solid #2563eb;
            padding-bottom: 16px;
            margin-bottom: 24px;
        }
        h1 { font-size: 24pt; margin: 0 0 4px; color: #111827; }
        .title { font-size: 12pt; color: #4b5563; margin: 0; }
        h2 {
            font-size: 12pt;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #2563eb;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 4px;
            margin: 24px 0 10px;
        }
        .about { margin: 0; }
        .skill-group { margin: 0 0 8px; }
        .skill-group-name { font-weight: bold; color: #374151; }
        .skill { margin: 0 0 2px; }
        .skill .level { color: #6b7280; font-size: 9.5pt; }
        .experience-item { margin-bottom: 14px; }
        .experience-item h3 { font-size: 11.5pt; margin: 0 0 2px; color: #111827; }
        .company { color: #4b5563; margin: 0 0 4px; }
        .period { color: #6b7280; font-size: 9.5pt; }
        .achievements { margin: 4px 0 0; padding-left: 18px; }
        .achievements li { margin-bottom: 2px; }
        .tech-tags { color: #6b7280; font-size: 9.5pt; margin: 2px 0 0; }
        table.contacts { width: 100%; border-collapse: collapse; }
        table.contacts td { width: 50%; vertical-align: top; padding: 0 10px 0 0; }
        table.contacts.contacts-three-columns td { width: 33.333%; }
        table.contacts.contacts-three-columns .contact { font-size: 8pt; }
        .contact { margin: 0 0 4px; }
        .contact .label { font-weight: bold; color: #374151; }
        .contact .value { color: #4b5563; }
    </style>
</head>
<body>
    {{-- The visible sections render in their layout order — `$order` is
         the render sequence, not a visibility gate (the @if blocks below
         skip empty sections). --}}
    @foreach ($order as $section)
        @if ($section === 'header')
            <header>
                <h1>{{ $data['header']['name'] }}</h1>
                <p class="title">{{ $data['header']['title'] }}</p>
            </header>
        @elseif ($section === 'about_me' && $data['about'] !== '')
            <h2>{{ __('resume.section_about_me') }}</h2>
            <p class="about">{{ $data['about'] }}</p>
        @elseif ($section === 'skills' && $data['skills'] !== [])
            <h2>{{ __('resume.section_skills') }}</h2>
            @include('resume-templates.partials.skills', ['data' => $data])
        @elseif ($section === 'experience' && $data['experience'] !== [])
            <h2>{{ __('resume.section_experience') }}</h2>
            @foreach ($data['experience'] as $item)
                @php $company = $companyLabel($item); @endphp
                <div class="experience-item">
                    <h3>{{ $item['position'] }}</h3>
                    @if ($company !== '')
                        <p class="company">{{ $company }} <span class="period">· {{ $period($item) }}</span></p>
                    @else
                        <p class="period">{{ $period($item) }}</p>
                    @endif
                    @if ($item['achievements'] !== [])
                        <ul class="achievements">
                            @foreach ($item['achievements'] as $achievement)
                                <li>{{ $achievement['description'] }}</li>
                            @endforeach
                        </ul>
                    @endif
                    @if ($showExperienceSkills && $item['tech_tags'] !== [])
                        <p class="tech-tags">{{ implode(' · ', $item['tech_tags']) }}</p>
                    @endif
                </div>
            @endforeach
        @elseif ($section === 'contacts' && $data['contacts'] !== [])
            @if ($showContactsHeading)
                <h2>{{ __('resume.section_contacts') }}</h2>
            @endif
            @include('resume-templates.partials.contacts', ['data' => $data])
        @endif
    @endforeach
</body>
</html>
