const symbols = {
  left: 'M14 5l-7 7 7 7',
  right: 'M10 5l7 7-7 7',
  go: 'M3 12h17m-7-7 7 7-7 7',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  check: 'M4 12l5 5L20 6',
  target: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5m-11 0h.01',
  replay: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  listen: 'M4 5v14m4-7 11-7v14z',
  auto: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14m8-14v14',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
  muted: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  skip: 'M5 5l11 7-11 7zM19 5v14'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
const number = n => String(n).padStart(2, '0');

export function createStoryUI({chapters, onBack, onExit, onDeploy, onSelect}) {
  const root = document.createElement('section');
  root.id = 'story';
  root.hidden = true;
  root.setAttribute('aria-label', '单人剧情');
  root.innerHTML = `
    <section id="storyChapters">
      <div class="story-art"><img id="storyCover" alt=""></div>
      <div class="story-toolbar">
        <button id="storyBack">${icon('left')}返回机库</button>
        <h2>单人剧情</h2>
        <div class="story-record"><strong id="storyAchievement">已通关</strong> <b id="storyCount"></b><span>/ ${chapters.length}</span></div>
      </div>
      <div class="story-brief">
        <div aria-live="polite">
          <div class="story-kicker"><strong id="storyIndex"></strong><span id="storyHero"></span></div>
          <h2 id="storyTitle"></h2>
          <p id="storySummary"></p>
          <div class="story-goal">${icon('target')}<span id="storyObjective"></span></div>
        </div>
        <div class="story-actions">
          <button id="storyStart" class="story-cta"></button>
          <button id="storyReview" hidden>${icon('replay')}回顾对白</button>
        </div>
      </div>
      <div class="story-rail">
        <button id="storyEarlier" aria-label="上一组章节">${icon('left')}</button>
        <div id="storyCards" role="group" aria-label="选择章节"></div>
        <button id="storyLater" aria-label="下一组章节">${icon('right')}</button>
      </div>
    </section>
    <section id="storyDialogue" hidden>
      <div class="story-scene">
        <img id="storyFrame" alt="">
        <video id="storyClip" playsinline hidden></video>
      </div>
      <div class="story-toolbar">
        <button id="storyLeave">${icon('left')}章节</button>
        <h2 id="storyLocation"></h2>
        <small id="storySource"></small>
        <div class="story-options">
          <button id="storyAuto" aria-pressed="false"></button>
          <button id="storyReplay" title="从头重播（R）">${icon('replay')}重播</button>
          <button id="storyListen" title="重听当前对白" hidden>${icon('listen')}重听</button>
          <button id="storyVoice" hidden></button>
          <button id="storySkip">跳过${icon('skip')}</button>
        </div>
      </div>
      <div class="story-caption">
        <div class="story-words" aria-live="polite" aria-atomic="true">
          <h2 id="storySpeaker"></h2>
          <p id="storyText"></p>
        </div>
        <div class="story-controls">
          <button id="storyPrevious" aria-label="上一句" title="上一句（←）">${icon('left')}</button>
          <button id="storyNext" class="story-cta"></button>
        </div>
        <div id="storySteps" aria-hidden="true"></div>
      </div>
    </section>`;
  document.body.append(root);
  const get = name => root.querySelector('#story' + name);
  const cards = get('Cards');
  const start = get('Start');
  const dialogue = get('Dialogue');
  const next = get('Next');
  const clip = get('Clip');
  let selected = 0, completed = 0;
  let lines = [], cursor = 0, phase, finish, reviewing = false;
  let voiced = true, resumeClip = false;
  let automatic = false, readUntil = 0, pausedAt = 0, advanceTimer;
  let playback;

  cards.style.setProperty('--count', chapters.length);
  const buttons = chapters.map((chapter, index) => {
    const button = document.createElement('button');
    button.className = 'story-chapter';
    button.dataset.index = index;
    button.innerHTML = `<img alt=""><i>${number(index + 1)}</i><b></b><span></span>`;
    button.querySelector('img').src = chapter.cover;
    button.querySelector('b').textContent = chapter.title;
    button.onclick = () => select(index);
    cards.append(button);
    return button;
  });

  function updateArrows() {
    const end = cards.scrollWidth - cards.clientWidth;
    get('Earlier').disabled = cards.scrollLeft < 2;
    get('Later').disabled = cards.scrollLeft >= end - 2;
  }

  function locateCard() {
    if (root.hidden || !dialogue.hidden) return;
    const fits = cards.scrollWidth <= cards.clientWidth + 1;
    get('Earlier').hidden = get('Later').hidden = fits;
    buttons[selected].scrollIntoView({block:'nearest', inline:'nearest'});
    updateArrows();
  }

  function select(index, notify = true) {
    selected = index;
    const chapter = chapters[index];
    const locked = index > completed;
    const cover = get('Cover');
    cover.src = chapter.cover;
    cover.style.objectPosition = chapter.position || '';
    get('Index').textContent = `第 ${number(index + 1)} 章`;
    get('Hero').textContent = chapter.hero;
    get('Title').textContent = chapter.title;
    get('Summary').textContent = chapter.summary;
    get('Objective').textContent = chapter.objective;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    start.disabled = locked;
    get('Review').hidden = index >= completed;
    if (locked) start.innerHTML = icon('lock') + '通过第 ' + number(index) + ' 章解锁';
    else start.innerHTML = (index < completed ? '重玩本章' : '开始剧情') + icon('go');
    locateCard();
    (locked ? buttons[index] : start).focus({preventScroll:true});
    if (notify) onSelect?.(index);
  }

  function open(index, completedCount, saved = true) {
    hide();
    completed = completedCount;
    get('Count').textContent = completed;
    get('Achievement').textContent = !saved ? '本次通关' : completed === chapters.length ? '全章通关' : '已通关';
    get('Achievement').title = saved ? '' : '当前浏览器不允许保存进度，关闭网页后进度将丢失';
    buttons.forEach((button, i) => {
      const locked = i > completed;
      const passed = i < completed;
      button.classList.toggle('locked', locked);
      button.querySelector('span').innerHTML = locked ? icon('lock') : passed ? icon('check') : '';
      const status = locked ? '未解锁' : passed ? '已通关' : '可挑战';
      button.setAttribute('aria-label', `第${i + 1}章，${chapters[i].title}，${status}`);
    });
    dialogue.hidden = true;
    get('Chapters').hidden = false;
    root.hidden = false;
    select(index, false);
  }

  function stopClip() {
    clearTimeout(advanceTimer);
    playback = null;
    resumeClip = false;
    clip.hidden = true;
    clip.pause();
    if (clip.hasAttribute('src')) {
      clip.removeAttribute('src');
      clip.load();
    }
  }

  function fallback() {
    stopClip();
    get('Listen').hidden = get('Voice').hidden = true;
    scheduleAdvance();
  }

  function playClip() {
    clearTimeout(advanceTimer);
    if (document.hidden) {
      resumeClip = true;
      return;
    }
    const request = clip.play();
    playback = request;
    request.catch(error => {
      if (request === playback && error.name !== 'AbortError') fallback();
    });
  }

  function scheduleAdvance() {
    clearTimeout(advanceTimer);
    if (!automatic || root.hidden || dialogue.hidden || document.hidden || cursor + 1 >= lines.length) return;
    // A decoded clip must finish even if it is muted or longer than the reading time.
    if (clip.hasAttribute('src') && !clip.ended) return;
    const delay = Math.max(400, readUntil - performance.now());
    advanceTimer = setTimeout(() => showLine(cursor + 1), delay);
  }

  function renderAutoButton() {
    const button = get('Auto');
    button.innerHTML = icon(automatic ? 'pause' : 'auto') + '自动';
    button.setAttribute('aria-pressed', automatic);
    button.title = (automatic ? '关闭' : '开启') + '自动播放（A），末句手动确认';
  }

  function renderVoiceButton() {
    const button = get('Voice');
    const line = lines[cursor];
    button.hidden = line.video ? !line.voiced : !line.audio;
    get('Listen').hidden = button.hidden || !voiced;
    clip.muted = !voiced || button.hidden;
    button.innerHTML = icon(voiced ? 'sound' : 'muted') + '<span>语音</span>';
    button.setAttribute('aria-pressed', voiced);
    button.title = voiced ? '关闭对白语音' : '开启对白语音';
    button.setAttribute('aria-label', button.title);
  }

  function showLine(index) {
    stopClip();
    cursor = index;
    const line = lines[cursor];
    const frame = get('Frame');
    frame.src = line.image || chapters[selected].cover;
    frame.style.objectPosition = line.position || '';
    get('Speaker').textContent = line.speaker;
    get('Text').textContent = line.text;
    const source = get('Source');
    const position = number(Math.floor(line.start/60)) + ':' + number(Math.floor(line.start%60));
    const mode = line.voiced ? '原声' : line.video ? '字幕' : '剧情对白';
    source.textContent = '第 ' + line.episode + ' 集 · ' + mode;
    source.title = '第 ' + line.episode + ' 集 ' + position + (line.video ? '' : ' 取景');
    get('Previous').disabled = cursor === 0;
    const last = cursor === lines.length - 1;
    const begin = chapters[selected].id === 'promise' ? '开始谈判' : '进入战斗';
    const action = phase === 'intro' ? (reviewing ? '战后对白' : begin) :
      (reviewing || selected === chapters.length-1 ? '返回章节' : '继续');
    next.innerHTML = (last ? action : '下一句') + icon('go');
    Array.from(get('Steps').children).forEach((step, i) => {
      step.classList.toggle('read', i <= cursor);
    });
    next.focus({preventScroll:true});
    renderVoiceButton();
    const now = performance.now();
    pausedAt = document.hidden ? now : 0;
    readUntil = now + Math.max(2200, 760 + line.text.length * 175);
    if (line.video || line.audio) {
      clip.style.objectPosition = line.position || '';
      clip.src = line.video || line.audio;
      playClip();
    }
    scheduleAdvance();
  }

  function play(index, segment, onDone, review = false) {
    hide();
    reviewing = review;
    selected = index;
    phase = segment;
    lines = chapters[index][segment];
    if (!lines?.length) return onDone();
    finish = onDone;
    get('Chapters').hidden = true;
    dialogue.hidden = false;
    root.hidden = false;
    get('Location').textContent = chapters[index].title + (review ? ' · 回顾' : '');
    get('Skip').innerHTML = (review && segment === 'intro' ? '战后' : '跳过') + icon('skip');
    get('Steps').innerHTML = '<i></i>'.repeat(lines.length);
    renderAutoButton();
    showLine(0);
  }

  function hide() {
    stopClip();
    root.hidden = true;
    finish = null;
  }

  function complete() {
    const done = finish;
    hide();
    done?.();
  }

  function keydown(event) {
    if (root.hidden || event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.code;
    const reading = !dialogue.hidden;
    if (key === 'Tab') {
      event.preventDefault();
      const page = reading ? dialogue : get('Chapters');
      const controls = Array.from(page.querySelectorAll('button:enabled:not([hidden])'));
      const current = controls.indexOf(document.activeElement);
      controls[(current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
      return;
    }
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    if (key === 'Escape') get(reading ? 'Leave' : 'Back').click();
    if (key === 'KeyA' && reading) get('Auto').click();
    if (key === 'KeyR' && reading) showLine(0);
    if (['Enter', 'NumpadEnter', 'Space'].includes(key)) {
      event.preventDefault();
      const focused = document.activeElement;
      if (root.contains(focused) && focused.matches('button')) focused.click();
      else (reading ? next : start).click();
    }
    if (['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(key)) {
      event.preventDefault();
      const direction = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      if (reading) (direction < 0 ? get('Previous') : next).click();
      else if (buttons[selected + direction]) select(selected + direction);
    }
  }

  get('Back').onclick = () => { hide(); onBack(); };
  start.onclick = () => play(selected, 'intro', () => onDeploy(selected));
  get('Review').onclick = () => {
    if (selected >= completed) return;
    const chapter = selected;
    play(chapter,'intro',()=>play(chapter,'outro',()=>onExit(chapter),true),true);
  };
  get('Earlier').onclick = () => cards.scrollBy({left:-cards.clientWidth, behavior:'smooth'});
  get('Later').onclick = () => cards.scrollBy({left:cards.clientWidth, behavior:'smooth'});
  cards.addEventListener('scroll', updateArrows, {passive:true});
  window.addEventListener('resize', locateCard);
  get('Leave').onclick = () => { hide(); onExit(selected); };
  get('Auto').onclick = () => {
    automatic = !automatic;
    renderAutoButton();
    scheduleAdvance();
    next.focus({preventScroll:true});
  };
  get('Replay').onclick = () => showLine(0);
  get('Listen').onclick = () => {
    clip.currentTime = 0;
    playClip();
    next.focus({preventScroll:true});
  };
  get('Skip').onclick = complete;
  get('Previous').onclick = () => showLine(cursor - 1);
  next.onclick = () => cursor + 1 < lines.length ? showLine(cursor + 1) : complete();
  dialogue.onclick = event => {
    // A button can replace its icon before its click reaches this container.
    if (!event.composedPath().some(node => node instanceof HTMLButtonElement)) next.click();
  };
  get('Voice').onclick = () => {
    voiced = !voiced;
    renderVoiceButton();
    next.focus({preventScroll:true});
  };
  clip.onplaying = () => { clip.hidden = !lines[cursor].video; };
  clip.onended = scheduleAdvance;
  clip.onerror = () => { if (clip.error) fallback(); };
  document.addEventListener('visibilitychange', () => {
    if (root.hidden || dialogue.hidden) return;
    if (document.hidden) {
      pausedAt = performance.now();
      clearTimeout(advanceTimer);
      resumeClip = !clip.paused;
      clip.pause();
    } else {
      if (pausedAt) readUntil += performance.now() - pausedAt;
      pausedAt = 0;
      if (resumeClip) {
        resumeClip = false;
        playClip();
      }
      scheduleAdvance();
    }
  });
  return {open, play, hide, keydown};
}
