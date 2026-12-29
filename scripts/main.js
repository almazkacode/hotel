'use strict';

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
const aboutMenu = navigation.querySelector('.nav-about');
const narrowScreen = window.matchMedia('(max-width: 1200px)');

function isMenuOpen() {
  return menuButton.getAttribute('aria-expanded') === 'true';
}

function setMenuOpen(isOpen) {
  if (!isOpen) aboutMenu.open = false;
  menuButton.setAttribute('aria-expanded', String(isOpen));
}

menuButton.addEventListener('click', () => {
  setMenuOpen(!isMenuOpen());
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenuOpen(false);
});

function closeMenuOutside(event) {
  if (!aboutMenu.contains(event.target)) aboutMenu.open = false;
  if (!isMenuOpen()) return;
  if (menuButton.contains(event.target) || navigation.contains(event.target)) return;
  setMenuOpen(false);
}

document.addEventListener('click', closeMenuOutside);
document.addEventListener('focusin', closeMenuOutside);

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (aboutMenu.open) {
    aboutMenu.open = false;
    aboutMenu.querySelector('summary').focus();
    return;
  }
  if (!isMenuOpen()) return;
  setMenuOpen(false);
  menuButton.focus();
});

narrowScreen.addEventListener('change', () => setMenuOpen(false));
window.addEventListener('pageshow', () => setMenuOpen(false));

function enablePhotoSwipe(surface, move) {
  let start;
  let suppressClick = false;

  surface.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return;
    suppressClick = false;
    if (event.pointerType !== 'touch' || event.target.closest('button')) return;
    start = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  });

  surface.addEventListener('pointercancel', () => {
    start = undefined;
  });

  surface.addEventListener('pointerup', (event) => {
    if (start?.pointerId !== event.pointerId) return;
    const horizontal = event.clientX - start.x;
    const vertical = event.clientY - start.y;
    start = undefined;

    if (Math.abs(horizontal) < 45 || Math.abs(horizontal) <= Math.abs(vertical)) return;
    suppressClick = true;
    move(horizontal < 0 ? 1 : -1);
  });

  surface.addEventListener(
    'click',
    (event) => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true },
  );
}

function setupRoomCarousel(carousel) {
  const slides = [...carousel.querySelectorAll('[data-room-slide]')];
  const controls = carousel.querySelector('[data-room-carousel-controls]');
  const counter = carousel.querySelector('[data-room-counter]');
  let active = 0;

  function move(direction) {
    const restoreFocus = slides[active].contains(document.activeElement);
    slides[active].hidden = true;
    active = (active + direction + slides.length) % slides.length;
    slides[active].hidden = false;
    counter.textContent = `${active + 1} / ${slides.length}`;
    if (restoreFocus) slides[active].querySelector('[data-gallery]').focus();
  }

  if (slides.length < 2) return;

  controls.hidden = false;
  carousel.querySelector('[data-room-prev]').addEventListener('click', () => move(-1));
  carousel.querySelector('[data-room-next]').addEventListener('click', () => move(1));
  carousel.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
  enablePhotoSwipe(carousel, move);
}

function setupRoomTabs(group) {
  const tablist = group.querySelector('[role="tablist"]');
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  let active = 0;

  function select(index) {
    tabs[active].setAttribute('aria-selected', 'false');
    tabs[active].tabIndex = -1;
    panels[active].hidden = true;

    active = index;
    tabs[active].setAttribute('aria-selected', 'true');
    tabs[active].tabIndex = 0;
    panels[active].hidden = false;
  }

  panels.slice(1).forEach((panel) => {
    panel.hidden = true;
  });
  tablist.hidden = false;
  tabs.forEach((tab, index) => tab.addEventListener('click', () => select(index)));

  tablist.addEventListener('keydown', (event) => {
    let next;

    switch (event.key) {
      case 'ArrowLeft':
        next = (active - 1 + tabs.length) % tabs.length;
        break;
      case 'ArrowRight':
        next = (active + 1) % tabs.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    select(next);
    tabs[next].focus();
  });
}

document.querySelectorAll('[data-room-carousel]').forEach(setupRoomCarousel);
document.querySelectorAll('[data-room-tabs]').forEach(setupRoomTabs);

const lightbox = document.querySelector('.lightbox');
const lightboxImage = lightbox.querySelector('img');
const lightboxCaption = lightbox.querySelector('figcaption');
const previousPhoto = lightbox.querySelector('[data-prev]');
const nextPhoto = lightbox.querySelector('[data-next]');
const closeLightbox = lightbox.querySelector('[data-close]');

let photos = [];
let activePhoto = 0;
let originalLink;

function showPhoto(index) {
  activePhoto = (index + photos.length) % photos.length;
  const link = photos[activePhoto];
  const description = link.querySelector('img').alt;

  lightboxImage.src = link.href;
  lightboxImage.alt = description;
  lightboxCaption.textContent =
    photos.length > 1 ? `${description} · ${activePhoto + 1} / ${photos.length}` : description;
}

document.querySelectorAll('[data-gallery]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

    event.preventDefault();
    photos = [...link.closest('.gallery').querySelectorAll('[data-gallery]')];
    originalLink = link;
    previousPhoto.hidden = photos.length < 2;
    nextPhoto.hidden = photos.length < 2;
    showPhoto(photos.indexOf(link));
    lightbox.showModal();
    closeLightbox.focus();
  });
});

closeLightbox.addEventListener('click', () => lightbox.close());
previousPhoto.addEventListener('click', () => showPhoto(activePhoto - 1));
nextPhoto.addEventListener('click', () => showPhoto(activePhoto + 1));
enablePhotoSwipe(lightboxImage, (direction) => {
  if (photos.length > 1) showPhoto(activePhoto + direction);
});

lightbox.addEventListener('keydown', (event) => {
  if (photos.length < 2) return;
  if (event.key === 'ArrowLeft') showPhoto(activePhoto - 1);
  if (event.key === 'ArrowRight') showPhoto(activePhoto + 1);
});

lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});

lightbox.addEventListener('close', () => {
  lightboxImage.removeAttribute('src');
  originalLink?.focus();
});
