
const content_dirs = {
    en: 'contents/',
    zh: 'contents/zh/',
};
const config_file = 'config.yml'

let currentLang = 'en';
let slideshowInitialized = false;
let scrollSpyInstance = null;

function getContentDir() {
    return Object.prototype.hasOwnProperty.call(content_dirs, currentLang)
        ? content_dirs[currentLang]
        : content_dirs.en;
}

const allowedUrlProtocols = ['http:', 'https:', 'mailto:', 'tel:'];
const configOnlyKeys = ['nav', 'sections', 'backgrounds', 'background-interval-ms', 'background-overlay'];

function stringifyValue(value) {
    return value == null ? '' : value.toString();
}

function decodeText(value) {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = String(value);
    return textarea.value;
}

function setElementValue(element, value) {
    if (value && typeof value === 'object') {
        if ('text' in value) {
            element.textContent = decodeText(value.text);
        }
        if ('href' in value && element instanceof HTMLAnchorElement) {
            element.href = value.href;
        }
        return;
    }

    element.textContent = decodeText(value);
}

function renderNavigation(navItems) {
    const navbarItems = document.getElementById('navbar-items');
    if (!navbarItems || !Array.isArray(navItems)) {
        return;
    }

    navbarItems.replaceChildren();

    navItems.forEach((item) => {
        if (!item || !item.text || !item.href) {
            return;
        }

        const listItem = document.createElement('li');
        const link = document.createElement('a');

        listItem.className = 'nav-item';
        link.className = 'nav-link me-lg-3';
        link.href = item.href;
        link.textContent = decodeText(item.text);

        listItem.appendChild(link);
        navbarItems.appendChild(listItem);
    });
}

function normalizeSections(sections) {
    if (!Array.isArray(sections)) {
        return [];
    }

    return sections
        .map((section) => {
            if (typeof section === 'string' && section.trim() !== '') {
                return {
                    id: section,
                    nav: section.toUpperCase(),
                    href: '#' + section,
                };
            }

            if (!section || typeof section !== 'object' || !section.id) {
                return null;
            }

            return {
                id: section.id,
                nav: section.nav || section.text || section.id.toUpperCase(),
                title: section.title || section.heading || section.nav || section.text || section.id.toUpperCase(),
                icon: section.icon || '',
                href: section.href || '#' + section.id,
            };
        })
        .filter(Boolean);
}

function getNavigationItems(yml) {
    const sections = normalizeSections(yml.sections);
    if (sections.length > 0) {
        return sections.map((section) => ({
            text: section.nav,
            href: section.href,
        }));
    }

    return Array.isArray(yml.nav) ? yml.nav : [];
}

function activateScrollSpy() {
    const mainNav = document.body.querySelector('#mainNav');
    if (!mainNav) {
        return;
    }
    if (scrollSpyInstance) {
        scrollSpyInstance.dispose();
    }
    scrollSpyInstance = new bootstrap.ScrollSpy(document.body, {
        target: '#mainNav',
        offset: 74,
    });
}

function bindResponsiveNavbar() {
    const navbarToggler = document.body.querySelector('.navbar-toggler');
    const responsiveNavItems = [].slice.call(
        document.querySelectorAll('#navbarResponsive .nav-link')
    );

    responsiveNavItems.map(function (responsiveNavItem) {
        responsiveNavItem.addEventListener('click', () => {
            if (navbarToggler && window.getComputedStyle(navbarToggler).display !== 'none') {
                navbarToggler.click();
            }
        });
    });
}

let currentRailSections = [];
let railScrollInitialized = false;

const sectionRailCaptions = {
    en: 'On this page',
    zh: '本页导航',
};

function buildSectionRail(sections) {
    const list = document.getElementById('section-rail-list');
    const caption = document.getElementById('section-rail-caption');
    if (!list) {
        return;
    }

    if (caption) {
        caption.textContent = currentLang === 'zh' ? sectionRailCaptions.zh : sectionRailCaptions.en;
    }

    list.replaceChildren();

    sections.forEach((section) => {
        const item = document.createElement('li');
        item.className = 'section-rail-item';
        item.dataset.section = section.id;

        const link = document.createElement('a');
        link.className = 'section-rail-link';
        link.href = section.href;

        const dot = document.createElement('span');
        dot.className = 'section-rail-dot';

        const labels = document.createElement('span');
        labels.className = 'section-rail-labels';

        const main = document.createElement('span');
        main.className = 'section-rail-main';
        main.textContent = decodeText(section.nav || section.id);

        const sub = document.createElement('span');
        sub.className = 'section-rail-sub';
        sub.textContent = decodeText(section.title || '');

        labels.appendChild(main);
        labels.appendChild(sub);
        link.appendChild(dot);
        link.appendChild(labels);
        item.appendChild(link);
        list.appendChild(item);
    });

    currentRailSections = sections;

    if (!railScrollInitialized) {
        initSectionRailScroll();
        railScrollInitialized = true;
    }

    updateSectionRail();
}

