import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  createIcons,
  Download,
  ExternalLink,
  HelpCircle,
  Plus,
  Share,
  Upload,
  X,
} from 'lucide';
import { gsap } from 'gsap';
import { parseStoredDecks, sampleCards, validateDeck } from './deck.js';

const iconSet = { ArrowLeft, Check, ChevronDown, ChevronUp, Copy, Download, ExternalLink, HelpCircle, Plus, Share, Upload, X };
const refreshIcons = () => createIcons({ icons: iconSet });

refreshIcons();

    // ==================== DECK LIBRARY ====================

    let decks = [];

    function initLibrary() {
      // Built-in deck
      decks = [{
        id: 'builtin-lenny',
        name: "Lenny's Newsletter",
        cardCount: null,
        src: new URL('../vocabulary_learning.json', import.meta.url).href,
        data: null
      }];

      // Restore uploaded decks from sessionStorage
      try {
        const saved = sessionStorage.getItem('uploadedDecks');
        decks.push(...parseStoredDecks(saved));
      } catch (error) {
        console.warn('Saved decks could not be restored:', error);
        sessionStorage.removeItem('uploadedDecks');
      }

      renderDeckGrid();
    }

    function saveUploadedDecks() {
      const uploaded = decks.filter(d => d.id !== 'builtin-lenny');
      try {
        sessionStorage.setItem('uploadedDecks', JSON.stringify(uploaded));
        return true;
      } catch (error) {
        console.warn('Uploaded decks could not be saved:', error);
        return false;
      }
    }

    function renderDeckGrid() {
      const grid = document.getElementById('deckGrid');
      grid.innerHTML = '';

      decks.forEach((deck, i) => {
        const el = document.createElement('div');
        el.className = 'deck-card rounded-2xl p-5 cursor-pointer flex flex-col justify-between aspect-[3/4]';
        el.innerHTML = `
          <div>
            <h3 class="display-font font-semibold text-white text-base leading-tight mb-1">${escapeHtml(deck.name)}</h3>
            <p class="text-zinc-500 display-font text-xs">${deck.cardCount !== null ? deck.cardCount + ' cards' : ''}</p>
          </div>
          <div class="mt-3">
            <span class="inline-block px-2 py-0.5 rounded-full text-xs display-font ${deck.id === 'builtin-lenny' ? 'bg-lime-brand/10 text-lime-brand' : 'bg-zinc-800 text-zinc-400'}">${deck.id === 'builtin-lenny' ? 'Built-in' : 'Uploaded'}</span>
          </div>
        `;
        el.addEventListener('click', () => openDeck(i));
        grid.appendChild(el);
      });

      // Add (+) card
      const addEl = document.createElement('button');
      addEl.type = 'button';
      addEl.className = 'add-card rounded-2xl cursor-pointer flex flex-col items-center justify-center aspect-[3/4] gap-3';
      addEl.innerHTML = `
        <div class="w-10 h-10 rounded-xl border border-zinc-700 flex items-center justify-center">
          <i data-lucide="plus" class="w-5 h-5 text-zinc-500"></i>
        </div>
        <span class="text-zinc-400 display-font text-xs font-medium">Custom deck</span>
        <span class="mt-1 flex items-center gap-1 text-zinc-600 display-font text-xs">
          <i data-lucide="help-circle" class="w-3 h-3"></i>
          <span>Prepare & upload</span>
        </span>
      `;
      addEl.addEventListener('click', () => {
        clearUploadStatus();
        openModal(uploadModal);
      });
      grid.appendChild(addEl);

      refreshIcons();
    }

    // ==================== VIEW SWITCHING ====================

    function showView(viewId) {
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      document.getElementById(viewId).classList.add('active');
      if (viewId === 'studyView') {
        document.body.classList.add('study-mode');
      } else {
        document.body.classList.remove('study-mode');
      }
    }

    function openDeck(index) {
      const deck = decks[index];
      document.getElementById('deckTitle').textContent = deck.name;

      if (deck.data) {
        loadDeck(deck.data);
        showView('studyView');
      } else if (deck.src) {
        fetch(deck.src)
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
          })
          .then(data => {
            validateDeck(data);
            deck.data = data;
            // Update card count
            const count = Array.isArray(data.cards) ? data.cards.length : 0;
            deck.cardCount = count;
            renderDeckGrid();
            loadDeck(data);
            showView('studyView');
          })
          .catch(err => alert('Failed to load deck: ' + err.message));
      }
    }

    document.getElementById('backBtn').addEventListener('click', () => {
      showView('libraryView');
    });

    // ==================== STUDY LOGIC ====================

    let cards = [];
    let blurFields = [];
    let titleField = '';
    let allFields = [];
    let currentIndex = 0;
    let revealed = false;
    let startY = 0;
    let currentY = 0;
    let isDragging = false;

    const swipeCard = document.getElementById('swipeCard');
    const cardInner = document.getElementById('cardInner');
    const cardFieldsEl = document.getElementById('cardFields');
    const currentIndexEl = document.getElementById('currentIndex');
    const totalCardsEl = document.getElementById('totalCards');
    const progressCircle = document.getElementById('progressCircle');
    const instructionsArea = document.getElementById('instructionsArea');

    function loadDeck(data) {
      try {
        const validated = validateDeck(data);
        cards = sampleCards(validated.cards);
        allFields = validated.fields;
        titleField = validated.titleField;
        blurFields = validated.blurFields;
      } catch (error) {
        alert('Invalid JSON format: ' + error.message);
        return;
      }

      currentIndex = 0;
      revealed = false;
      totalCardsEl.textContent = cards.length;
      updateCard();
      updateProgress();

      gsap.fromTo(swipeCard, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' });
    }

    function renderCard(card) {
      cardFieldsEl.innerHTML = '';

      if (titleField && card[titleField] !== undefined) {
        const titleEl = document.createElement('div');
        titleEl.className = 'mb-3';
        titleEl.innerHTML = `<h2 class="text-2xl sm:text-3xl font-bold text-white display-font">${escapeHtml(String(card[titleField]))}</h2>`;
        cardFieldsEl.appendChild(titleEl);
      }

      const visibleFields = allFields.filter(k => k !== titleField && !blurFields.includes(k));
      if (visibleFields.length > 0) {
        const visibleEl = document.createElement('div');
        visibleEl.className = 'mb-3';
        visibleEl.innerHTML = visibleFields.map(k =>
          `<p class="text-zinc-400 display-font text-sm mb-1">
            <span class="text-zinc-600">${escapeHtml(k)}</span>
            <span class="text-zinc-500 mx-1.5">·</span>
            <span class="text-zinc-300">${escapeHtml(String(card[k]))}</span>
          </p>`
        ).join('');
        cardFieldsEl.appendChild(visibleEl);
      }

      if (blurFields.length > 0) {
        const blurEl = document.createElement('div');
        blurEl.id = 'blurredContent';
        blurEl.className = 'blur-content blurred';
        blurEl.innerHTML = blurFields.filter(k => k !== titleField && card[k] !== undefined).map(k => {
          const val = String(card[k]);
          if (val.length > 60) {
            return `<div class="mb-3">
              <span class="text-zinc-600 display-font text-xs uppercase tracking-wider">${escapeHtml(k)}</span>
              <p class="card-content text-zinc-100 mt-1">${escapeHtml(val)}</p>
            </div>`;
          }
          return `<p class="text-zinc-400 display-font text-sm mb-2">
            <span class="text-zinc-600">${escapeHtml(k)}</span>
            <span class="text-zinc-500 mx-1.5">·</span>
            <span class="text-lime-brand">${escapeHtml(val)}</span>
          </p>`;
        }).join('');
        cardFieldsEl.appendChild(blurEl);
      }
    }

    function escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }

    // Swipe & keyboard
    swipeCard.addEventListener('touchstart', handleTouchStart, { passive: true });
    swipeCard.addEventListener('touchmove', handleTouchMove, { passive: true });
    swipeCard.addEventListener('touchend', handleEnd);

    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('studyView').classList.contains('active')) return;
      if (e.key === 'ArrowUp') goToNextCard();
      else if (e.key === 'ArrowDown') revealBlurred();
    });

    function handleTouchStart(e) {
      if (!e.touches || !e.touches[0]) return;
      isDragging = true;
      startY = e.touches[0].clientY;
      currentY = startY;
      swipeCard.style.transition = 'none';
    }

    function handleTouchMove(e) {
      if (!isDragging || !e.touches || !e.touches[0]) return;
      currentY = e.touches[0].clientY;
      const deltaY = currentY - startY;
      const limitedDelta = Math.max(-120, Math.min(120, deltaY));
      const opacity = deltaY < 0 ? Math.max(0, 1 - Math.abs(deltaY) / 100) : 1;
      swipeCard.style.transform = `translate3d(0, ${limitedDelta}px, 0)`;
      swipeCard.style.opacity = opacity;
    }

    function handleEnd() {
      if (!isDragging) return;
      isDragging = false;
      const deltaY = currentY - startY;
      swipeCard.style.transition = 'transform 0.25s ease-out, opacity 0.25s ease-out';
      swipeCard.style.transform = 'translate3d(0, 0, 0)';
      swipeCard.style.opacity = 1;
      if (deltaY < -40) goToNextCard();
      else if (deltaY > 40 && !revealed) revealBlurred();
    }

    function goToNextCard() {
      if (cards.length === 0) return;
      animateCardExit('up', () => {
        currentIndex = currentIndex >= cards.length - 1 ? 0 : currentIndex + 1;
        revealed = false;
        updateCard();
        animateCardEnter();
      });
    }

    function revealBlurred() {
      if (revealed) return;
      revealed = true;
      const blurEl = document.getElementById('blurredContent');
      if (blurEl) blurEl.classList.remove('blurred');
      if (currentIndex === 0 && instructionsArea) instructionsArea.style.display = 'none';
    }

    function updateCard() {
      if (cards.length === 0) return;
      renderCard(cards[currentIndex]);
      cardInner.scrollTop = 0;
      if (instructionsArea) instructionsArea.style.display = currentIndex === 0 ? 'block' : 'none';
      updateProgress();
    }

    function updateProgress() {
      currentIndexEl.textContent = currentIndex + 1;
      const progress = (currentIndex + 1) / cards.length;
      const circumference = 88;
      const offset = circumference * (1 - progress);
      gsap.to(progressCircle, { strokeDashoffset: offset, duration: 0.25, ease: 'power2.out' });
    }

    function animateCardExit(direction, callback) {
      gsap.to(swipeCard, {
        y: direction === 'up' ? -100 : 100,
        opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: callback
      });
    }

    function animateCardEnter() {
      gsap.fromTo(swipeCard, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out' });
    }

    // ==================== FILE UPLOAD ====================

    const fileInput = document.getElementById('fileInput');
    const uploadStatus = document.getElementById('uploadStatus');
    const copyAiPromptLabel = document.getElementById('copyAiPromptLabel');
    const templateDeck = {
      _title: 'word',
      _blur: ['meaning', 'sentence'],
      cards: [{
        word: 'abandon',
        phonetic: '/əˈbændən/',
        meaning: '放弃',
        sentence: 'Never abandon your dreams.',
      }],
    };
    const aiDeckPrompt = `Turn the learning material I provide into an UpDownCard vocabulary deck.

Return only valid JSON. Do not include Markdown code fences, commentary, or any text outside the JSON.

Use this exact structure:
{
  "_title": "word",
  "_blur": ["meaning", "sentence"],
  "cards": [
    {
      "word": "abandon",
      "phonetic": "/əˈbændən/",
      "meaning": "放弃",
      "sentence": "Never abandon your dreams."
    }
  ]
}

Requirements:
- Extract the most useful words or expressions from the material.
- "_title" must name the field shown as the card heading.
- Every card must contain the field named by "_title".
- "_blur" must contain only field names used by the cards.
- Put the answer fields that learners should reveal in "_blur".
- "cards" must be a non-empty array.
- Keep field names consistent across all cards.
- Use the source material for example sentences when possible.
- Remove duplicates.

Learning material:
[PASTE OR ATTACH YOUR MATERIAL HERE]`;

    function clearUploadStatus() {
      uploadStatus.textContent = '';
      uploadStatus.className = 'upload-status hidden';
    }

    function showUploadError(message) {
      uploadStatus.textContent = message;
      uploadStatus.className = 'upload-status error';
    }

    async function copyText(text) {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
      }

      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      const copied = document.execCommand('copy');
      textArea.remove();
      if (!copied) throw new Error('Copy is not supported in this browser.');
    }

    document.getElementById('copyAiPromptBtn').addEventListener('click', async () => {
      clearUploadStatus();
      try {
        await copyText(aiDeckPrompt);
        copyAiPromptLabel.textContent = 'Prompt copied!';
        setTimeout(() => {
          copyAiPromptLabel.textContent = 'Copy AI prompt';
        }, 2000);
      } catch {
        showUploadError('We could not copy the prompt. Please download the template instead.');
      }
    });

    document.getElementById('selectFileBtn').addEventListener('click', () => {
      clearUploadStatus();
      fileInput.click();
    });

    document.getElementById('downloadTemplateBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(templateDeck, null, 2) + '\n'], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'updowncard-template.json';
      link.click();
      URL.revokeObjectURL(url);
    });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith('.json')) {
        showUploadError('Choose a file ending in .json.');
        fileInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const data = JSON.parse(evt.target.result);
          const { cards: deckCards } = validateDeck(data);
          const deckName = file.name.replace(/\.json$/i, '');
          const newDeck = {
            id: 'upload-' + crypto.randomUUID(),
            name: deckName,
            cardCount: deckCards.length,
            src: null,
            data: data
          };
          decks.push(newDeck);
          if (!saveUploadedDecks()) {
            alert('The deck is ready for this session, but it is too large to save in browser storage.');
          }
          renderDeckGrid();
          closeModalFn(uploadModal);
        } catch (err) {
          showUploadError('This deck is not ready yet: ' + err.message);
        }
      };
      reader.onerror = () => showUploadError('We could not read this file. Please save it again and retry.');
      reader.readAsText(file);
      fileInput.value = '';
    });

    // ==================== MODALS ====================

    function openModal(modal) {
      modal.classList.remove('hidden');
      refreshIcons();
      gsap.fromTo(modal.querySelector('.about-modal-content'),
        { opacity: 0, y: 30, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'power3.out' }
      );
    }

    function closeModalFn(modal) {
      gsap.to(modal.querySelector('.about-modal-content'), {
        opacity: 0, y: 20, scale: 0.95, duration: 0.25, ease: 'power2.in',
        onComplete: () => modal.classList.add('hidden')
      });
    }

    const aboutModal = document.getElementById('aboutModal');
    const uploadModal = document.getElementById('uploadModal');

    // About — from both views
    document.getElementById('aboutLinkLib').addEventListener('click', () => openModal(aboutModal));
    document.getElementById('closeModal').addEventListener('click', () => closeModalFn(aboutModal));
    document.getElementById('modalOverlay').addEventListener('click', () => closeModalFn(aboutModal));

    // Custom upload onboarding
    document.getElementById('closeUploadModal').addEventListener('click', () => closeModalFn(uploadModal));
    document.getElementById('uploadModalOverlay').addEventListener('click', () => closeModalFn(uploadModal));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!aboutModal.classList.contains('hidden')) closeModalFn(aboutModal);
        if (!uploadModal.classList.contains('hidden')) closeModalFn(uploadModal);
      }
    });

    // ==================== SHARE ====================

    async function handleShare(btn) {
      const textEl = btn.querySelector('span');
      const shareData = { title: 'UpDownCard', text: 'Memorize Everything by Swiping Up & Down', url: window.location.href };
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        try { await navigator.share(shareData); return; } catch (err) { if (err.name !== 'AbortError') console.log('Share failed:', err); }
      }
      try {
        await navigator.clipboard.writeText(window.location.href);
        textEl.textContent = 'Link copied!';
        setTimeout(() => textEl.textContent = 'Share', 2000);
      } catch (err) {
        textEl.textContent = 'Failed';
        setTimeout(() => textEl.textContent = 'Share', 2000);
      }
    }

    document.getElementById('shareBtn').addEventListener('click', function() { handleShare(this); });
    document.getElementById('shareBtnLib').addEventListener('click', function() { handleShare(this); });

    // ==================== INIT ====================

    initLibrary();
