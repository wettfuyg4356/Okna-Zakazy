/* =========================================================
   main.js — интерактив сайта "Окна"
   Ванильный JS: таймер акции, слайдеры, модальные окна,
   формы, калькулятор, мобильное меню и плавная прокрутка.
   ========================================================= */
(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const pad = (value) => String(Math.max(0, value)).padStart(2, '0');

  /* ---------------------- Таймер обратного отсчёта ---------------------- */
  function initCountdowns() {
    const blocks = $$('.countdown');
    if (!blocks.length) return;

    const items = blocks.map((block, index) => {
      const key = 'okna-deadline-' + location.pathname + '-' + index;
      let deadline = NaN;

      if (block.dataset.deadline) {
        deadline = new Date(block.dataset.deadline).getTime();
      } else {
        const days = Math.max(1, parseInt(block.dataset.days, 10) || 7);
        try {
          deadline = Number(localStorage.getItem(key));
          if (!deadline || deadline <= Date.now()) {
            deadline = Date.now() + days * 24 * 60 * 60 * 1000;
            localStorage.setItem(key, String(deadline));
          }
        } catch (error) {
          deadline = Date.now() + days * 24 * 60 * 60 * 1000;
        }
      }

      return { block, deadline, finished: false };
    });

    const fields = (block) => [
      $('.count_1 > span', block),
      $('.count_2 > span', block),
      $('.count_3 > span', block),
      $('.count_4 > span', block)
    ];

    function finish(item, fieldsList) {
      if (item.finished) return;
      item.finished = true;
      item.block.classList.add('countdown--finished');
      fieldsList.forEach((field) => { if (field) field.textContent = '00'; });
      if (!$('.countdown-finished-message', item.block)) {
        const message = document.createElement('div');
        message.className = 'countdown-finished-message';
        message.textContent = 'Акция завершена';
        item.block.appendChild(message);
      }
    }

    function tick() {
      const now = Date.now();
      let running = false;

      items.forEach((item) => {
        const remaining = Math.max(0, Math.floor((item.deadline - now) / 1000));
        if (remaining <= 0 || !Number.isFinite(item.deadline)) {
          finish(item, fields(item.block));
          return;
        }

        running = true;
        const values = [
          pad(Math.floor(remaining / 86400)),
          pad(Math.floor((remaining / 3600) % 24)),
          pad(Math.floor((remaining / 60) % 60)),
          pad(remaining % 60)
        ];

        fields(item.block).forEach((field, index) => {
          if (field && field.textContent !== values[index]) {
            field.textContent = values[index];
            if (index === 3) {
              const box = field.closest('.count');
              if (box) {
                box.classList.remove('is-ticking');
                void box.offsetWidth;
                box.classList.add('is-ticking');
              }
            }
          }
        });
      });

      if (!running) window.clearInterval(interval);
    }

    const interval = window.setInterval(tick, 1000);
    tick();
  }

  /* ---------------------- Универсальный слайдер ---------------------- */
  function buildSlider(container, arrows, items, getPerView, label) {
    if (!container || !arrows || items.length < 2) return;

    const track = document.createElement('div');
    track.className = 'slider-track';
    container.insertBefore(track, items[0]);
    items.forEach((item) => track.appendChild(item));
    container.classList.add('is-slider');
    container.setAttribute('tabindex', '0');
    container.setAttribute('role', 'region');
    container.setAttribute('aria-label', label);

    const dots = document.createElement('ul');
    dots.className = 'slider-dots';
    if (arrows.parentElement) arrows.parentElement.appendChild(dots);

    // В index.html стрелки подписаны наоборот — ориентируемся на классы, а не на ID.
    const leftButton = $('.benefits__arrow--left, .services__arrow--left', arrows) || $('#nextBtn', arrows);
    const rightButton = $('.benefits__arrow--right, .services__arrow--right', arrows) || $('#prevBtn', arrows);

    let perView = getPerView();
    let index = 0;
    let maxIndex = 0;
    let autoplayId = null;

    function renderDots() {
      dots.innerHTML = '';
      for (let i = 0; i <= maxIndex; i++) {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'slider-dot' + (i === index ? ' is-active' : '');
        button.setAttribute('aria-label', 'Показать слайд ' + (i + 1));
        button.addEventListener('click', () => {
          goTo(i);
          stopAutoplay();
          startAutoplay();
        });
        li.appendChild(button);
        dots.appendChild(li);
      }
      dots.hidden = maxIndex === 0;
    }

    function apply(animate = true) {
      track.classList.toggle('is-animating', !animate);
      track.style.transform = 'translateX(-' + (index * (100 / perView)) + '%)';
      if (!animate) void track.offsetWidth;
      track.classList.remove('is-animating');
      $$('.slider-dot', dots).forEach((dot, i) => dot.classList.toggle('is-active', i === index));
      if (leftButton) leftButton.classList.toggle('is-disabled', index === 0);
      if (rightButton) rightButton.classList.toggle('is-disabled', index === maxIndex);
    }

    function goTo(nextIndex) {
      index = Math.min(Math.max(nextIndex, 0), maxIndex);
      apply();
    }

    function resize() {
      const newPerView = getPerView();
      if (newPerView === perView) return;
      perView = newPerView;
      maxIndex = Math.max(0, items.length - perView);
      index = Math.min(index, maxIndex);
      renderDots();
      apply(false);
    }

    function startAutoplay() {
      if (maxIndex === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      stopAutoplay();
      autoplayId = window.setInterval(() => goTo(index >= maxIndex ? 0 : index + 1), 4500);
    }

    function stopAutoplay() {
      if (autoplayId !== null) window.clearInterval(autoplayId);
      autoplayId = null;
    }

    if (leftButton) {
      leftButton.setAttribute('role', 'button');
      leftButton.setAttribute('aria-label', 'Предыдущие слайды');
      leftButton.addEventListener('click', () => { goTo(index - 1); stopAutoplay(); startAutoplay(); });
    }
    if (rightButton) {
      rightButton.setAttribute('role', 'button');
      rightButton.setAttribute('aria-label', 'Следующие слайды');
      rightButton.addEventListener('click', () => { goTo(index + 1); stopAutoplay(); startAutoplay(); });
    }

    container.addEventListener('mouseenter', stopAutoplay);
    container.addEventListener('mouseleave', startAutoplay);
    container.addEventListener('focusin', stopAutoplay);
    container.addEventListener('focusout', (event) => {
      if (!container.contains(event.relatedTarget)) startAutoplay();
    });
    container.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { goTo(index - 1); stopAutoplay(); startAutoplay(); }
      if (event.key === 'ArrowRight') { goTo(index + 1); stopAutoplay(); startAutoplay(); }
    });

    let touchStartX = null;
    container.addEventListener('touchstart', (event) => { touchStartX = event.changedTouches[0].screenX; }, { passive: true });
    container.addEventListener('touchend', (event) => {
      if (touchStartX === null) return;
      const delta = event.changedTouches[0].screenX - touchStartX;
      if (Math.abs(delta) > 45) {
        goTo(index + (delta < 0 ? 1 : -1));
        stopAutoplay();
        startAutoplay();
      }
      touchStartX = null;
    }, { passive: true });

    // Не крутим автопрокрутку в скрытой вкладке — экономим ресурсы.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });

    window.addEventListener('resize', resize);
    maxIndex = Math.max(0, items.length - perView);
    renderDots();
    apply(false);
    startAutoplay();
  }

  function initSliders() {
    $$('.benefits-inner').forEach((inner) => {
      const wrap = $('.benefits-wrap', inner);
      // Стрелки находятся рядом с .benefits-inner, внутри общего .container.
      const scope = inner.parentElement || inner;
      const arrows = $('.benefits-arrows', scope) || $('.benefits-arrows', inner);
      if (!wrap || !arrows) return;
      buildSlider(wrap, arrows, $$('.benefits__item', wrap), () => {
        const width = window.innerWidth;
        return width >= 992 ? 3 : width >= 576 ? 2 : 1;
      }, 'Преимущества');
    });

    $$('.services-arrows').forEach((arrows) => {
      const parent = arrows.parentElement;
      const row = parent && parent.classList.contains('row') ? parent : (parent ? $('.row', parent) : null);
      if (!row) return;
      const items = Array.from(row.children).filter((child) => !child.classList.contains('services-arrows'));
      row.classList.add('services-row');
      buildSlider(row, arrows, items, () => (window.innerWidth >= 1200 ? 2 : 1), 'Услуги');
    });
  }

  /* ---------------------- Модальные окна и lightbox ---------------------- */
  function initModals() {
    const overlay = $('.overlay');
    const modalSelectors = '.header-modal, .services-modal, .sert-modal, .box-modal';
    let activeModal = null;
    let previousFocus = null;

    function open(wrapper) {
      if (!wrapper || wrapper.id === 'responseMessage') return;
      close();
      previousFocus = document.activeElement;
      activeModal = wrapper;
      wrapper.classList.add('is-open');
      if (overlay) overlay.classList.add('is-visible');
      document.body.classList.add('modal-open');
      const input = $('input:not([type="hidden"]), textarea', wrapper);
      if (input) window.setTimeout(() => input.focus(), 60);
    }

    function close() {
      if (activeModal) activeModal.classList.remove('is-open');
      activeModal = null;
      if (overlay) overlay.classList.remove('is-visible');
      document.body.classList.remove('modal-open');
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
      previousFocus = null;
    }

    function findModal(id) {
      if (!id) return null;
      const targets = $$('[id="' + id + '"]');
      for (const target of targets) {
        const wrapper = target.closest(modalSelectors);
        if (wrapper && wrapper !== target) return wrapper;
      }
      const first = targets[0];
      return first && first.matches(modalSelectors) ? first : null;
    }

    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('.fancyboxModal');
      if (trigger) {
        event.preventDefault();
        const id = (trigger.getAttribute('href') || '').replace('#', '');
        const modal = findModal(id);
        if (modal) {
          const subject = trigger.dataset.subject;
          if (subject) {
            const subjectInput = $('input[name="subject"]', modal);
            if (subjectInput) subjectInput.value = subject;
          }
          open(modal);
        }
        return;
      }

      if (event.target.closest('.header-modal__close, .services-modal__close, .sert-close')) {
        close();
        return;
      }

      if (event.target === overlay) close();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        close();
        closeLightbox();
      }
    });

    let lightbox = null;
    function closeLightbox() {
      if (lightbox) lightbox.classList.remove('is-open');
      document.body.classList.remove('modal-open');
    }
    document.addEventListener('click', (event) => {
      const link = event.target.closest('.sertificate-document, .fancybox-thumb');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || !/\.(jpg|jpeg|png|webp)$/i.test(href)) return;
      event.preventDefault();

      if (!lightbox) {
        lightbox = document.createElement('div');
        lightbox.className = 'site-lightbox';
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-modal', 'true');
        lightbox.innerHTML = '<button type="button" class="site-lightbox__close" aria-label="Закрыть">&times;</button><img alt="">';
        document.body.appendChild(lightbox);
        lightbox.addEventListener('click', (e) => {
          if (e.target === lightbox || e.target.closest('.site-lightbox__close')) closeLightbox();
        });
      }
      const image = $('img', lightbox);
      const fallback = (link.querySelector('img') || (link.parentElement && link.parentElement.querySelector('img')) || {}).src;
      image.onerror = () => {
        image.onerror = null;
        image.src = fallback || '';
      };
      image.src = href;
      lightbox.classList.add('is-open');
      document.body.classList.add('modal-open');
    });
  }

  /* ---------------------- Формы, маска телефона, уведомления ---------------------- */
  let toastTimer = null;
  function showToast(message, isError = false) {
    let toast = $('.site-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'site-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.toggle('is-error', isError);
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 4200);
  }

  function formatPhone(input) {
    let digits = input.value.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (!digits.startsWith('7')) digits = '7' + digits;
    digits = digits.slice(0, 11);

    let result = '+7';
    if (digits.length > 1) result += ' (' + digits.slice(1, 4);
    if (digits.length >= 4) result += ') ' + digits.slice(4, 7);
    if (digits.length >= 7) result += '-' + digits.slice(7, 9);
    if (digits.length >= 9) result += '-' + digits.slice(9, 11);
    input.value = result;
  }

  function initForms() {
    $$('input[data-mask]').forEach((input) => {
      input.addEventListener('input', () => formatPhone(input));
    });

    document.addEventListener('submit', (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const required = $$('.required', form);
      if (!required.length) return;

      event.preventDefault();
      let valid = true;

      required.forEach((input) => {
        $$('.field-error', input.parentElement).forEach((error) => error.remove());
        const digits = input.value.replace(/\D/g, '');
        const isPhone = input.name === 'phone' || input.dataset.mask;
        const ok = input.value.trim().length > 0 && (!isPhone || digits.length >= 11);
        input.classList.toggle('form-control-error', !ok);
        if (!ok) {
          valid = false;
          const error = document.createElement('span');
          error.className = 'field-error';
          error.textContent = isPhone ? 'Введите номер телефона полностью' : 'Заполните это поле';
          input.parentElement.appendChild(error);
        }
      });

      if (!valid) {
        showToast('Проверьте, пожалуйста, поля формы', true);
        return;
      }

      showToast('Спасибо! Заявка принята — мы свяжемся с вами в ближайшее время.');
      form.reset();
      const openModal = $('.is-open');
      if (openModal && openModal.classList.contains('box-modal')) openModal.classList.remove('is-open');
    });
  }

  /* ---------------------- Калькулятор стоимости ---------------------- */
  function initCalculator() {
    const type = $('#calc-type');
    const material = $('#calc-type-material');
    const area = $('#calc-input');
    const total = $('#calc-total');
    if (!type || !material || !area || !total) return;

    const prices = { '1': 4250, '2': 5300 };
    function calculate() {
      const typeMultiplier = parseFloat(type.value);
      const basePrice = prices[material.value];
      const square = parseFloat(area.value);
      if (!basePrice || !Number.isFinite(typeMultiplier) || !Number.isFinite(square) || square <= 0) {
        total.value = '';
        return;
      }
      total.value = Math.round(square * basePrice * typeMultiplier);
    }

    [type, material, area].forEach((element) => element.addEventListener('input', calculate));
    area.setAttribute('min', '0');
    area.setAttribute('step', '0.1');
  }

  /* ---------------------- Мобильное меню и прокрутка ---------------------- */
  function initNavigation() {
    $$('.navbar-toggle').forEach((button) => {
      button.addEventListener('click', () => {
        const targetId = (button.dataset.target || button.getAttribute('data-target') || '').replace('#', '');
        const target = targetId ? document.getElementById(targetId) : null;
        if (!target) return;
        const opened = target.classList.toggle('is-open');
        button.classList.toggle('collapsed', !opened);
        button.setAttribute('aria-expanded', String(opened));
      });
    });

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || link.classList.contains('fancyboxModal') || link.classList.contains('sertificate-document')) return;
      const id = link.getAttribute('href').slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target || target.closest('.header-modal, .services-modal, .sert-modal') || target.classList.contains('box-modal')) return;

      event.preventDefault();
      const top = target.getBoundingClientRect().top + window.pageYOffset - 75;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });

      const collapse = link.closest('.navbar-collapse');
      if (collapse) collapse.classList.remove('is-open');
    });

    const toTop = $('.smooth-scroll');
    if (toTop) {
      let ticking = false;
      function updateToTop() {
        toTop.classList.toggle('is-visible', window.pageYOffset > 350);
        ticking = false;
      }
      toTop.setAttribute('type', 'button');
      toTop.setAttribute('aria-label', 'Наверх');
      toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
      window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(updateToTop);
      }, { passive: true });
      updateToTop();
    }
  }

  /* ---------------------- Плавное появление контента ---------------------- */
  function initReveal() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements = $$('.section-title, .service-block, .comment-item, .about-inner, .sertificate-document, .order-inner');
    if (!elements.length) return;

    if (reduced || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-revealed'));
      return;
    }

    document.documentElement.classList.add('js-reveal');
    elements.forEach((element) => element.classList.add('reveal'));

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

    elements.forEach((element) => observer.observe(element));
  }

  /* ---------------------- Ленивая загрузка карты ---------------------- */
  function initLazyMap() {
    const placeholder = $('#mapexMap[data-map-lazy]');
    if (!placeholder) return;

    const marker = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='42'%3E%3Cpath fill='%23008f29' d='M15 0C6.7 0 0 6.7 0 15c0 11 15 27 15 27s15-16 15-27C30 6.7 23.3 0 15 0z'/%3E%3Ccircle cx='15' cy='15' r='5' fill='white'/%3E%3C/svg%3E";
    let requested = false;
    let initialized = false;

    function renderMap() {
      if (initialized || !window.ymaps) return;
      initialized = true;
      window.ymaps.ready(() => {
        const center = [53.89063752803102, 27.52623526574704];
        const map = new window.ymaps.Map('mapexMap', {
          center,
          zoom: 14,
          controls: ['zoomControl']
        });
        const pin = new window.ymaps.Placemark(center, {
          iconContent: '',
          balloonContentBody: 'г. Минск, ул. Ваша улица, д. 22',
          balloonContentHeader: '«Профремонт»'
        }, {
          iconLayout: 'default#image',
          iconImageHref: marker,
          iconImageSize: [30, 42],
          iconImageOffset: [-5, -38]
        });
        map.behaviors.disable('scrollZoom');
        map.geoObjects.add(pin);
      });
    }

    function loadApi() {
      if (requested) return;
      requested = true;
      window.__oknaMapReady = renderMap;
      if (window.ymaps) {
        renderMap();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://api-maps.yandex.ru/2.1/?load=package.full&lang=ru-RU&onload=__oknaMapReady';
      script.async = true;
      script.onload = renderMap;
      document.head.appendChild(script);
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadApi();
          observer.disconnect();
        }
      }, { rootMargin: '350px' });
      observer.observe(placeholder);
    }

    // Резервный вариант на случай, если IntersectionObserver не сработает
    // внутри секции с content-visibility.
    let checking = false;
    function checkPosition() {
      checking = false;
      const rect = placeholder.getBoundingClientRect();
      if (rect.top < window.innerHeight + 350) {
        loadApi();
        window.removeEventListener('scroll', checkPosition);
      }
    }
    window.addEventListener('scroll', () => {
      if (checking) return;
      checking = true;
      window.requestAnimationFrame(checkPosition);
    }, { passive: true });
    checkPosition();
  }

  /* ---------------------- Запуск ---------------------- */
  function init() {
    initCountdowns();
    initSliders();
    initModals();
    initForms();
    initCalculator();
    initNavigation();
    initReveal();
    initLazyMap();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
