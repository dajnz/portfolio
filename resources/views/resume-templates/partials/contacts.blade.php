{{--
    The contacts list shared by every resume template. `per_line` renders
    one contact per line; `two_columns` uses a table filled row by row,
    left to right; `three_columns` uses a three-column table with a
    reduced font size.
--}}
@php
    $contactsLayout = $data['options']['contacts_layout'] ?? 'per_line';
    $columns = match ($contactsLayout) {
        'two_columns' => 2,
        'three_columns' => 3,
        default => null,
    };
    $tableClass = $contactsLayout === 'three_columns'
        ? 'contacts contacts-three-columns'
        : 'contacts';
@endphp
@if ($columns !== null)
    <table class="{{ $tableClass }}">
        <tbody>
            @foreach (array_chunk($data['contacts'], $columns) as $row)
                <tr>
                    @foreach ($row as $contact)
                        <td>
                            <p class="contact">
                                @if ($contact['name'] !== '')
                                    <span class="label">{{ $contact['name'] }}:</span>
                                @endif
                                <span class="value">{{ $contact['url'] ?? $contact['value'] }}</span>
                            </p>
                        </td>
                    @endforeach
                    @for ($column = count($row); $column < $columns; $column++)
                        <td></td>
                    @endfor
                </tr>
            @endforeach
        </tbody>
    </table>
@else
    @foreach ($data['contacts'] as $contact)
        <p class="contact">
            @if ($contact['name'] !== '')
                <span class="label">{{ $contact['name'] }}:</span>
            @endif
            <span class="value">{{ $contact['url'] ?? $contact['value'] }}</span>
        </p>
    @endforeach
@endif
