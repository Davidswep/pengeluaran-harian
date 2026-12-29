@props(['name'])
<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    @switch($name)
        @case('edit')
            <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/>
            @break
        @case('trash')
            <path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>
            @break
        @case('left')
            <path d="M14 6l-6 6 6 6"/>
            @break
        @case('right')
            <path d="M10 6l6 6-6 6"/>
            @break
        @case('plus')
            <path d="M12 5v14M5 12h14"/>
            @break
        @case('down')
            <path d="M6 9l6 6 6-6"/>
            @break
        @case('close')
            <path d="M18 6L6 18M6 6l12 12"/>
            @break
        @case('eye')
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>
            @break
        @case('eye-off')
            <path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17.5 17.5 0 0 1-3.2 4.3"/><path d="M6.6 6.6A17.3 17.3 0 0 0 2 12s3.5 7 10 7a10.4 10.4 0 0 0 5.4-1.5"/>
            @break
    @endswitch
</svg>
