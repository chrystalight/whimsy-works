// =============================================
// WHIMSY WORKS - Main JavaScript
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    // Mobile Menu Toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const nav = document.querySelector('.nav');

    if (mobileMenuBtn && nav) {
        function setMenu(open) {
            mobileMenuBtn.classList.toggle('active', open);
            nav.classList.toggle('active', open);
            mobileMenuBtn.setAttribute('aria-expanded', String(open));
        }

        mobileMenuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('active')));

        // Close menu when clicking on a link
        nav.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => setMenu(false));
        });

        // Close menu when clicking outside
        document.addEventListener('click', function(e) {
            if (!nav.contains(e.target) && !mobileMenuBtn.contains(e.target)) setMenu(false);
        });
    }

    // Smooth scroll for anchor links (backup for browsers without CSS smooth scroll)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;

            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Keep the footer's copyright year current
    const footerYear = document.querySelector('.footer-year');
    if (footerYear) footerYear.textContent = new Date().getFullYear();

    // Events calendar — data lives in events-data.js. Upcoming/past and the
    // sort order are computed here from each event's date, so nothing ever
    // needs to be moved by hand as events pass.
    const upcomingList = document.getElementById('upcoming-events-list');
    const pastList = document.getElementById('past-events-list');

    if (upcomingList && pastList && typeof EVENTS !== 'undefined') {
        const now = new Date();
        const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
        const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

        function buildEventCard(ev, isPast) {
            const [year, month, day] = ev.date.split('-').map(Number);
            const badgeSlug = (ev.badge || '').toLowerCase().replace(/[^a-z]/g, '');

            const card = document.createElement('div');
            card.className = 'event-card' + (isPast ? ' past' : '');
            card.innerHTML = `
                <div class="event-date-block">
                    <span class="event-month">${MONTHS[month - 1]}</span>
                    <span class="event-day">${day}</span>
                    <span class="event-year">${year}</span>
                </div>
                <div class="event-info">
                    <div class="event-header">
                        <h3 class="event-title">${ev.title}</h3>
                        ${ev.badge ? `<span class="event-badge event-badge-${badgeSlug}">${ev.badge}</span>` : ''}
                    </div>
                    ${ev.charity ? `<p class="event-charity">${ev.charity}</p>` : ''}
                    ${ev.location ? `<p class="event-location">${ev.location}</p>` : ''}
                    ${!isPast && ev.time ? `<p class="event-time">${ev.time}</p>` : ''}
                    ${ev.description ? `<p class="event-description">${ev.description}</p>` : ''}
                    ${!isPast && ev.link ? `<a href="${ev.link.url}" target="_blank" rel="noopener" class="btn btn-secondary event-btn">${ev.link.text || 'Learn More →'}</a>` : ''}
                </div>
            `;
            return card;
        }

        const upcoming = EVENTS.filter(ev => ev.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date));
        const past = EVENTS.filter(ev => ev.date < todayStr).sort((a, b) => b.date.localeCompare(a.date));

        upcoming.forEach(ev => upcomingList.appendChild(buildEventCard(ev, false)));
        past.forEach(ev => pastList.appendChild(buildEventCard(ev, true)));

        const emptyState = document.getElementById('events-empty');
        if (emptyState) emptyState.style.display = upcoming.length === 0 ? 'block' : 'none';

        const pastGroup = document.getElementById('past-events-group');
        if (pastGroup) pastGroup.style.display = past.length === 0 ? 'none' : '';
    }

    // Missing images: hero banners just fade quietly into their overlay
    // (no icon, no label); everything else gets a friendly placeholder
    // instead of a raw filename, which read as unfinished/debug-y.
    function handleMissingImage(img) {
        const src = img.getAttribute('src');
        if (!src || !src.startsWith('images/')) return;

        if (img.classList.contains('page-hero-bg')) {
            img.style.display = 'none';
            return;
        }

        const wrapper = document.createElement('div');
        wrapper.className = 'placeholder-image';
        wrapper.innerHTML = `<span class="placeholder-label">✨ Imagine a really cute picture here — we're adding it soon!</span>`;
        img.parentNode.insertBefore(wrapper, img);
        wrapper.appendChild(img);
    }

    // Also used below for images created later by the slideshow/outfit-switcher
    // code (card-slideshow, expand-gallery, outfit fan) — those <img> tags
    // don't exist yet at this point, so each must opt in when it's created.
    function watchForMissingImage(img) {
        // The error may already have fired (e.g. a local/missing file resolves
        // before this script runs at the bottom of the page), so check the
        // already-failed state too instead of only listening for future errors.
        if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
            handleMissingImage(img);
        } else {
            img.addEventListener('error', () => handleMissingImage(img));
        }
    }

    document.querySelectorAll('img').forEach(watchForMissingImage);

    // Lightbox functionality
    const lightbox = document.getElementById('lightbox');
    const lightboxImage = document.querySelector('.lightbox-image');
    const lightboxOverlay = document.querySelector('.lightbox-overlay');
    const lightboxClose = document.querySelector('.lightbox-close');
    const lightboxPrev = document.querySelector('.lightbox-prev');
    const lightboxNext = document.querySelector('.lightbox-next');
    const lightboxCurrent = document.querySelector('.lightbox-current');
    const lightboxTotal = document.querySelector('.lightbox-total');
    const lightboxTriggers = document.querySelectorAll('.lightbox-trigger');

    if (lightbox && lightboxTriggers.length > 0) {
        let currentGallery = [];
        let currentIndex = 0;

        function openLightbox(images, startIndex = 0) {
            currentGallery = images;
            currentIndex = startIndex;
            lightboxTotal.textContent = images.length;
            showLightboxImage(currentIndex);
            lightbox.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeLightbox() {
            lightbox.classList.remove('active');
            document.body.style.overflow = '';
        }

        function showLightboxImage(index) {
            if (index < 0) index = currentGallery.length - 1;
            if (index >= currentGallery.length) index = 0;
            currentIndex = index;
            lightboxImage.src = currentGallery[currentIndex];
            lightboxImage.alt = 'Gallery image ' + (currentIndex + 1);
            lightboxCurrent.textContent = currentIndex + 1;
        }

        function nextImage() {
            showLightboxImage(currentIndex + 1);
        }

        function prevImage() {
            showLightboxImage(currentIndex - 1);
        }

        // Click on character images to open lightbox
        lightboxTriggers.forEach(trigger => {
            trigger.addEventListener('click', function() {
                const imagesData = this.getAttribute('data-images');
                if (imagesData) {
                    const images = imagesData.split(',').map(img => img.trim());
                    const startIndex = parseInt(this.getAttribute('data-start') || '0');
                    openLightbox(images, startIndex);
                }
            });
        });

        // Close lightbox
        lightboxClose.addEventListener('click', closeLightbox);
        lightboxOverlay.addEventListener('click', closeLightbox);

        // Navigation
        lightboxNext.addEventListener('click', nextImage);
        lightboxPrev.addEventListener('click', prevImage);

        // Keyboard navigation
        document.addEventListener('keydown', function(e) {
            if (!lightbox.classList.contains('active')) return;

            if (e.key === 'Escape') {
                closeLightbox();
            } else if (e.key === 'ArrowRight') {
                nextImage();
            } else if (e.key === 'ArrowLeft') {
                prevImage();
            }
        });
    }

    // Expand panel slideshows — built from data-images attribute
    document.querySelectorAll('.expand-gallery[data-images]').forEach(gallery => {
        const srcs = gallery.getAttribute('data-images').split(',').map(s => s.trim()).filter(Boolean);
        if (srcs.length === 0) return;

        const prevBtn = gallery.querySelector('.expand-slide-prev');
        const nextBtn = gallery.querySelector('.expand-slide-next');
        let slides = [];
        let current = 0;

        function showExpandSlide(index) {
            if (index >= slides.length) index = 0;
            if (index < 0) index = slides.length - 1;
            slides.forEach(s => s.classList.remove('active'));
            slides[index].classList.add('active');
            current = index;
        }

        srcs.forEach((src, i) => {
            const img = document.createElement('img');
            img.src = src;
            img.alt = 'Gallery photo';
            img.className = 'expand-slide' + (i === 0 ? ' active' : '');
            img.addEventListener('click', () => showExpandSlide(current + 1));
            gallery.insertBefore(img, prevBtn);
            watchForMissingImage(img);
            slides.push(img);
        });

        if (slides.length <= 1) {
            if (prevBtn) prevBtn.style.display = 'none';
            if (nextBtn) nextBtn.style.display = 'none';
        } else {
            if (prevBtn) prevBtn.addEventListener('click', e => { e.stopPropagation(); showExpandSlide(current - 1); });
            if (nextBtn) nextBtn.addEventListener('click', e => { e.stopPropagation(); showExpandSlide(current + 1); });
        }
    });

    // Main card image slideshow
    document.querySelectorAll('.card-slideshow[data-images]').forEach(container => {
        const srcs = container.getAttribute('data-images').split(',').map(s => s.trim()).filter(Boolean);
        if (srcs.length === 0) return;

        let current = 0;
        const slides = srcs.map((src, i) => {
            const img = document.createElement('img');
            img.src = src;
            img.alt = container.closest('.character-card').querySelector('h2')?.textContent || 'Character photo';
            img.className = 'card-slide' + (i === 0 ? ' active' : '');
            container.appendChild(img);
            watchForMissingImage(img);
            return img;
        });

        function showCardSlide(index) {
            if (index >= slides.length) index = 0;
            if (index < 0) index = slides.length - 1;
            slides.forEach(s => s.classList.remove('active'));
            slides[index].classList.add('active');
            current = index;
        }

        if (slides.length > 1) {
            const prev = document.createElement('button');
            prev.className = 'card-slide-btn card-slide-prev';
            prev.innerHTML = '&#10094;';
            prev.setAttribute('aria-label', 'Previous photo');

            const next = document.createElement('button');
            next.className = 'card-slide-btn card-slide-next';
            next.innerHTML = '&#10095;';
            next.setAttribute('aria-label', 'Next photo');

            container.appendChild(prev);
            container.appendChild(next);

            prev.addEventListener('click', e => { e.stopPropagation(); showCardSlide(current - 1); });
            next.addEventListener('click', e => { e.stopPropagation(); showCardSlide(current + 1); });
            slides.forEach(img => img.addEventListener('click', () => showCardSlide(current + 1)));
        }
    });

    // Princess expand panels
    document.querySelectorAll('.see-more-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const wrapper = this.closest('.character-card-wrapper');
            const expand = wrapper.querySelector('.character-expand');
            const isOpen = expand.classList.contains('open');

            if (isOpen) {
                expand.style.maxHeight = expand.scrollHeight + 'px';
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    expand.style.maxHeight = '0';
                    expand.style.opacity = '0';
                }));
                setTimeout(() => expand.classList.remove('open'), 550);
                this.textContent = 'See More';
                this.setAttribute('aria-expanded', 'false');
            } else {
                expand.classList.add('open');
                expand.style.maxHeight = expand.scrollHeight + 'px';
                expand.style.opacity = '1';
                this.textContent = 'See Less';
                this.setAttribute('aria-expanded', 'true');
                setTimeout(() => {
                    expand.style.maxHeight = 'none';
                }, 560);
            }
        });
    });

    // Outfit image fan switcher
    document.querySelectorAll('.outfit-section').forEach(section => {
        const singlePreview = section.querySelector('.outfit-preview');
        const buttons = Array.from(section.querySelectorAll('.outfit-btn'));
        if (!singlePreview || buttons.length === 0) return;

        // Build stacked image set. If the initial preview already failed to
        // load, our missing-image handler will have wrapped it in a
        // .placeholder-image div by now — swap out the whole wrapper so its
        // label doesn't linger next to the new fan of images.
        const existingWrapper = singlePreview.closest('.placeholder-image') || singlePreview;
        const stack = document.createElement('div');
        stack.className = 'outfit-preview-stack';
        existingWrapper.parentNode.insertBefore(stack, existingWrapper);
        existingWrapper.remove();

        const images = buttons.map((btn, i) => {
            const img = document.createElement('img');
            img.src = btn.getAttribute('data-img');
            img.alt = btn.textContent.trim() + ' outfit';
            img.className = 'outfit-preview' + (btn.classList.contains('active') ? ' active' : '');
            stack.appendChild(img);
            watchForMissingImage(img);
            return img;
        });

        const spread = 84;
        const count = images.length;

        // Set fixed positions once — never move on click
        images.forEach((img, i) => {
            const x = (i - (count - 1) / 2) * spread;
            img.style.transform = `translateX(${x}px)`;
            img.style.zIndex = count - i;
        });

        function activate(index) {
            images.forEach((img, i) => {
                img.classList.toggle('active', i === index);
                img.style.zIndex = i === index ? count + 1 : count - Math.abs(i - index);
            });
            buttons.forEach((btn, i) => btn.classList.toggle('active', i === index));
        }

        const initialActive = buttons.findIndex(b => b.classList.contains('active'));
        activate(initialActive >= 0 ? initialActive : 0);

        buttons.forEach((btn, i) => btn.addEventListener('click', () => activate(i)));
    });

    // Character gallery pages — "Book Now" carries the character (and, for
    // princesses, whichever outfit is currently selected) into the booking
    // form via the URL, since it's a separate page load.
    document.querySelectorAll('.character-gallery-page a.btn-secondary[href="book.html"]').forEach(link => {
        link.addEventListener('click', function(e) {
            const wrapper = this.closest('.character-card-wrapper') || this.closest('.character-card');
            const activeOutfitBtn = wrapper?.querySelector('.outfit-btn.active');

            // Princess cards put the actual character name in the subtitle
            // (the h2 is a flavor title like "The Snow Queen"); other cards
            // put the name in the h2 itself.
            const nameEl = activeOutfitBtn
                ? wrapper.querySelector('.character-subtitle')
                : wrapper?.querySelector('h2');
            if (!nameEl) return;

            let character = nameEl.textContent.trim();

            if (activeOutfitBtn) {
                character += ` (${activeOutfitBtn.textContent.trim()} outfit)`;
            }

            e.preventDefault();
            window.location.href = `book.html?character=${encodeURIComponent(character)}#request-a-visit`;
        });
    });

    // Booking form — pre-fill the requested character from a "Book Now" link
    // (the #request-a-visit fragment in the URL handles scrolling there)
    const characterInput = document.getElementById('character');
    if (characterInput) {
        const requestedCharacter = new URLSearchParams(window.location.search).get('character');
        if (requestedCharacter) {
            characterInput.value = requestedCharacter;
        }
    }

    // Booking form — visit-type selector drives package options + a note,
    // and the access-section CTA buttons pre-select a visit type and scroll down
    const visitTypeSelect = document.getElementById('visit-type');
    const visitTypeNote = document.getElementById('visit-type-note');
    const packageSelect = document.getElementById('package');

    if (visitTypeSelect && visitTypeNote && packageSelect) {
        const FREE_FAMILY_PACKAGE = 'Free 1-Hour Family Visit (60 min) — No Cost';

        const NOTES = {
            'Charity or Hospital Visit (Free)': '✨ As a registered charity or hospital, your visit is provided at no cost. Choose the package below for the experience length and activities you\'d like — we\'ll confirm the fee is waived when we follow up.',
            'Non-Profit / Community Event (Discounted)': '💛 Non-profits, schools, and community events receive a discounted rate. Choose a package below and we\'ll confirm your discounted total when we follow up.',
            'Family of a Child in Need (Free 1-Hour Visit)': '💫 Families of a child in need always receive a free one-hour visit — no payment, ever. We\'ve selected that below for you.'
        };

        function ensureFamilyPackageOption() {
            if (!packageSelect.querySelector(`option[value="${FREE_FAMILY_PACKAGE}"]`)) {
                const opt = document.createElement('option');
                opt.value = FREE_FAMILY_PACKAGE;
                opt.textContent = FREE_FAMILY_PACKAGE;
                packageSelect.appendChild(opt);
            }
        }

        function removeFamilyPackageOption() {
            const opt = packageSelect.querySelector(`option[value="${FREE_FAMILY_PACKAGE}"]`);
            if (opt) opt.remove();
        }

        function applyVisitType(value) {
            visitTypeSelect.value = value;
            const note = NOTES[value];

            if (note) {
                visitTypeNote.textContent = note;
                visitTypeNote.style.display = 'block';
            } else {
                visitTypeNote.style.display = 'none';
            }

            if (value === 'Family of a Child in Need (Free 1-Hour Visit)') {
                ensureFamilyPackageOption();
                packageSelect.value = FREE_FAMILY_PACKAGE;
            } else {
                removeFamilyPackageOption();
            }
        }

        visitTypeSelect.addEventListener('change', () => applyVisitType(visitTypeSelect.value));

        document.querySelectorAll('.access-cta[data-visit-type]').forEach(btn => {
            btn.addEventListener('click', () => {
                applyVisitType(btn.getAttribute('data-visit-type'));
                document.getElementById('request-a-visit').scrollIntoView({ behavior: 'smooth', block: 'start' });
                document.getElementById('name')?.focus({ preventScroll: true });
            });
        });
    }

    // Booking form — Web3Forms async submission
    const bookingForm = document.getElementById('booking-form');
    if (bookingForm) {
        bookingForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const submitBtn = document.getElementById('booking-submit');
            const successDiv = document.getElementById('booking-success');
            const errorDiv = document.getElementById('booking-error');

            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending…';
            errorDiv.style.display = 'none';

            try {
                const response = await fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    body: new FormData(bookingForm)
                });
                const data = await response.json();

                if (data.success) {
                    bookingForm.querySelectorAll('.form-group, .form-row').forEach(el => el.style.display = 'none');
                    submitBtn.style.display = 'none';
                    successDiv.style.display = 'block';
                } else {
                    throw new Error(data.message || 'Submission failed');
                }
            } catch (err) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send Request';
                errorDiv.style.display = 'block';
            }
        });
    }

    // Newsletter sign-up (volunteer.html): the form posts to Jotform in a hidden
    // iframe, so we stay on the page and swap the form for a thank-you note.
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        const thanks = document.getElementById('newsletter-thanks');
        const sink = document.querySelector('iframe[name="newsletter-sink"]');
        const spc = document.getElementById('simple_spc');
        if (spc) spc.value = '263529122240045-263529122240045';
        let sent = false;
        newsletterForm.addEventListener('submit', () => {
            sent = true;
            const btn = newsletterForm.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.textContent = 'Signing you up…';
        });
        sink.addEventListener('load', () => {
            if (!sent) return;
            const btn = newsletterForm.querySelector('button[type="submit"]');
            btn.textContent = 'Yay, signed up!';
            btn.classList.add('is-done');
            thanks.hidden = false;
        });
    }

    // Visitors whose devices ask for less motion skip the sparkle trail and auto-flipping
    const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Front-hall mirror: tap to change outfits, or hover to flip through them
    const mirror = document.querySelector('.mirror-frame');
    if (mirror) {
        const looks = mirror.querySelectorAll('img');
        let current = 0;
        let flipTimer = null;
        const nextLook = () => {
            looks[current].classList.remove('is-on');
            current = (current + 1) % looks.length;
            looks[current].classList.add('is-on');
        };
        mirror.addEventListener('click', nextLook);
        mirror.addEventListener('mouseenter', () => {
            if (calmMotion.matches) return;
            nextLook();
            flipTimer = setInterval(nextLook, 1200);
        });
        mirror.addEventListener('mouseleave', () => clearInterval(flipTimer));
    }

    // Meet the Cast: polaroid wall, "Who plays...?" chips, and the backstage card.
    // Each <article class="crew-card"> holds its own characters (.crew-plays) and
    // answers (.crew-qa); here they're hidden on the wall and shown in a <dialog>.
    const castWall = document.querySelector('.cast-wall');
    if (castWall) {
        const cards = Array.from(castWall.querySelectorAll('.crew-card'));
        const isPlaceholder = text => /^character$/i.test(text);
        const playsOf = card => Array.from(card.querySelectorAll('.crew-plays li'))
            .map(li => li.textContent.trim())
            .filter(text => text && !isPlaceholder(text));
        const nameOf = card => (card.querySelector('.crew-name') || {}).textContent || 'this volunteer';
        // Leads have no character list because they play everyone
        const isAllRounder = card => card.classList.contains('crew-lead') && playsOf(card).length === 0;
        // ...except anyone listed in data-skips (e.g. the male superheroes)
        const skipsOf = card => (card.dataset.skips || '').split(',').map(text => text.trim()).filter(Boolean);
        const allRounderPlays = (card, character) => isAllRounder(card) && !skipsOf(card).includes(character);
        castWall.classList.add('cast-js');

        // Backstage card
        const dialog = document.createElement('dialog');
        dialog.className = 'cast-dialog';
        dialog.setAttribute('aria-labelledby', 'cast-dialog-name');
        dialog.innerHTML = `
            <div class="cast-sheet">
                <button type="button" class="cast-close" aria-label="Close">&times;</button>
                <div class="cast-photos">
                    <figure class="snap taped tape-sky cast-main"></figure>
                    <button type="button" class="cast-offstage" hidden><figure class="snap"></figure></button>
                </div>
                <div class="cast-sheet-body">
                    <p class="kicker">backstage with</p>
                    <h2 id="cast-dialog-name" tabindex="-1"></h2>
                    <div class="cast-sheet-title"></div>
                    <div class="cast-sheet-qa"></div>
                    <p class="cast-label">you might meet me as&hellip;</p>
                    <ul class="crew-plays" aria-label="Characters"></ul>
                </div>
                <nav class="cast-sheet-nav" aria-label="More of the cast">
                    <button type="button" class="cast-prev"></button>
                    <button type="button" class="cast-next"></button>
                </nav>
            </div>`;
        document.body.appendChild(dialog);
        const sheet = dialog.querySelector('.cast-sheet');
        const prevBtn = dialog.querySelector('.cast-prev');
        const nextBtn = dialog.querySelector('.cast-next');
        const offstageBtn = dialog.querySelector('.cast-offstage');
        let current = 0;

        function fillSnap(figure, src, alt, text) {
            figure.innerHTML = '';
            const img = document.createElement('img');
            img.src = src;
            img.alt = alt;
            figure.appendChild(img);
            if (text) {
                const caption = document.createElement('figcaption');
                caption.textContent = text;
                figure.appendChild(caption);
            }
            watchForMissingImage(img);
        }

        // Costume photo, plus an optional out-of-costume snap (data-offstage, captioned with
        // data-offstage-caption) overlapping it; tapping either brings the one behind to the front
        const photosBox = dialog.querySelector('.cast-photos');
        function showPhotos() {
            const card = cards[current];
            const name = nameOf(card).trim();
            const photo = card.querySelector('img');
            const offSrc = card.dataset.offstage;
            fillSnap(dialog.querySelector('.cast-main'),
                photo ? photo.getAttribute('src') : '', photo ? photo.alt : '', offSrc ? '' : name);
            offstageBtn.hidden = !offSrc;
            photosBox.classList.toggle('has-offstage', !!offSrc);
            photosBox.classList.remove('costume-front');
            if (offSrc) {
                fillSnap(offstageBtn.querySelector('.snap'), offSrc, `${name} out of costume`, card.dataset.offstageCaption || '');
                offstageBtn.setAttribute('aria-label', `Swap ${name}'s photos`);
            }
        }
        function swapPhotos() {
            if (photosBox.classList.contains('has-offstage')) photosBox.classList.toggle('costume-front');
        }
        offstageBtn.addEventListener('click', swapPhotos);
        dialog.querySelector('.cast-main').addEventListener('click', swapPhotos);

        function showCast(index) {
            current = (index + cards.length) % cards.length;
            const card = cards[current];
            const name = nameOf(card).trim();
            showPhotos();

            dialog.querySelector('#cast-dialog-name').textContent = name;
            const titleBox = dialog.querySelector('.cast-sheet-title');
            titleBox.innerHTML = '';
            const title = card.querySelector('.crew-title');
            if (title) titleBox.appendChild(title.cloneNode(true));

            const plays = playsOf(card);
            const list = dialog.querySelector('.crew-plays');
            list.innerHTML = '';
            plays.forEach(text => {
                const li = document.createElement('li');
                li.textContent = text;
                list.appendChild(li);
            });
            const playsAll = isAllRounder(card);
            list.hidden = plays.length === 0;
            const label = dialog.querySelector('.cast-label');
            label.hidden = plays.length === 0 && !playsAll;
            label.innerHTML = plays.length || !playsAll
                ? 'you might meet me as&hellip;'
                : 'you might meet me as&hellip; just about anyone!';

            const qaBox = dialog.querySelector('.cast-sheet-qa');
            qaBox.innerHTML = '';
            const qa = card.querySelector('.crew-qa');
            if (qa) qaBox.appendChild(qa.cloneNode(true));

            prevBtn.textContent = `← ${nameOf(cards[(current - 1 + cards.length) % cards.length]).trim()}`;
            nextBtn.textContent = `${nameOf(cards[(current + 1) % cards.length]).trim()} →`;
            sheet.scrollTop = 0;
        }

        function openCast(index) {
            showCast(index);
            if (!dialog.open) dialog.showModal();
            dialog.querySelector('#cast-dialog-name').focus();
        }

        prevBtn.addEventListener('click', () => showCast(current - 1));
        nextBtn.addEventListener('click', () => showCast(current + 1));
        dialog.querySelector('.cast-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
        dialog.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft') showCast(current - 1);
            if (e.key === 'ArrowRight') showCast(current + 1);
        });
        dialog.addEventListener('close', () => {
            const opener = cards[current].querySelector('.crew-open');
            if (opener) opener.focus();
        });

        // Each polaroid: a short "who they play" line, and a button over the whole card
        cards.forEach((card, i) => {
            const peek = document.createElement('span');
            peek.className = 'crew-peek';
            peek.setAttribute('aria-hidden', 'true');
            peek.textContent = card.dataset.teaser || 'Peek backstage';
            card.appendChild(peek);
            const open = document.createElement('button');
            open.type = 'button';
            open.className = 'crew-open';
            open.setAttribute('aria-haspopup', 'dialog');
            open.setAttribute('aria-label', `Go backstage with ${nameOf(card).trim()}`);
            open.addEventListener('click', () => openCast(i));
            card.appendChild(open);
        });

        // "Who plays...?" chips: the most-played characters first
        const finder = document.querySelector('.cast-finder');
        const counts = new Map();
        cards.forEach(card => playsOf(card).forEach(text => counts.set(text, (counts.get(text) || 0) + 1)));
        if (finder && counts.size) {
            const chipsBox = finder.querySelector('.cast-chips');
            const status = finder.querySelector('.cast-status');
            const sorted = Array.from(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
            const SHOW = 8;
            const chips = [];

            function setFilter(character) {
                let matches = 0;
                const leads = [];
                cards.forEach(card => {
                    const hit = !!character && (playsOf(card).includes(character) || allRounderPlays(card, character));
                    card.classList.toggle('is-match', hit);
                    if (hit && isAllRounder(card)) leads.push(nameOf(card).trim());
                    else if (hit) matches++;
                });
                castWall.classList.toggle('is-filtering', !!character);
                chips.forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.character === (character || ''))));
                const plus = leads.length
                    ? `, plus ${leads.join(' & ')}, who ${leads.length === 1 ? 'plays' : 'play'} just about everyone`
                    : '';
                status.textContent = character
                    ? `${matches} of our volunteers ${matches === 1 ? 'plays' : 'play'} ${character}${plus} ✨`
                    : '';
            }

            function makeChip(label, character) {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'cast-chip';
                chip.dataset.character = character;
                chip.textContent = label;
                chip.addEventListener('click', () => {
                    const pressed = chip.getAttribute('aria-pressed') === 'true';
                    setFilter(pressed || !character ? '' : character);
                });
                chips.push(chip);
                chipsBox.appendChild(chip);
                return chip;
            }

            makeChip('Everyone', '');
            sorted.forEach(([character], i) => {
                const chip = makeChip(character, character);
                if (i >= SHOW) chip.hidden = true;
            });
            if (sorted.length > SHOW) {
                const more = document.createElement('button');
                more.type = 'button';
                more.className = 'cast-chip cast-chip-more';
                more.textContent = `+ ${sorted.length - SHOW} more characters`;
                more.addEventListener('click', () => {
                    chips.forEach(chip => { chip.hidden = false; });
                    more.remove();
                });
                chipsBox.appendChild(more);
            }
            setFilter('');

            // Tucked away like an Easter egg: one small link that opens the chips
            const toggle = finder.querySelector('.cast-finder-toggle');
            const panel = finder.querySelector('.cast-finder-panel');
            toggle.addEventListener('click', () => {
                const open = panel.hidden;
                panel.hidden = !open;
                toggle.setAttribute('aria-expanded', String(open));
                if (!open) setFilter('');
            });
            finder.hidden = false;
        }
    }

    // Sparkle cursor trail
    const sparkleChars = ['\u2728', '\u2B50', '\u00B7', '\u2736', '\u2022'];
    const sparkleColors = ['#937288', '#FFA7A0', '#A0CBD4', '#D67A74', '#7192A6'];
    let lastSparkle = 0;
    document.addEventListener('mousemove', function(e) {
        if (calmMotion.matches) return;
        const now = Date.now();
        if (now - lastSparkle < 50) return;
        lastSparkle = now;
        const el = document.createElement('span');
        el.className = 'sparkle';
        el.textContent = sparkleChars[Math.floor(Math.random() * sparkleChars.length)];
        el.style.left = e.clientX + 'px';
        el.style.top = e.clientY + 'px';
        el.style.color = sparkleColors[Math.floor(Math.random() * sparkleColors.length)];
        document.body.appendChild(el);
        const dx = (Math.random() - 0.5) * 40 + 'px';
        const dy = (Math.random() * -30 - 10) + 'px';
        el.animate([
            { opacity: 1, transform: `scale(1) translate(0, 0) rotate(0deg)` },
            { opacity: 0, transform: `scale(0.2) translate(${dx}, ${dy}) rotate(180deg)` }
        ], { duration: 700, easing: 'ease-out', fill: 'forwards' }
        ).onfinish = () => el.remove();
    });
});

