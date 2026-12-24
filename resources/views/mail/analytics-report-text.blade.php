{{ __('mail.analytics_title') }}
{{ $periodLabel }}

{{ __('mail.analytics_total_page_views') }}: {{ $digest->pageViews }}
{{ __('mail.analytics_unique_visitors') }}: {{ $digest->uniqueVisitors }}
{{ __('mail.analytics_feedback_submissions') }}: {{ $digest->feedbackSubmissions }}

{{ __('mail.analytics_top_article') }}
@if ($digest->topArticle !== null)
{{ __('mail.analytics_article') }}: {{ $digest->topArticle->title }}
{{ __('mail.analytics_views') }}: {{ $digest->topArticle->views }}
@else
{{ __('mail.analytics_none') }}
@endif
