// Four city emblems and three engraved seals, in the order displayed on the board.
const tokens = [
  {city:'时光之城', color:'#ff9748', form:'time'},
  {city:'亡灵之都', color:'#79e995', seal:'M30 23V47H69 M31 35H46V21 M55 19V45 M56 23H71V35H61 M30 57H47V78 M31 68H44 M30 78V57 M56 54H71V78 M57 65V77'},
  {city:'能源之城', color:'#ffc44e', form:'power'},
  {city:'雷霆殿', color:'#ffb568', seal:'M29 21H71 M50 23V44 M29 42V31H71V42 M34 40H41 M59 40H66 M32 54H68V78H32Z M51 55V78 M32 66H68'},
  {city:'月神殿', color:'#9999ff', form:'moon'},
  {city:'狂野之城', color:'#e691ff', seal:'M31 21V40H45 M42 19V48H30 M57 21H71V44H57Z M58 33H70 M29 60H44 M37 52V78 M57 54H72 M56 66H70 M60 55V78H71'},
  {city:'风雪之城', color:'#73deff', form:'snow'}
];

function drawToken(canvas, token) {
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.scale(2.56,2.56);
  const metal = ctx.createLinearGradient(16,6,62,91);
  const colors = ['#ffffff',token.color,'#fffbd8',token.color,'#ffffff'];
  colors.forEach((color,i) => metal.addColorStop(i/4,color));
  const dark = '#162439';
  function layer(path, fill, outline = '#ffffffa6', weight = 1) {
    const shape = new Path2D(path);
    ctx.fillStyle = fill;
    ctx.fill(shape);
    ctx.lineWidth = weight;
    ctx.strokeStyle = outline;
    ctx.stroke(shape);
  }
  function disk(x,y,radius,fill,outline,width) {
    const ring = new Path2D();
    ring.arc(x,y,radius,0,2*Math.PI);
    layer(ring,fill,outline,width);
  }

  if (token.seal) {
    layer('M21 12H79L82 16V88L77 93H23L18 88V16Z',dark,token.color,2);
    layer('M18 10H82V87H18Z',metal);
    layer('M22 14H78V83H22Z',dark);
    ctx.lineWidth = 7;
    ctx.strokeStyle = metal;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'square';
    ctx.stroke(new Path2D(token.seal));
  } else if (token.form === 'time') {
    layer('M8 13H92L66 40V60L92 87H8L34 60V40Z',metal);
    layer('M23 20H77L58 43V57L77 80H23L42 57V43Z','#a14319');
    layer('M32 26H68L50 48Z M29 76L50 58L71 76Z',metal);
    disk(50,50,9,'#f25438',metal,3);
    disk(48,47,2,'#ffdb8e');
  } else if (token.form === 'moon') {
    layer('M33 8H67L92 33V67L67 92H33L8 67V33Z',metal);
    disk(50,50,36,'#293566',dark,2);
    layer('M69 24 A31 31 0 1 1 20 55 A30 30 0 0 0 69 24','#ffe475');
    layer('M41 21L46 33L59 34L49 42L52 55L41 48L30 55L33 42L23 34L36 33Z','#ffe475');
  } else if (token.form === 'power') {
    disk(50,50,40,metal,'#ffdc7a',2);
    disk(50,50,33,'#8a461b','#ffe695',3);
    for (let i=0; i<4; i++) {
      ctx.save();
      ctx.translate(50,50);
      ctx.rotate(i*Math.PI/2);
      layer('M-7 -41L0 -27L7 -41Z','#fbf4dc');
      disk(16,-16,4,'#fff4bf');
      ctx.restore();
    }
    disk(50,50,16,'#d9fcff',metal,5);
  } else {
    for (let i=0; i<6; i++) {
      ctx.save();
      ctx.translate(50,50);
      ctx.rotate(i*Math.PI/3);
      layer('M-4 -9L-4 -22L-13 -29L-13 -38L-4 -32L-4 -45H4V-32L13 -38V-29L4 -22V-9Z',metal);
      ctx.restore();
    }
    disk(50,50,11,'#166cb0',metal,4);
    disk(50,50,5,'#dfffff');
  }
}

const decisions = [
  {
    image:'blue', title:'最后一块令牌', speaker:'蓝毒兽',
    line:'你们谁再往前一步，我就把雷霆殿的令牌扔进光柱！',
    choices:['让猛虎王夺回令牌','叫住猛虎王，先听条件'], correct:1,
    reply:['洛洛','快回来！令牌要是掉进光柱，我们就回不了家了。']
  },
  {
    image:'duo', title:'两位机战王的诺言', speaker:'蓝毒兽',
    line:'我要你们两个一起发誓，从今往后，机车族和猛兽族都不许伤害我。',
    choices:['洛洛和晶晶共同发誓','让洛洛代表机车族承诺'], correct:0,
    reply:['蓝毒兽','光有机车族的保证可不够。晶晶，你怎么说？']
  }
];