/* =============================================
   WHIMSY WRAPPED story player (wrapped.html)
   Tap right / left (or swipe, or arrow keys) to
   move through the slides; press and hold, or the
   pause button, to pause. #play in the address
   opens it straight away.
   ============================================= */
(function () {
    const root = document.querySelector('.wrapped');
    if (!root) return;

    const stage = root.querySelector('.wr-stage');
    const slides = Array.from(root.querySelectorAll('.wr-slide'));
    const barsEl = root.querySelector('.wr-bars');
    const countEl = root.querySelector('.wr-count');
    const live = root.querySelector('.wr-live');
    const pauseBtn = root.querySelector('[data-wr-pause]');
    const prevArrow = root.querySelector('[data-wr-prev]');
    const nextArrow = root.querySelector('[data-wr-next]');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Build the progress bars
    const bars = slides.map(() => {
        const s = document.createElement('span');
        s.appendChild(document.createElement('i'));
        barsEl.appendChild(s);
        return s;
    });

    // Slide 2: a dot for every day of the year, lit on days we were out,
    // with our busiest month and longest streak picked out
    root.querySelectorAll('.wr-dots').forEach(box => {
        const days = JSON.parse(box.dataset.days || '{}');
        const busiest = parseInt(box.dataset.busiest, 10);
        const streak = (box.dataset.streak || '').split('-').map(Number); // month-first-last
        const letters = 'JFMAMJJASOND';
        let order = 0;
        for (let m = 1; m <= 12; m++) {
            const row = document.createElement('div');
            row.className = 'wr-dot-row' + (m === busiest ? ' is-busy' : '');
            row.innerHTML = '<b>' + letters[m - 1] + '</b>';
            const len = new Date(2026, m, 0).getDate();
            const lit = days[m] || [];
            for (let d = 1; d <= 31; d++) {
                const dot = document.createElement('i');
                if (d > len) {
                    dot.className = 'none';
                } else if (lit.indexOf(d) !== -1) {
                    dot.className = 'on';
                    dot.style.setProperty('--d', (1.2 + order * 0.035).toFixed(2) + 's');
                    order++;
                }
                row.appendChild(dot);
            }
            if (streak.length === 3 && streak[0] === m) {
                // label 4.5cqw + gap 0.55cqw, then each dot 2cqw + gap 0.55cqw
                const ring = document.createElement('span');
                ring.className = 'wr-streak';
                ring.style.left = 'calc(' + (5.05 + (streak[1] - 1) * 2.55 - 0.9).toFixed(2) + 'cqw)';
                ring.style.width = ((streak[2] - streak[1] + 1) * 2.55 - 0.55 + 1.8).toFixed(2) + 'cqw';
                row.appendChild(ring);
            }
            box.appendChild(row);
        }
    });

    // Slide 3: one square per appearance, coloured by kind
    root.querySelectorAll('.wr-squares').forEach(box => {
        const split = (box.dataset.split || '').split(',').map(Number);
        let n = 0;
        split.forEach((count, kind) => {
            for (let i = 0; i < count; i++) {
                const sq = document.createElement('i');
                sq.className = 'k' + kind;
                sq.style.setProperty('--d', (0.9 + n * 0.03).toFixed(2) + 's');
                box.appendChild(sq);
                n++;
            }
        });
    });

    // Chips and doors pop in one after another
    root.querySelectorAll('[data-chip-start]').forEach(list => {
        const start = parseFloat(list.dataset.chipStart) || 0;
        const step = parseFloat(list.dataset.chipStep) || 0.06;
        Array.from(list.children).forEach((li, i) => {
            li.style.setProperty('--d', (start + i * step).toFixed(2) + 's');
        });
    });

    let idx = 0;
    let raf = 0;
    let started = 0;
    let elapsed = 0;
    let paused = false;
    let lastFocus = null;
    let countToken = 0;

    function duration(i) { return parseInt(slides[i].dataset.dur, 10) || 6500; }

    function countUps(slide) {
        const token = ++countToken;
        slide.querySelectorAll('[data-count]').forEach(el => {
            const target = parseInt(el.dataset.count, 10);
            const suffix = el.dataset.suffix || '';
            if (calm.matches) { el.textContent = target + suffix; return; }
            const delay = parseInt(el.dataset.delay, 10) || 0;
            const len = 1100;
            let t0 = null;
            let pausedFor = 0;
            let pauseStart = null;
            el.textContent = '0';
            function step(now) {
                if (token !== countToken) return;
                if (paused) { if (pauseStart === null) pauseStart = now; requestAnimationFrame(step); return; }
                if (pauseStart !== null) { pausedFor += now - pauseStart; pauseStart = null; }
                if (t0 === null) t0 = now;
                const t = now - t0 - pausedFor - delay;
                const p = Math.max(0, Math.min(1, t / len));
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = Math.round(target * eased) + (p >= 1 ? suffix : '');
                if (p < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        });
    }

    function confetti(slide) {
        const box = slide.querySelector('.wr-confetti');
        if (!box) return;
        box.innerHTML = '';
        if (calm.matches) return;
        const colours = ['#F6D68E', '#F0978E', '#A0CBD4', '#FFFDF8', '#FCE1DC'];
        for (let i = 0; i < 70; i++) {
            const c = document.createElement('i');
            const angle = Math.random() * Math.PI * 2;
            const dist = 30 + Math.random() * 60;
            c.style.background = colours[i % colours.length];
            c.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'cqw');
            c.style.setProperty('--dy', (Math.sin(angle) * dist + 40).toFixed(1) + 'cqh');
            c.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg');
            c.style.setProperty('--d', (0.2 + Math.random() * 0.5).toFixed(2) + 's');
            c.style.setProperty('--t', (1.8 + Math.random() * 1.6).toFixed(2) + 's');
            box.appendChild(c);
        }
    }

    function show(i) {
        idx = Math.max(0, Math.min(slides.length - 1, i));
        const slide = slides[idx];
        slides.forEach((s, k) => {
            if (k !== idx) { s.classList.remove('is-active'); s.setAttribute('aria-hidden', 'true'); }
        });
        // restart this slide's animations
        slide.classList.remove('is-active');
        void slide.offsetWidth;
        slide.classList.add('is-active');
        slide.removeAttribute('aria-hidden');
        stage.dataset.tone = slide.dataset.tone || 'light';
        bars.forEach((b, k) => {
            b.classList.toggle('is-done', k < idx);
            b.classList.toggle('is-now', k === idx);
            b.firstChild.style.width = k < idx ? '100%' : '0%';
        });
        countEl.textContent = (idx + 1) + ' / ' + slides.length;
        live.textContent = 'Story ' + (idx + 1) + ' of ' + slides.length + ': ' + (slide.getAttribute('aria-label') || '');
        prevArrow.disabled = idx === 0;
        nextArrow.disabled = idx === slides.length - 1;
        countUps(slide);
        confetti(slide);
        elapsed = 0;
        started = performance.now();
        run();
    }

    function run() {
        cancelAnimationFrame(raf);
        function frame(now) {
            if (!paused) {
                const p = Math.min(1, (elapsed + now - started) / duration(idx));
                bars[idx].firstChild.style.width = (p * 100) + '%';
                if (p >= 1) {
                    if (idx < slides.length - 1) { show(idx + 1); return; }
                    return; // stay on the last slide
                }
            }
            raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
    }

    function setPaused(on) {
        if (on === paused) return;
        if (on) { elapsed += performance.now() - started; }
        else { started = performance.now(); }
        paused = on;
        root.classList.toggle('is-paused', on);
        pauseBtn.setAttribute('aria-label', on ? 'Play' : 'Pause');
    }

    function next() { if (idx < slides.length - 1) show(idx + 1); }
    function prev() { show(idx > 0 ? idx - 1 : 0); }

    function open() {
        lastFocus = document.activeElement;
        root.hidden = false;
        document.body.classList.add('wr-open');
        paused = false;
        root.classList.remove('is-paused');
        show(0);
        root.querySelector('[data-wr-close]').focus({ preventScroll: true });
    }

    function close() {
        cancelAnimationFrame(raf);
        countToken++;
        root.hidden = true;
        document.body.classList.remove('wr-open');
        slides.forEach(s => s.classList.remove('is-active'));
        if (location.hash === '#play') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    document.querySelectorAll('[data-wrapped-open]').forEach(b => b.addEventListener('click', open));
    root.querySelector('[data-wr-close]').addEventListener('click', close);
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    prevArrow.addEventListener('click', prev);
    nextArrow.addEventListener('click', next);
    root.querySelectorAll('[data-wr-replay]').forEach(b => b.addEventListener('click', () => { setPaused(false); show(0); }));

    // Tap, hold and swipe on the stage
    let downX = 0, downY = 0, downAt = 0, holdTimer = 0, held = false, pointerDown = false;
    stage.addEventListener('pointerdown', e => {
        if (e.target.closest('a, button')) return;
        pointerDown = true;
        downX = e.clientX; downY = e.clientY; downAt = Date.now(); held = false;
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => { if (!paused) { held = true; setPaused(true); } }, 260);
    });
    stage.addEventListener('pointerup', e => {
        if (!pointerDown) return;
        pointerDown = false;
        clearTimeout(holdTimer);
        if (e.target.closest('a, button')) return;
        if (held) { held = false; setPaused(false); return; }
        const dx = e.clientX - downX, dy = e.clientY - downY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prev(); return; }
        if (dy > 90 && Math.abs(dy) > Math.abs(dx)) { close(); return; } // swipe down to close
        const rect = stage.getBoundingClientRect();
        if (e.clientX - rect.left < rect.width * 0.33) prev(); else next();
    });
    stage.addEventListener('pointercancel', () => { pointerDown = false; clearTimeout(holdTimer); if (held) { held = false; setPaused(false); } });
    stage.addEventListener('contextmenu', e => e.preventDefault());

    // Clicks on the dark backdrop (outside the phone) close it
    root.addEventListener('click', e => { if (e.target === root) close(); });

    document.addEventListener('keydown', e => {
        if (root.hidden) return;
        if (e.key === 'Escape') { close(); }
        else if (e.key === 'ArrowRight') { next(); }
        else if (e.key === 'ArrowLeft') { prev(); }
        else if (e.key === ' ' && !e.target.closest('a, button')) { e.preventDefault(); setPaused(!paused); }
        else if (e.key === 'Tab') {
            // keep focus inside the player
            const f = Array.from(root.querySelectorAll('button:not([disabled]), a[href]')).filter(el => el.offsetParent !== null && !el.closest('.wr-slide:not(.is-active)'));
            if (!f.length) return;
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });

    document.addEventListener('visibilitychange', () => { if (document.hidden && !root.hidden) setPaused(true); });

    if (location.hash === '#play') open();
})();

/* =============================================
   GET STARTED — "Where do I apply?" VSC finder (get-started.html)
   Maps the first three characters of a postal code (the FSA) to a police
   service. Fees are the volunteer Vulnerable Sector Check rates posted on each
   service's site in December 2026; recheck them yearly.
   ============================================= */
(function () {
    const form = document.getElementById('vsc-form');
    if (!form) return;
    const input = document.getElementById('vsc-postal');
    const out = document.getElementById('vsc-result');

    const VSC_SERVICES = {
        toronto: { name: 'Toronto Police Service', fee: '$26.72', url: 'https://www.tps.ca/services/background-checks/',
            note: 'Toronto uses an agency code instead of a letter. We\u2019ll email you ours after you submit the onboarding form.' },
        peel: { name: 'Peel Regional Police', fee: '$35', url: 'https://www.peelpolice.ca/en/services/record-checks-and-suspensions-pardons.aspx',
            note: 'For Mississauga and Brampton. Our letter waives the fingerprinting fee if they ask for fingerprints.' },
        york: { name: 'York Regional Police', fee: '$35', url: 'https://www.yrp.ca/en/services/Vulnerable-Sector-Check.asp',
            note: 'Choose the volunteer application. They may ask for our letter.' },
        durham: { name: 'Durham Regional Police', fee: '$21', url: 'https://www.drps.ca/online-services/police-records/police-record-checks',
            note: 'That\u2019s the rate with our volunteer letter, which you upload when you apply.' },
        halton: { name: 'Halton Regional Police', fee: '$30', url: 'https://haltonpolice.ca/services/records/record-checks/',
            note: 'They need our volunteer letter on letterhead.' },
        barrie: { name: 'Barrie Police Service', fee: '$13.29', url: 'https://policesolutions.ca/checks/services/barrie/',
            note: 'That\u2019s the volunteer rate. They may ask for our letter.' },
        caledon: { name: 'Ontario Provincial Police (OPP)', fee: null, url: 'https://www.opp.ca/recordchecks',
            note: 'Caledon residents apply through the OPP, not Peel. The OPP applies online only, and has said volunteer checks are free with our letter. Confirm on their site.' }
    };

    const FSA = {};
    const add = (key, list) => list.split(' ').forEach(f => { FSA[f] = key; });
    add('peel', 'L4T L4V L4W L4X L4Y L4Z L5A L5B L5C L5E L5G L5H L5J L5K L5L L5M L5N L5R L5S L5T L5V L5W L6P L6R L6S L6T L6V L6W L6X L6Y L6Z L7A');
    add('caledon', 'L7C L7E L7K');
    add('york', 'L3P L3R L3S L3T L3X L3Y L4A L4B L4C L4E L4G L4H L4J L4K L4L L4P L4S L6A L6B L6C L6E L6G L9N');
    add('durham', 'L1B L1C L1E L1G L1H L1J L1K L1L L1M L1N L1P L1R L1S L1T L1V L1W L1X L1Y L1Z L9L L9P');
    add('halton', 'L6H L6J L6K L6L L6M L7G L7J L7L L7M L7N L7P L7R L7S L7T L9E L9T');
    add('barrie', 'L4M L4N');

    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    form.addEventListener('submit', e => {
        e.preventDefault();
        const code = input.value.toUpperCase().replace(/\s+/g, '');
        out.hidden = false;
        if (!/^[A-Z]\d[A-Z](\d[A-Z]\d)?$/.test(code)) {
            out.innerHTML = '<p>Hmm, that doesn\u2019t look like a Canadian postal code. Try something like <strong>M5V 2T6</strong>.</p>';
            return;
        }
        const fsa = code.slice(0, 3);
        const key = code[0] === 'M' ? 'toronto' : FSA[fsa];
        const s = VSC_SERVICES[key];
        if (!s) {
            out.innerHTML = '<p>We don\u2019t have <strong>' + esc(fsa) + '</strong> on our list yet. You apply through the police service where you live (often the OPP in smaller towns). Ask us in Discord or at <a href="mailto:info@whimsyworks.ca">info@whimsyworks.ca</a> and we\u2019ll help you find it.</p>';
            return;
        }
        out.innerHTML =
            '<p class="vsc-result-kicker">You\u2019ll most likely apply through</p>' +
            '<p class="vsc-result-name">' + s.name + '</p>' +
            (s.fee ? '<p>Volunteer fee: <strong>about ' + s.fee + '</strong> <span class="vsc-small">(as posted in December 2026, check their site before paying)</span></p>' : '') +
            '<p>' + s.note + '</p>' +
            '<p><a href="' + s.url + '" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Go to ' + s.name + '</a></p>' +
            '<p class="vsc-small">Based on the first three characters of your postal code. If you live near a regional border and this looks wrong, ask us.</p>';
    });
})();