function initSectionRailScroll() {
    let ticking = false;

    const schedule = () => {
        if (ticking) {
            return;
        }
        ticking = true;
        window.requestAnimationFrame(() => {
            ticking = false;
            updateSectionRail();
        });
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
}

function updateSectionRail() {
    const rail = document.getElementById('section-rail');
    if (!rail || currentRailSections.length === 0) {
        return;
    }

    const mainNav = document.getElementById('mainNav');
    const ids = currentRailSections.map((section) => section.id);
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    // Reveal the rail only once the hero has been scrolled past.
    rail.classList.toggle('is-visible', scrollTop > 360);
    if (mainNav) {
        mainNav.classList.toggle('is-scrolled', scrollTop > 10);
    }

    // Active section = the last section whose top has passed the probe line.
    const probe = 120;
    let activeId = ids[0];

    if (scrollTop >= maxScroll - 2) {
        activeId = ids[ids.length - 1];
    } else {
        for (const id of ids) {
            const element = document.getElementById(id);
            if (!element) {
                continue;
            }
            if (element.getBoundingClientRect().top <= probe) {
                activeId = id;
            } else {
                break;
            }
        }
    }

    const activeIndex = ids.indexOf(activeId);
    document.querySelectorAll('.section-rail-item').forEach((item) => {
        const index = ids.indexOf(item.dataset.section);
        item.classList.toggle('is-active', index === activeIndex);
        item.classList.toggle('is-adjacent', index === activeIndex - 1 || index === activeIndex + 1);
    });
}

function renderSections(sections) {
    const sectionsContainer = document.getElementById('sections');
    if (!sectionsContainer) {
        return;
    }

    sectionsContainer.replaceChildren();

    sections.forEach((section, index) => {
        const sectionElement = document.createElement('section');
        const container = document.createElement('div');
        const header = document.createElement('header');
        const title = document.createElement('h2');
        const body = document.createElement('div');

        sectionElement.id = section.id;
        sectionElement.className = [
            index % 2 === 0 ? 'bg-gradient-primary-to-secondary-light' : 'bg-gradient-primary-to-secondary-gray',
        ].join(' ');

        container.className = 'container px-5';

        if (section.titleId) {
            title.id = section.titleId;
        }

        if (section.icon) {
            const icon = document.createElement('i');
            icon.classList.add('bi', section.icon);
            title.appendChild(icon);
            title.appendChild(document.createTextNode('\u00a0'));
        }

        title.appendChild(document.createTextNode(decodeText(section.title)));
        body.className = 'main-body';
        body.id = section.id + '-md';

        header.appendChild(title);
        container.appendChild(header);
        container.appendChild(body);
        sectionElement.appendChild(container);
        sectionsContainer.appendChild(sectionElement);
    });
}

function normalizeBackgrounds(backgrounds) {
    if (Array.isArray(backgrounds)) {
        return backgrounds.filter((background) => typeof background === 'string' && background.trim() !== '');
    }

    if (typeof backgrounds === 'string' && backgrounds.trim() !== '') {
        return [backgrounds];
    }

    return [];
}

function chooseInitialBackgroundIndex(backgroundCount) {
    if (!Number.isFinite(backgroundCount) || backgroundCount <= 1) {
        return 0;
    }

    return Math.floor(Math.random() * backgroundCount);
}

window.chooseInitialBackgroundIndex = chooseInitialBackgroundIndex;

function initBackgroundSlideshow(yml) {
    const backgrounds = normalizeBackgrounds(yml.backgrounds);
    const layers = [...document.querySelectorAll('.top-section-bg')];
    const interval = Number(yml['background-interval-ms']) || 7000;
    const overlay = Number(yml['background-overlay']);

    if (Number.isFinite(overlay)) {
        document.documentElement.style.setProperty('--top-section-overlay', Math.min(0.85, Math.max(0, overlay)));
    }

    if (backgrounds.length === 0 || layers.length === 0) {
        return;
    }

    let activeLayer = 0;
    let activeBackground = chooseInitialBackgroundIndex(backgrounds.length);

    layers[activeLayer].style.backgroundImage = `url("${backgrounds[activeBackground]}")`;

    if (backgrounds.length === 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    window.setInterval(() => {
        const nextLayer = activeLayer === 0 ? 1 : 0;
        activeBackground = (activeBackground + 1) % backgrounds.length;

        layers[nextLayer].style.backgroundImage = `url("${backgrounds[activeBackground]}")`;
        layers[nextLayer].classList.add('top-section-bg-active');
        layers[activeLayer].classList.remove('top-section-bg-active');
        activeLayer = nextLayer;
    }, Math.max(2500, interval));
}

function sanitizeMarkdownHtml(html) {
    const template = document.createElement('template');
    template.innerHTML = html;

    template.content.querySelectorAll('script, style, iframe, object, embed, link, meta, base, form, input, button').forEach((node) => {
        node.remove();
    });

    template.content.querySelectorAll('*').forEach((node) => {
        [...node.attributes].forEach((attribute) => {
            const name = attribute.name.toLowerCase();
            const value = attribute.value.trim();

            if (name.startsWith('on')) {
                node.removeAttribute(attribute.name);
                return;
            }

            if (['href', 'src'].includes(name)) {
                try {
                    const url = new URL(value, window.location.href);
                    if (!allowedUrlProtocols.includes(url.protocol)) {
                        node.removeAttribute(attribute.name);
                    }
                } catch {
                    node.removeAttribute(attribute.name);
                }
            }
        });
    });

    return template.innerHTML;
}

function typesetMath() {
    if (!window.MathJax || !MathJax.startup || !MathJax.typesetPromise) {
        return Promise.resolve();
    }

    return MathJax.startup.promise.then(() => MathJax.typesetPromise());
}

function loadConfig() {
    return fetch(getContentDir() + config_file)
        .then(response => response.text())
        .then(text => jsyaml.load(text) || {})
        .catch(error => {
            console.log(error);
            return {};
        });
}

function applyConfig(yml) {
    Object.keys(yml).forEach(key => {
        if (configOnlyKeys.includes(key)) {
            return;
        }

        const element = document.getElementById(key);
        const value = yml[key];

        if (!element) {
            console.log("Unknown id and value: " + key + "," + stringifyValue(value))
            return;
        }

        try {
            setElementValue(element, value);
        } catch {
            console.log("Invalid id and value: " + key + "," + stringifyValue(value))
        }
    });
}

function getConfiguredSections(yml) {
    const sections = normalizeSections(yml.sections);
    if (sections.length > 0) {
        return sections.map((section) => section.id);
    }

    return [...document.querySelectorAll('[id$="-md"]')].map((element) => {
        return element.id.replace(/-md$/, '');
    });
}

function loadMarkdownSection(name) {
    return fetch(getContentDir() + name + '.md')
        .then(response => response.text())
        .then(markdown => {
            const target = document.getElementById(name + '-md');
            if (!target) {
                console.log("Unknown markdown section: " + name);
                return;
            }

            const html = sanitizeMarkdownHtml(marked.parse(markdown));
            target.innerHTML = html;
        })
        .catch(error => console.log(error));
}

function markSiteReady() {
    document.body.classList.remove('site-loading');
    document.body.classList.add('site-ready');
}

function updateLangButtons() {
    document.querySelectorAll('.lang-btn').forEach((button) => {
        button.classList.toggle('active', button.getAttribute('data-lang') === currentLang);
    });
}

function bindLanguageSwitch() {
    document.querySelectorAll('.lang-btn').forEach((button) => {
        button.addEventListener('click', () => {
            const lang = button.getAttribute('data-lang');
            if (lang && lang !== currentLang) {
                setLanguage(lang);
            }
            const navbarToggler = document.body.querySelector('.navbar-toggler');
            if (navbarToggler && window.getComputedStyle(navbarToggler).display !== 'none') {
                navbarToggler.click();
            }
        });
    });
}

function initLanguage() {
    let saved = null;
    try {
        saved = localStorage.getItem('academic-homepage-lang');
    } catch {
        saved = null;
    }
    currentLang = saved === 'zh' ? 'zh' : 'en';
    updateLangButtons();
}

function setLanguage(lang) {
    currentLang = Object.prototype.hasOwnProperty.call(content_dirs, lang) ? lang : 'en';
    try {
        localStorage.setItem('academic-homepage-lang', currentLang);
    } catch {
        // localStorage may be unavailable (e.g. private browsing); ignore.
    }
    updateLangButtons();
    renderPage().catch((error) => console.log(error));
}

function renderPage() {
    return loadConfig()
        .then((yml) => {
            applyConfig(yml);
            const sections = normalizeSections(yml.sections);

            renderNavigation(getNavigationItems(yml));
            renderSections(sections);
            buildSectionRail(sections);

            if (!slideshowInitialized) {
                initBackgroundSlideshow(yml);
                slideshowInitialized = true;
            }

            activateScrollSpy();
            bindResponsiveNavbar();

            return Promise.all(getConfiguredSections(yml).map(loadMarkdownSection));
        })
        .then(() => typesetMath())
        .then(() => updateSectionRail());
}

window.addEventListener('DOMContentLoaded', event => {
    marked.use({ mangle: false, headerIds: false });
    initLanguage();
    bindLanguageSwitch();

    renderPage()
        .catch(error => console.log(error))
        .finally(() => markSiteReady());

});