export function createPromiseScene({onBack,onWin,images}) {
  const root = document.createElement('section');
  root.id = 'promise';
  root.hidden = true;
  root.setAttribute('aria-label','诺言');
  root.innerHTML = `
    <div class="promise-art"><img alt=""></div>
    <div class="promise-header">
      <button id="promiseBack">‹　返回章节</button><h2>终章 · 诺言</h2>
      <div id="promiseProgress" hidden>令牌 <b>0</b> / 7</div>
    </div>
    <div class="promise-content">
      <div class="promise-lines" aria-live="polite" aria-atomic="true">
        <h2 id="promiseTitle"></h2>
        <p><strong id="promiseSpeaker"></strong><span id="promiseLine"></span></p>
      </div>
      <div id="promiseChoices"></div>
      <div id="promiseTokens" hidden></div>
      <button id="promiseOpen" hidden>开启天梯 <span>→</span></button>
    </div>`;
  document.body.append(root);
  const art = root.querySelector('img');
  const back = root.querySelector('#promiseBack');
  const choices = root.querySelector('#promiseChoices');
  const board = root.querySelector('#promiseTokens');
  const progress = root.querySelector('#promiseProgress');
  const unlock = root.querySelector('#promiseOpen');
  let decision = 0;
  let collected = 0;

  const cards = tokens.map((token,i) => {
    const button = document.createElement('button');
    button.dataset.city = token.city;
    button.style.setProperty('--tint',token.color);
    button.innerHTML = `<kbd>${i+1}</kbd><canvas aria-hidden="true"></canvas><b>${token.city}</b>`;
    drawToken(button.querySelector('canvas'), token);
    button.onclick = () => collect(i);
    board.append(button);
    return button;
  });

  function dialogue(speaker,line) {
    root.querySelector('#promiseSpeaker').textContent = speaker;
    root.querySelector('#promiseLine').textContent = line;
  }

  function title(text) {
    root.querySelector('#promiseTitle').textContent = text;
  }

  function negotiate() {
    const scene = decisions[decision];
    art.src = images[scene.image];
    title(scene.title);
    dialogue(scene.speaker, scene.line);
    choices.replaceChildren();
    scene.choices.forEach((choice,i) => {
      const button = document.createElement('button');
      button.innerHTML = `<kbd>${i+1}</kbd>${choice}<span>›</span>`;
      button.onclick = () => {
        if (i !== scene.correct) {
          dialogue(...scene.reply);
          button.classList.add('declined');
          return;
        }
        decision++;
        if (decision < decisions.length) negotiate();
        else revealTokens();
      };
      choices.append(button);
    });
    choices.firstElementChild.focus();
  }

  function revealTokens() {
    root.classList.add('collecting');
    choices.hidden = true;
    progress.hidden = board.hidden = false;
    art.src = images.gate;
    title('选出机车族的四块令牌');
    dialogue('洛洛','我们发誓，两族永远不会伤害蓝毒兽。晶晶，先让我来！');
    cards[0].focus();
  }

  function collect(i) {
    const token = tokens[i];
    if (cards[i].disabled) return;
    if (collected < 4 && token.seal) {
      const hint = tokens.find((entry,n) => !entry.seal && !cards[n].disabled);
      dialogue('晶晶',`${token.city}归猛兽族。洛洛，先找${hint.city}的令牌！`);
      return;
    }
    cards[i].disabled = true;
    cards[i].setAttribute('aria-label', token.city + '，已归位');
    collected++;
    progress.querySelector('b').textContent = collected;
    if (collected === tokens.length) {
      root.classList.add('ready');
      title('七块令牌，全部归位');
      dialogue('洛洛','晶晶，我们可以回家了！');
      unlock.hidden = false;
      unlock.focus();
      return;
    }
    if (collected < 4) {
      dialogue('洛洛',`${token.city}的令牌到手了！机车族还差 ${4-collected} 块。`);
    } else {
      title('点亮猛兽族的三块令牌');
      dialogue('晶晶',collected === 4 ? '轮到我了。雷霆殿的令牌也拿回来了！' :
        `${token.city}的令牌归位，还差 ${tokens.length-collected} 块！`);
    }
    const remaining = cards.filter(button => !button.disabled);
    const following = remaining.find(button => cards.indexOf(button) > i);
    (following ?? remaining[0]).focus({preventScroll:true});
  }

  function open() {
    decision = collected = 0;
    root.classList.remove('collecting','ready');
    progress.hidden = board.hidden = unlock.hidden = true;
    progress.querySelector('b').textContent = 0;
    for (const button of cards) {
      button.disabled = false;
      button.removeAttribute('aria-label');
    }
    root.hidden = choices.hidden = false;
    negotiate();
  }

  function hide() {
    root.hidden = true;
  }

  function keydown(event) {
    if (root.hidden || event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.code;
    event.preventDefault();
    if (event.repeat) return;
    if (key === 'Escape') return back.click();
    const actions = board.hidden ? Array.from(choices.children) : cards;
    if (/^(Digit|Numpad)[1-7]$/.test(key)) return actions[Number(key.at(-1))-1]?.click();
    const buttons = Array.from(root.querySelectorAll('button:enabled'))
      .filter(button => !button.closest('[hidden]'));
    const current = buttons.indexOf(document.activeElement);
    if (['Enter','Space','NumpadEnter'].includes(key)) {
      return (buttons[current] ?? buttons[1]).click();
    }
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab'].includes(key)) {
      const left = key === 'ArrowLeft' || key === 'ArrowUp' || (key === 'Tab' && event.shiftKey);
      buttons[(current + (left ? -1 : 1) + buttons.length) % buttons.length].focus();
    }
  }

  back.onclick = () => { hide(); onBack(); };
  unlock.onclick = () => { hide(); onWin(); };
  return {open,hide,keydown};
}
