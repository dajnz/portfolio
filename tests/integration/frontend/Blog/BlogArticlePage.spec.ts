import { flushPromises, mount, type DOMWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { reactive } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { pageRef, pageProps } = vi.hoisted(() => {
    const pageProps = {
        locale: 'en',
        supported_locales: ['en', 'ru'],
    };

    return {
        pageProps,
        pageRef: { value: null as { props: typeof pageProps; url?: string } | null },
    };
});

vi.mock('@inertiajs/vue3', () => ({
    Head: {
        props: [],
        template: '<div style="display:none"><slot /></div>',
    },
    Link: {
        props: ['href'],
        template: '<a :href="href"><slot /></a>',
    },
    router: {
        prefetch: vi.fn(),
        on: () => () => {},
    },
    usePage: () => {
        if (pageRef.value === null) {
            pageRef.value = reactive({ props: pageProps, url: '/blog/vue-composables' });
        }

        return pageRef.value;
    },
}));

vi.mock('@shared-cross/Composables/useAnalytics', () => ({
    useAnalytics: () => ({ track: vi.fn(), setPageContext: vi.fn(), cleanup: vi.fn(), trackPageView: vi.fn() }),
}));

import BlogArticlePage from '@blog/Public/Pages/BlogArticlePage.vue';

const CODE_BLOCK =
    '<pre data-code-block data-language="typescript" data-raw="const x = 1"><code><span style="color:#1e7a5b;">const</span> x = 1</code></pre>';

const ARTICLE = {
    id: 7,
    title: 'Building Reusable Vue Composables',
    slug: 'vue-composables',
    content_html: `
        <h2 id="introduction">Introduction</h2>
        <p>Why composables matter.</p>
        <h3 id="setup">Setup</h3>
        <p>How to write one.</p>
        <h4 id="deep-dive">Deep dive</h4>
        <p>h4 must not reach the TOC.</p>
        ${CODE_BLOCK}
        <aside class="callout callout--warning" data-callout-type="warning">
            <div class="callout__title">Watch out</div>
            <div class="callout__content"><p>Timers leak without cleanup.</p></div>
        </aside>
        <h2 id="conclusion">Conclusion</h2>
        <p>Wrap up.</p>`,
    short_description: 'Composable patterns for stateful logic.',
    published_at: '2026-01-15T00:00:00Z',
    reading_time_minutes: 5,
    lead_image: 'blog/vue-composables.png',
    lead_image_alt: { en: 'Code editor', ru: 'Редактор кода' },
    tags: [
        { id: 11, slug: 'vue', name: 'Vue' },
        { id: 12, slug: 'typescript', name: 'TypeScript' },
    ],
    skill_tags: [{ id: 21, name: 'Vue 3', icon: 'devicon:vuejs' }],
    related: [
        {
            id: 2,
            title: 'Cursor-Based Pagination in PostgreSQL',
            slug: 'cursor-pagination',
            short_description: 'Keyset pagination.',
            published_at: '2025-11-02T00:00:00Z',
            reading_time_minutes: 8,
            lead_image: null,
            lead_image_alt: null,
            tags: [{ id: 12, slug: 'postgresql', name: 'PostgreSQL' }],
            skill_tags: [],
        },
    ],
    views_count: 142,
};

const PAGE_PROPS = {
    article: ARTICLE,
    reactions: { user_reaction: 'like', likes: 12, dislikes: 2 },
    has_projects: true,
    seo: { title: 'Building Reusable Vue Composables — Alex Kovalev', description: 'Notes.' },
};

const mountedWrappers: Array<ReturnType<typeof mount>> = [];
let animationFrames: FrameRequestCallback[] = [];

function mountPage(props: Record<string, unknown> = {}) {
    const wrapper = mount(BlogArticlePage, {
        props: { ...PAGE_PROPS, ...props } as unknown as InstanceType<typeof BlogArticlePage>['$props'],
        attachTo: document.body,
    });
    mountedWrappers.push(wrapper);

    return wrapper;
}

async function flush(): Promise<void> {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushPromises();
}

function stubAnimationFrames(): void {
    animationFrames = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        animationFrames.push(callback);

        return animationFrames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
}

function runAnimationFrames(): void {
    const callbacks = animationFrames;
    animationFrames = [];

    for (const callback of callbacks) {
        callback(0);
    }
}

function tocHeadings(): HTMLElement[] {
    return [
        ...document.querySelectorAll('#article-body h2[id], #article-body h3[id]'),
    ] as HTMLElement[];
}

function setRect(element: HTMLElement, top: number, height = 40): void {
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: top,
        top,
        bottom: top + height,
        left: 0,
        right: 100,
        width: 100,
        height,
        toJSON: () => ({}),
    } as DOMRect);
}

