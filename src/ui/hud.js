import {
  EMOTES,
  HAIR_COLORS,
  HAIR_STYLES,
  MATERIALS,
  OUTFITS,
  PLACEABLES,
  RECIPES,
  STORE_KEYS,
  canAfford,
  formatCost,
  normalizeAvatar,
} from '../game/config.js';

export function createHud(root, handlers) {
  root.innerHTML = `
    <canvas id="game-canvas"></canvas>
    <div id="reticle" hidden></div>
    <section id="title-screen" class="overlay">
      <div class="panel title-panel">
        <p class="eyebrow">Forêt cosy à partager</p>
        <h1>Mousselune</h1>
        <p class="lead">Ramasse, fabrique, pose, et retrouve ta forêt plus tard.</p>
        <p id="hello-name" class="hello" hidden></p>
        <label class="field" id="nickname-field">
          <span>Ton pseudo</span>
          <input id="nickname" maxlength="16" placeholder="Lune" />
        </label>
        <div class="avatar-box">
          <canvas id="avatar-preview" width="180" height="210"></canvas>
          <div class="avatar-controls">
            <div class="picker">
              <span>Coiffure</span>
              <button type="button" data-avatar="hairStyle" data-dir="-1">‹</button>
              <strong id="hair-style-label"></strong>
              <button type="button" data-avatar="hairStyle" data-dir="1">›</button>
            </div>
            <div class="picker">
              <span>Cheveux</span>
              <button type="button" data-avatar="hairColor" data-dir="-1">‹</button>
              <strong id="hair-color-label"></strong>
              <button type="button" data-avatar="hairColor" data-dir="1">›</button>
            </div>
            <div class="picker">
              <span>Vêtements</span>
              <button type="button" data-avatar="outfit" data-dir="-1">‹</button>
              <strong id="outfit-label"></strong>
              <button type="button" data-avatar="outfit" data-dir="1">›</button>
            </div>
          </div>
        </div>
        <div class="row">
          <button id="play-btn" class="primary">Entrer dans la forêt</button>
          <button id="new-btn" class="ghost" hidden>Nouveau monde</button>
        </div>
        <p class="hint">Plus tard : tes potes pourront rejoindre avec un code de salle. Pour l’instant, on joue en solo.</p>
      </div>
    </section>
    <div id="hud" hidden>
      <div class="topbar">
        <div>
          <strong>Mousselune</strong>
          <span id="player-name"></span>
          <span id="day-label">Jour</span>
        </div>
        <div class="top-actions">
          <button id="craft-btn">Fabriquer (C)</button>
          <button id="help-btn">Aide</button>
        </div>
      </div>
      <div class="bottom-dock">
        <div id="prompt" class="prompt" hidden></div>
        <div id="inventory" class="inventory"></div>
        <div id="hotbar" class="hotbar"></div>
      </div>
      <div class="emotes">
        ${EMOTES.map((emote) => `<button data-emote="${emote.id}" title="${emote.label}">${emote.icon}</button>`).join('')}
      </div>
      <p class="controls">Flèches pour marcher · I pour se rapprocher · O pour s’éloigner · 1-9 pour choisir un objet</p>
    </div>
    <section id="craft-panel" class="overlay" hidden>
      <div class="panel craft-panel">
        <div class="panel-head">
          <h2>Fabriquer</h2>
          <button id="close-craft" class="ghost">Fermer</button>
        </div>
        <div id="recipe-list" class="recipes"></div>
      </div>
    </section>
    <section id="help-panel" class="overlay" hidden>
      <div class="panel">
        <div class="panel-head">
          <h2>Comment jouer</h2>
          <button id="close-help" class="ghost">Fermer</button>
        </div>
        <ul class="help-list">
          <li>Approche-toi d’un arbre, d’un caillou, d’un buisson, de baies ou d’une fleur, puis appuie sur E. Les très grands arbres ne se coupent pas.</li>
          <li>Marche avec les flèches du clavier.</li>
          <li>Bouge la souris pour regarder partout, même le ciel. Appuie sur I pour te rapprocher : si tu restes appuyé, tu passes en première personne. O fait l’inverse.</li>
          <li>Appuie sur Espace pour sauter par-dessus les souches, cailloux, fleurs et autres petits objets.</li>
          <li>Ouvre Fabriquer, crée un objet, puis appuie sur 1 à 9 pour le choisir.</li>
          <li>Regarde où poser l’objet. E ou un clic le pose, R le tourne, Échap annule. S’il est vert, ça passe.</li>
          <li>Près d’un objet posé, E sert à s’en servir : coffre, banc, feu, lampe, fleurs…</li>
          <li>Entre dans la cabane par la porte. Dedans, tu peux poser des objets et te reposer.</li>
          <li>Le jour dure environ 22 minutes, la nuit 15 minutes. Fabrique un lit, pose-le, puis appuie sur E le soir pour dormir jusqu’au matin.</li>
          <li>Tu peux entrer dans le lac. Pose des pontons sur l’eau pour le traverser. Dans le lac ou près d’un ponton, E lance la pêche.</li>
          <li>Les émotes sont sur les boutons en haut à droite. Le monde se sauvegarde tout seul.</li>
        </ul>
      </div>
    </section>
    <section id="chest-panel" class="overlay" hidden>
      <div class="panel craft-panel">
        <div class="panel-head">
          <h2>Coffre</h2>
          <button id="close-chest" class="ghost">Fermer</button>
        </div>
        <p class="hint">Range tes affaires ici. Elles restent dans le coffre.</p>
        <div id="chest-list" class="recipes"></div>
      </div>
    </section>
    <div id="fish-banner" class="fish-banner" hidden></div>
    <div id="toasts" class="toasts"></div>
  `;

  const canvas = root.querySelector('#game-canvas');
  const reticle = root.querySelector('#reticle');
  const title = root.querySelector('#title-screen');
  const hud = root.querySelector('#hud');
  const nicknameInput = root.querySelector('#nickname');
  const nicknameField = root.querySelector('#nickname-field');
  const helloName = root.querySelector('#hello-name');
  const playBtn = root.querySelector('#play-btn');
  const newBtn = root.querySelector('#new-btn');
  const previewCanvas = root.querySelector('#avatar-preview');
  let avatar = normalizeAvatar();
  let savedNickname = '';
  const playerName = root.querySelector('#player-name');
  const dayLabel = root.querySelector('#day-label');
  const inventoryEl = root.querySelector('#inventory');
  const hotbarEl = root.querySelector('#hotbar');
  const promptEl = root.querySelector('#prompt');
  const craftPanel = root.querySelector('#craft-panel');
  const helpPanel = root.querySelector('#help-panel');
  const recipeList = root.querySelector('#recipe-list');
  const chestPanel = root.querySelector('#chest-panel');
  const chestList = root.querySelector('#chest-list');
  const fishBanner = root.querySelector('#fish-banner');
  const toasts = root.querySelector('#toasts');

  function cycleAvatar(key, dir) {
    const list = key === 'hairStyle' ? HAIR_STYLES : key === 'hairColor' ? HAIR_COLORS : OUTFITS;
    const index = Math.max(0, list.findIndex((item) => item.id === avatar[key]));
    avatar = normalizeAvatar({ ...avatar, [key]: list[(index + dir + list.length) % list.length].id });
    renderAvatarLabels();
    handlers.onAvatar?.(avatar);
  }

  function renderAvatarLabels() {
    root.querySelector('#hair-style-label').textContent = HAIR_STYLES.find((item) => item.id === avatar.hairStyle)?.name || '';
    root.querySelector('#hair-color-label').textContent = HAIR_COLORS.find((item) => item.id === avatar.hairColor)?.name || '';
    root.querySelector('#outfit-label').textContent = OUTFITS.find((item) => item.id === avatar.outfit)?.name || '';
  }

  playBtn.addEventListener('click', () => handlers.onPlay(savedNickname || nicknameInput.value.trim(), false, avatar));
  newBtn.addEventListener('click', () => handlers.onPlay(savedNickname || nicknameInput.value.trim(), true, avatar));
  root.querySelectorAll('[data-avatar]').forEach((button) => {
    button.addEventListener('click', () => cycleAvatar(button.dataset.avatar, Number(button.dataset.dir)));
  });
  root.querySelector('#craft-btn').addEventListener('click', () => handlers.onToggleCraft());
  root.querySelector('#close-craft').addEventListener('click', () => handlers.onToggleCraft(false));
  root.querySelector('#help-btn').addEventListener('click', () => handlers.onToggleHelp(true));
  root.querySelector('#close-help').addEventListener('click', () => handlers.onToggleHelp(false));
  root.querySelector('#close-chest').addEventListener('click', () => handlers.onCloseChest());
  root.querySelectorAll('[data-emote]').forEach((button) => {
    button.addEventListener('click', () => handlers.onEmote(button.dataset.emote));
  });

  function setReticle(visible) {
    reticle.hidden = !visible;
  }

  function showTitle(save) {
    title.hidden = false;
    hud.hidden = true;
    setReticle(false);
    newBtn.hidden = !save;
    playBtn.textContent = save ? 'Reprendre' : 'Entrer dans la forêt';
    savedNickname = save?.nickname || '';
    const named = Boolean(savedNickname);
    nicknameField.hidden = named;
    helloName.hidden = !named;
    helloName.textContent = named ? `Salut ${savedNickname} !` : '';
    nicknameInput.value = savedNickname || nicknameInput.value || '';
    avatar = normalizeAvatar(save?.avatar || avatar);
    renderAvatarLabels();
    handlers.onAvatar?.(avatar);
  }

  function showGame(nickname) {
    title.hidden = true;
    hud.hidden = false;
    playerName.textContent = nickname;
  }

  function setDayLabel(text) {
    if (dayLabel) dayLabel.textContent = text || '';
  }

  function renderInventory(inventory, selected, hotbar = []) {
    inventoryEl.innerHTML = ['wood', 'stone', 'fiber', 'berries', 'fish', 'flower']
      .map(
        (id) => `
        <div class="slot">
          <span class="swatch" style="background:${MATERIALS[id].color}"></span>
          <span>${MATERIALS[id].name}</span>
          <strong>${inventory[id]}</strong>
        </div>`,
      )
      .join('');

    const lastFilled = hotbar.reduce((last, id, index) => (id ? index : last), -1);
    const visibleSlots = Math.max(4, lastFilled + 1);
    hotbarEl.innerHTML = hotbar
      .slice(0, Math.min(9, visibleSlots))
      .map((id, index) => {
        const item = id ? PLACEABLES[id] : null;
        const count = id ? inventory.placeables[id] : 0;
        return `
        <button class="hotbar-slot ${selected === id ? 'selected' : ''}" data-place="${id || ''}" ${id ? '' : 'disabled'}>
          <span class="hotbar-key">${index + 1}</span>
          <span>${item ? item.name : 'Vide'}</span>
          <strong>${id ? count : ''}</strong>
        </button>`;
      })
      .join('');
    hotbarEl.querySelectorAll('[data-place]').forEach((button) => {
      button.addEventListener('click', () => {
        if (button.dataset.place) handlers.onSelectPlaceable(button.dataset.place);
      });
    });
  }

  function renderRecipes(inventory) {
    recipeList.innerHTML = RECIPES.map((recipe) => {
      const ok = canAfford(inventory, recipe.cost);
      return `
        <article class="recipe">
          <div>
            <h3>${recipe.name}</h3>
            <p>${formatCost(recipe.cost)}</p>
          </div>
          <button data-recipe="${recipe.id}" ${ok ? '' : 'disabled'}>Fabriquer</button>
        </article>`;
    }).join('');
    recipeList.querySelectorAll('[data-recipe]').forEach((button) => {
      button.addEventListener('click', () => handlers.onCraft(button.dataset.recipe));
    });
  }

  function setPrompt(text) {
    promptEl.hidden = !text;
    promptEl.textContent = text || '';
  }

  function setCraftOpen(open, inventory) {
    craftPanel.hidden = !open;
    if (open) renderRecipes(inventory);
  }

  function setHelpOpen(open) {
    helpPanel.hidden = !open;
  }

  function setChestOpen(open, inventory, storage) {
    chestPanel.hidden = !open;
    if (!open) return;
    chestList.innerHTML = STORE_KEYS.map((id) => {
      const stored = storage?.[id] || 0;
      const held = inventory[id] || 0;
      return `
        <article class="recipe">
          <div>
            <h3>${MATERIALS[id].name}</h3>
            <p>Dans le coffre : ${stored} · Sur toi : ${held}</p>
          </div>
          <div class="row">
            <button data-chest-put="${id}" ${held > 0 ? '' : 'disabled'}>Ranger</button>
            <button data-chest-take="${id}" ${stored > 0 ? '' : 'disabled'}>Prendre</button>
          </div>
        </article>`;
    }).join('');
    chestList.querySelectorAll('[data-chest-put]').forEach((button) => {
      button.addEventListener('click', () => handlers.onChestPut(button.dataset.chestPut));
    });
    chestList.querySelectorAll('[data-chest-take]').forEach((button) => {
      button.addEventListener('click', () => handlers.onChestTake(button.dataset.chestTake));
    });
  }

  function setFish(text) {
    fishBanner.hidden = !text;
    fishBanner.textContent = text || '';
  }

  function toast(message) {
    const item = document.createElement('div');
    item.className = 'toast';
    item.textContent = message;
    toasts.append(item);
    setTimeout(() => item.remove(), 2200);
  }

  renderAvatarLabels();

  return {
    canvas,
    previewCanvas,
    getAvatar: () => avatar,
    setReticle,
    showTitle,
    showGame,
    setDayLabel,
    renderInventory,
    renderRecipes,
    setPrompt,
    setCraftOpen,
    setHelpOpen,
    setChestOpen,
    setFish,
    toast,
  };
}