function setHeadingTops(tops: number[]): void {
    tocHeadings().forEach((heading, index) => {
        setRect(heading, tops[index] ?? 100);
    });
}

async function scrollToHeadingTops(tops: number[]): Promise<void> {
    setHeadingTops(tops);
    window.dispatchEvent(new Event('scroll'));
    runAnimationFrames();
    await flush();
}

function tocLinkClasses(toc: Omit<DOMWrapper<Element>, 'exists'>, id: string): string[] {
    return toc.get(`[data-testid="blog-article-page-toc-link-${id}"]`).classes();
}

function articleWithHeadings(count: number): typeof ARTICLE {
    const headings = Array.from({ length: count }, (_, index) => {
        const label = index === 0 ? 'Unique term' : `Heading ${index}`;

        return `<h2 id="heading-${index}">${label}</h2><p>Body ${index}</p>`;
    }).join('');

    return { ...ARTICLE, content_html: headings };
}

describe('BlogArticlePage', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        window.localStorage.clear();
        document.body.innerHTML = '';
        window.history.replaceState({}, '', '/blog/vue-composables');
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 })),
        );
        // The copy button of the mounted CodeBlock reads the clipboard
        // (a getter-only property in happy-dom — defineProperty).
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: vi.fn().mockResolvedValue(undefined) },
            configurable: true,
        });
        animationFrames = [];
    });

    afterEach(() => {
        for (const wrapper of mountedWrappers.splice(0)) {
            wrapper.unmount();
        }

        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('renders the layout, the nav with Blog active and the article content', async () => {
        const wrapper = mountPage();
        await flush();

        expect(wrapper.find('[data-testid="blog-article-page"]').exists()).toBe(true);
        const blogNav = wrapper.get('[data-testid="public-header-nav-/blog"]');
        expect(blogNav.classes()).toContain('is-active');
        expect(wrapper.find('[data-testid="public-header-nav-/projects"]').exists()).toBe(true);

        const content = wrapper.get('[data-testid="blog-article-page-content"]');
        expect(content.get('[data-testid="blog-article-page-content-title"]').text()).toBe(
            'Building Reusable Vue Composables',
        );
        expect(content.text()).toContain('Published: Jan 15, 2026');
        expect(content.text()).toContain('5 min read');
        const metaItems = content
            .get('[data-testid="blog-article-page-content-meta"]')
            .findAll('.article-content__meta-item');
        expect(metaItems).toHaveLength(2);
        expect(metaItems[0].get('svg.article-content__meta-icon').attributes('aria-hidden')).toBe('true');
        expect(metaItems[1].get('svg.article-content__meta-icon').attributes('aria-hidden')).toBe('true');
        const articleChip = content.get('[data-testid="blog-article-page-content-tag-11"]');
        expect(articleChip.text()).toBe('Vue');
        expect(articleChip.attributes('href')).toBe('/blog?article_tags=11');
        const secondArticleChip = content.get('[data-testid="blog-article-page-content-tag-12"]');
        expect(secondArticleChip.text()).toBe('TypeScript');
        expect(secondArticleChip.attributes('href')).toBe('/blog?article_tags=12');
        const skillChip = content.get('[data-testid="blog-article-page-content-skill-21"]');
        expect(skillChip.attributes('href')).toBe('/blog?skill_tags=21');
        expect(content.text()).toContain('Views: 142');
    });

    it('renders the RSS footer link pointing at the feed', async () => {
        const wrapper = mountPage();
        await flush();

        const link = wrapper.get('[data-testid="footer-rss-link"]');
        expect(link.attributes('href')).toBe('/rss');
        expect(link.text()).toBe('RSS');

        // The RSS link sits above the copyright note on the article page.
        const inner = wrapper.get('.footer__inner').element.innerHTML;
        expect(inner.indexOf('footer-rss-link')).toBeLessThan(inner.indexOf('footer__copyright'));
    });

    it('extracts h2/h3 headings only into the TOC (h4 silently dropped)', async () => {
        const wrapper = mountPage();
        await flush();

        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');
        const links = toc.findAll('[data-testid^="blog-article-page-toc-link-"]');
        expect(links.map((link) => link.text())).toEqual([
            'Introduction',
            'Setup',
            'Conclusion',
        ]);
        expect(links[0]?.attributes('title')).toBe('Introduction');
        // No h4 ("Deep dive") entry.
        expect(toc.find('[data-testid*="deep-dive"]').exists()).toBe(false);
    });

    it('navigates to the heading on a TOC link click', async () => {
        const scrollIntoView = vi.fn();
        window.HTMLElement.prototype.scrollIntoView = scrollIntoView;

        const wrapper = mountPage();
        await flush();

        await wrapper
            .get('[data-testid="blog-article-page-toc-link-conclusion"]')
            .trigger('click');
        await flush();

        expect(scrollIntoView).toHaveBeenCalledTimes(1);
        expect(document.activeElement?.id).toBe('conclusion');
        expect(
            tocLinkClasses(wrapper.get('[data-testid="blog-article-page-toc"]'), 'conclusion'),
        ).toContain('is-active');
    });

    it('marks the heading whose top crossed the reading line active, not the next one', async () => {
        stubAnimationFrames();
        const wrapper = mountPage();
        await flush();
        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');
        const [first, second] = tocHeadings();

        await scrollToHeadingTops([-10, 100, 200]);

        expect(tocLinkClasses(toc, first.id)).toContain('is-active');
        expect(tocLinkClasses(toc, second.id)).not.toContain('is-active');
    });

    it('prefers the lowest crossed heading and falls back to the first before it', async () => {
        stubAnimationFrames();
        const wrapper = mountPage();
        await flush();
        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');
        const [first, second, third] = tocHeadings();

        await scrollToHeadingTops([-200, -10, 100]);
        expect(tocLinkClasses(toc, second.id)).toContain('is-active');
        expect(tocLinkClasses(toc, first.id)).not.toContain('is-active');
        expect(tocLinkClasses(toc, third.id)).not.toContain('is-active');

        await scrollToHeadingTops([100, 200, 300]);
        expect(tocLinkClasses(toc, first.id)).toContain('is-active');
    });

    it('selects the last heading at the bottom of the page', async () => {
        stubAnimationFrames();
        const wrapper = mountPage();
        await flush();
        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');
        const [first, , last] = tocHeadings();

        vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
        vi.spyOn(window, 'scrollY', 'get').mockReturnValue(1200);
        vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2000);

        await scrollToHeadingTops([-100, -50, 200]);

        expect(tocLinkClasses(toc, last?.id ?? '')).toContain('is-active');
        expect(tocLinkClasses(toc, first.id)).not.toContain('is-active');
    });

    it('keeps a clicked heading selected until the user scrolls again', async () => {
        stubAnimationFrames();
        window.HTMLElement.prototype.scrollIntoView = vi.fn();
        const wrapper = mountPage();
        await flush();
        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');
        const [first] = tocHeadings();

        await wrapper
            .get('[data-testid="blog-article-page-toc-link-conclusion"]')
            .trigger('click');
        await flush();
        await scrollToHeadingTops([-10, 100, 200]);
        expect(tocLinkClasses(toc, 'conclusion')).toContain('is-active');

        window.dispatchEvent(new Event('wheel'));
        await scrollToHeadingTops([-10, 100, 200]);
        expect(tocLinkClasses(toc, first.id)).toContain('is-active');
        expect(tocLinkClasses(toc, 'conclusion')).not.toContain('is-active');
    });

    it('centers the active TOC item inside its own scroll container', async () => {
        stubAnimationFrames();
        window.HTMLElement.prototype.scrollIntoView = vi.fn();
        const wrapper = mountPage();
        await flush();
        const scroll = wrapper.get('.table-of-contents__scroll').element as HTMLElement;
        const link = wrapper.get(
            '[data-testid="blog-article-page-toc-link-introduction"]',
        ).element as HTMLElement;

        Object.defineProperty(scroll, 'clientHeight', { configurable: true, value: 200 });
        setRect(scroll, 0, 200);
        setRect(link, 100, 20);
        const scrollTo = vi.fn();
        scroll.scrollTo = scrollTo;

        await wrapper
            .get('[data-testid="blog-article-page-toc-link-introduction"]')
            .trigger('click');
        await flush();

        expect(scrollTo).toHaveBeenCalledWith({ top: 10, behavior: 'smooth' });
    });

    it('keeps the active section across a locale switch', async () => {
        window.HTMLElement.prototype.scrollIntoView = vi.fn();
        const wrapper = mountPage();
        await flush();
        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');

        await wrapper
            .get('[data-testid="blog-article-page-toc-link-introduction"]')
            .trigger('click');
        await flush();
        expect(tocLinkClasses(toc, 'introduction')).toContain('is-active');

        await wrapper.setProps({
            article: {
                ...ARTICLE,
                content_html: `
                    <h2 id="vvedenie">Введение</h2>
                    <p>Почему композаблы важны.</p>
                    <h3 id="nastroyka">Настройка</h3>
                    <p>Как написать.</p>
                    <h4 id="glubzhe">Глубже</h4>
                    <h2 id="zaklyuchenie">Заключение</h2>`,
            },
        });
        await flush();

        expect(
            toc.findAll('[data-testid^="blog-article-page-toc-link-"]').map((link) => link.text()),
        ).toEqual(['Введение', 'Настройка', 'Заключение']);
        expect(tocLinkClasses(toc, 'vvedenie')).toContain('is-active');
        expect(tocLinkClasses(toc, 'nastroyka')).not.toContain('is-active');
    });

    it('shows the TOC filter above 30 headings and filters the list', async () => {
        const wrapper = mountPage({ article: articleWithHeadings(31) });
        await flush();
        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');
        const filter = toc.get('[data-testid="blog-article-page-toc-filter"]');

        expect(filter.attributes('placeholder')).toBe('Filter sections...');
        expect(toc.findAll('[data-testid^="blog-article-page-toc-link-"]')).toHaveLength(31);

        await filter.setValue('unique');
        const matches = toc.findAll('[data-testid^="blog-article-page-toc-link-"]');
        expect(matches).toHaveLength(1);
        expect(matches[0]?.attributes('title')).toBe('Unique term');

        await filter.setValue('no-such-section');
        expect(toc.findAll('[data-testid^="blog-article-page-toc-link-"]')).toHaveLength(0);
        expect(toc.get('[data-testid="blog-article-page-toc-no-matches"]').text()).toBe(
            'No matching sections.',
        );
    });

    it('hides the TOC filter at 30 headings', async () => {
        const wrapper = mountPage({ article: articleWithHeadings(30) });
        await flush();

        expect(wrapper.find('[data-testid="blog-article-page-toc-filter"]').exists()).toBe(false);
    });

    it('never renders the TOC filter in the mobile panel', async () => {
        mountPage({ article: articleWithHeadings(31) });
        await flush();
        const mobile = document.querySelector(
            '[data-testid="blog-article-page-toc-mobile"]',
        ) as HTMLElement;
        (mobile.querySelector(
            '[data-testid="blog-article-page-toc-mobile-toggle"]',
        ) as HTMLElement).click();
        await flush();

        expect(mobile.querySelector('[data-testid="blog-article-page-toc-filter"]')).toBeNull();
        expect(
            mobile.querySelectorAll('[data-testid^="blog-article-page-toc-mobile-link-"]'),
        ).toHaveLength(31);
    });

    it('mounts the CodeBlock over the data-code-block marker with the copy button', async () => {
        const wrapper = mountPage();
        await flush();

        const codeBlock = wrapper.get('[data-testid="blog-article-page-content-code-0"]');
        expect(codeBlock.find('.code-block__language').text()).toBe('typescript');
        expect(codeBlock.find('pre code').text()).toContain('const x = 1');

        await codeBlock.get('[data-testid="blog-article-page-content-code-0-copy"]').trigger('click');
        await flush();

        expect(navigator.clipboard.writeText).toHaveBeenCalledWith('const x = 1');
        expect(codeBlock.get('[data-testid="blog-article-page-content-code-0-copy"]').text()).toBe(
            'Copied!',
        );

        // The copy state change is announced via a polite status region.
        const status = codeBlock.get('[data-testid="blog-article-page-content-code-0-copy-status"]');
        expect(status.attributes('role')).toBe('status');
        expect(status.attributes('aria-live')).toBe('polite');
        expect(status.text()).toBe('Copied!');
    });

    it('mounts the CalloutBlock over the data-callout-type marker with the type styling', async () => {
        const wrapper = mountPage();
        await flush();

        const callout = wrapper.get('[data-testid="blog-article-page-content-callout-0"]');
        expect(callout.attributes('data-callout-type')).toBe('warning');
        expect(callout.classes()).toContain('callout--warning');
        // The markdown `> [!WARNING] Watch out` title drives the heading.
        expect(callout.find('.callout__title').text()).toBe('Watch out');
        expect(callout.find('.callout__content').text()).toContain('Timers leak without cleanup.');
    });

    it('renders the reactions widget with the visitor reaction highlighted', async () => {
        const wrapper = mountPage();
        await flush();

        const reactions = wrapper.get('[data-testid="blog-article-page-content-reactions"]');
        const like = reactions.get('[data-testid="blog-article-page-content-reactions-like"]');
        const dislike = reactions.get(
            '[data-testid="blog-article-page-content-reactions-dislike"]',
        );

        expect(like.attributes('aria-pressed')).toBe('true');
        expect(dislike.attributes('aria-pressed')).toBe('false');
        expect(like.text()).toContain('12');
        expect(dislike.text()).toContain('2');
    });

    it('posts a reaction and updates the counts from the response', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(
                new Response(
                    JSON.stringify({
                        data: { reaction: 'dislike', likes: 12, dislikes: 3 },
                    }),
                    { status: 200 },
                ),
            );
        vi.stubGlobal('fetch', fetchMock);

        const wrapper = mountPage();
        await flush();

        await wrapper
            .get('[data-testid="blog-article-page-content-reactions-dislike"]')
            .trigger('click');
        await flush();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/blog/7/reaction',
            expect.objectContaining({ method: 'POST' }),
        );
        const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
        expect(body).toEqual({ reaction: 'dislike' });

        const reactions = wrapper.get('[data-testid="blog-article-page-content-reactions"]');
        expect(
            reactions.get('[data-testid="blog-article-page-content-reactions-dislike"]').text(),
        ).toContain('3');
    });

    it('undoes the reaction when the same reaction is clicked again', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(
                new Response(
                    JSON.stringify({ data: { reaction: null, likes: 11, dislikes: 2 } }),
                    { status: 200 },
                ),
            );
        vi.stubGlobal('fetch', fetchMock);

        const wrapper = mountPage();
        await flush();

        const like = wrapper.get('[data-testid="blog-article-page-content-reactions-like"]');
        expect(like.attributes('aria-pressed')).toBe('true');

        await like.trigger('click');
        await flush();

        const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
        expect(body).toEqual({ reaction: 'like' });
        expect(like.attributes('aria-pressed')).toBe('false');
        expect(like.text()).toContain('11');
    });

    it('hides the reactions widget when the wire sends null (flag off or preview)', async () => {
        const wrapper = mountPage({ reactions: null });
        await flush();

        expect(
            wrapper.find('[data-testid="blog-article-page-content-reactions"]').exists(),
        ).toBe(false);
        expect(wrapper.text()).toContain('Views: 142');
    });

    it('renders the related posts as compact cards and hides the section when empty', async () => {
        const wrapper = mountPage();
        await flush();

        const related = wrapper.get('[data-testid="blog-article-page-related"]');
        expect(related.get('h2').text()).toBe('Related Articles');
        const card = related.get('[data-testid="blog-article-page-related-card-2"]');
        expect(card.get('a.article-card__link').attributes('href')).toBe('/blog/cursor-pagination');
        expect(card.find('img').exists()).toBe(false);

        const empty = mountPage({ article: { ...ARTICLE, related: [] } });
        await flush();
        expect(empty.find('[data-testid="blog-article-page-related"]').exists()).toBe(false);
    });

    it('keeps the TOC sidebar with an empty message when the article has no headings', async () => {
        const wrapper = mountPage({
            article: { ...ARTICLE, content_html: '<p>No headings here at all.</p>' },
        });
        await flush();

        const toc = wrapper.get('[data-testid="blog-article-page-toc"]');
        expect(toc.get('[data-testid="blog-article-page-toc-empty"]').text()).toBe(
            'No headings in this article.',
        );
        expect(toc.findAll('[data-testid^="blog-article-page-toc-link-"]')).toHaveLength(0);

        // The mobile floating variant shows the same empty message. It is
        // teleported to <body> (fixed positioning out of the container-
        // type main), so it is queried on the document.
        const mobile = document.querySelector(
            '[data-testid="blog-article-page-toc-mobile"]',
        ) as HTMLElement;
        (
            mobile.querySelector(
                '[data-testid="blog-article-page-toc-mobile-toggle"]',
            ) as HTMLElement
        ).click();
        await flush();
        expect(
            document.querySelector('[data-testid="blog-article-page-toc-mobile-empty"]')
                ?.textContent,
        ).toBe('No headings in this article.');
    });

    it('shows the localized type heading for title-less callouts', async () => {
        const wrapper = mountPage({
            article: {
                ...ARTICLE,
                content_html:
                    '<aside class="callout callout--tip" data-callout-type="tip">' +
                    '<div class="callout__content"><p>Bare tip.</p></div></aside>',
            },
        });
        await flush();

        const callout = wrapper.get('[data-testid="blog-article-page-content-callout-0"]');
        expect(callout.attributes('data-callout-type')).toBe('tip');
        // No markdown title — the localized type label takes over.
        expect(callout.find('.callout__title').text()).toBe('Tip');
        expect(callout.find('.callout__title .callout__title-icon').exists()).toBe(true);
        expect(callout.find('.callout__content').text()).toContain('Bare tip.');
    });

    it('renders the mobile TOC floating button with the same headings', async () => {
        mountPage();
        await flush();

        const mobile = document.querySelector(
            '[data-testid="blog-article-page-toc-mobile"]',
        ) as HTMLElement;
        const toggle = mobile.querySelector(
            '[data-testid="blog-article-page-toc-mobile-toggle"]',
        ) as HTMLElement;
        expect(toggle.getAttribute('aria-expanded')).toBe('false');

        toggle.click();
        await flush();

        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        const mobileLinks = mobile.querySelectorAll(
            '[data-testid^="blog-article-page-toc-mobile-link-"]',
        );
        expect(mobileLinks).toHaveLength(3);
        expect(mobileLinks[0].textContent).toBe('Introduction');
        expect(mobileLinks[0].getAttribute('title')).toBe('Introduction');
    });

    it('closes the mobile TOC on Escape and refocuses the toggle', async () => {
        mountPage();
        await flush();

        const mobile = document.querySelector(
            '[data-testid="blog-article-page-toc-mobile"]',
        ) as HTMLElement;
        const toggle = mobile.querySelector(
            '[data-testid="blog-article-page-toc-mobile-toggle"]',
        ) as HTMLElement;

        toggle.click();
        await flush();
        expect(toggle.getAttribute('aria-expanded')).toBe('true');

        mobile.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await flush();

        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(toggle);
    });
});
