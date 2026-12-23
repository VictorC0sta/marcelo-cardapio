(function(){
  var STORAGE_KEY = 'menu-data';
  var LOGO_SRC = 'logo-transparent.png';
  var LOGO_LIGHT_SRC = 'logo-claro.png';

  var FORMATS = {
    status:   { label: 'Status / Story (9:16)', baseW: 360, baseH: 640, captureScale: 3 },
    feed:     { label: 'Feed (4:5)', baseW: 360, baseH: 450, captureScale: 3 },
    square:   { label: 'Quadrado (1:1)', baseW: 360, baseH: 360, captureScale: 3 },
    carousel: { label: 'Carrossel (2 imagens)', baseW: 360, baseH: 450, captureScale: 3 }
  };

  var THEMES = [
    { id: 'dourado', label: 'Dourado da Casa' },
    { id: 'papel', label: 'Papel Manteiga' },
    { id: 'cartaz', label: 'Cartaz' },
    { id: 'edicao-da-semana', label: 'Edição da Semana' },
    { id: 'bicolor', label: 'Faixa Bicolor' }
  ];

  var PRICE_UPDATES = {
    'Ensopado de Boi': { from: '20,00', to: '23,00' },
    'Ensopado de Porco': { from: '20,00', to: '23,00' },
    'Ensopado de Frango': { from: '20,00', to: '23,00' },
    'Bife ao Molho': { from: '20,00', to: '22,00' },
    'Mocofato': { from: '20,00', to: '22,00' },
    'Rabada': { from: '29,99', to: '35,00' },
    'Carneiro Cozido': { from: '27,00', to: '30,00' }
  };

  var state = {
    restaurantName: 'Marcelo Quentinhas',
    phone: '(75) 9 8817-7473',
    subtitle: '',
    dishes: [
      { id:'1', name:'Ensopado de Boi', price:'23,00' },
      { id:'2', name:'Ensopado de Porco', price:'23,00' },
      { id:'3', name:'Ensopado de Frango', price:'23,00' },
      { id:'4', name:'Bisteca de Porco', price:'20,00' },
      { id:'5', name:'Bife ao Molho', price:'22,00' },
      { id:'6', name:'Mocofato', price:'22,00' },
      { id:'7', name:'Sarapatel', price:'20,00' },
      { id:'9', name:'Fígado Frito', price:'20,00' },
      { id:'10', name:'Frango Frito', price:'20,00' },
      { id:'11', name:'Filé de Tilápia Frita', price:'20,00' },
      { id:'12', name:'Carne do Sol', price:'25,00' },
      { id:'13', name:'Carne de Sol de Porco', price:'25,00'},
      { id:'14', name:'Feijoada', price:'25,00' },
      { id:'15', name:'Charque Frita', price:'25,00' },
      { id:'16', name:'Rabada', price:'35,00' },
      { id:'17', name:'Carneiro Cozido', price:'30,00' },
      { id:'18', name:'Bife Acebolado', price:'22,00' },
    ],
    todayIds: ['1','2','3','4','5','6','7','9','10','11','12','13','14','15','16', '17', '18'],
    view: 'comanda',
    format: 'status',
    theme: 'dourado',
    carouselPart: 1,
    storageMessage: ''
  };
  var loaded = false;
  var lastBoardWidth = 0;

  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

  function weekdayDate(){
    var d = new Date();
    var s = d.toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function slug(){
    var d = new Date();
    return d.toISOString().slice(0,10);
  }

  function updateStorageMessage(){
    var message = document.getElementById('storage-message');
    if(!message) return;
    message.textContent = state.storageMessage;
    message.hidden = !state.storageMessage;
  }

  function save(){
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        restaurantName: state.restaurantName,
        phone: state.phone,
        subtitle: state.subtitle,
        dishes: state.dishes,
        todayIds: state.todayIds,
        format: state.format,
        theme: state.theme
      }));
      state.storageMessage = '';
    }catch(e){
      state.storageMessage = 'Não deu para salvar. Se fechar ou atualizar a página, as alterações podem desaparecer.';
      console.error('Erro ao salvar no armazenamento local', e);
    }
    updateStorageMessage();
  }

  async function load(){
    try{
      var storedValue = localStorage.getItem(STORAGE_KEY);
      if(!storedValue && window.storage && typeof window.storage.get === 'function'){
        var legacy = await window.storage.get(STORAGE_KEY, false);
        if(legacy && legacy.value){
          storedValue = legacy.value;
          try{
            localStorage.setItem(STORAGE_KEY, storedValue);
          }catch(migrationError){
            state.storageMessage = 'Cardápio carregado, mas não deu para guardar uma cópia neste navegador.';
            console.error('Erro ao migrar dados para o armazenamento local', migrationError);
          }
        }
      }
      if(storedValue){
        var data = JSON.parse(storedValue);
        if(data.restaurantName) state.restaurantName = data.restaurantName;
        if(typeof data.phone === 'string') state.phone = data.phone;
        if(typeof data.subtitle === 'string') state.subtitle = data.subtitle;
        if(Array.isArray(data.dishes)) state.dishes = data.dishes;
        if(Array.isArray(data.todayIds)) state.todayIds = data.todayIds;
        if(data.format && FORMATS[data.format]) state.format = data.format;
        if(data.theme && THEMES.some(function(theme){ return theme.id === data.theme; })) state.theme = data.theme;
      }
      var catalogChanged = false;
      var duplicateBisteca = state.dishes.some(function(dish){
        return dish.id === '8' && dish.name === 'Bisteca de Porco';
      });
      if(duplicateBisteca){
        state.dishes = state.dishes.filter(function(dish){
          return !(dish.id === '8' && dish.name === 'Bisteca de Porco');
        });
        state.todayIds = state.todayIds.filter(function(id){ return id !== '8'; });
        catalogChanged = true;
      }
      state.dishes.forEach(function(dish){
        var update = PRICE_UPDATES[dish.name];
        if(update && dish.price === update.from){
          dish.price = update.to;
          catalogChanged = true;
        }
      });
      if(catalogChanged) save();
    }catch(e){
      state.storageMessage = 'Não deu para carregar o cardápio salvo. Os pratos padrão estão aparecendo.';
      console.error('Erro ao carregar dados salvos', e);
    }
    loaded = true;
    render();
  }

  function esc(str){
    var d = document.createElement('div');
    d.textContent = str == null ? '' : str;
    return d.innerHTML;
  }

  function escAttr(str){
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderComanda(){
    var rows = state.dishes.map(function(d, index){
      var checked = state.todayIds.indexOf(d.id) > -1;
      return (
        '<div class="dish-row">' +
          '<input id="dish-toggle-' + index + '" type="checkbox" data-toggle="' + escAttr(d.id) + '" ' + (checked ? 'checked' : '') + ' />' +
          '<input type="text" class="dish-edit-name ' + (checked ? '' : 'off') + '" data-edit-name="' + escAttr(d.id) + '" aria-label="Nome do prato atual: ' + escAttr(d.name) + '" value="' + escAttr(d.name) + '" enterkeyhint="done" />' +
          '<label class="sr-only" for="dish-toggle-' + index + '">' + esc(d.name) + '</label>' +
          '<label class="sr-only" for="dish-price-' + index + '">Preço do prato: ' + esc(d.name) + '</label>' +
          '<span class="price-edit-wrap"><span aria-hidden="true">R$</span><input id="dish-price-' + index + '" type="text" class="dish-edit-price" data-edit-price="' + escAttr(d.id) + '" aria-label="Preço em reais para ' + escAttr(d.name) + '" value="' + escAttr(d.price) + '" inputmode="decimal" enterkeyhint="done" /></span>' +
          '<button class="del-btn" type="button" data-del="' + escAttr(d.id) + '" title="Remover prato" aria-label="Remover prato: ' + escAttr(d.name) + '">×</button>' +
        '</div>'
      );
    }).join('');

    if(!state.dishes.length){
      rows = '<div class="empty-note">Ainda não tem prato cadastrado. Adicione o primeiro aqui embaixo.</div>';
    }

    var count = state.dishes.filter(function(d){ return state.todayIds.indexOf(d.id) > -1; }).length;

    return (
      '<div class="comanda">' +
        '<div class="comanda-logo-wrap"><img class="comanda-logo" src="' + LOGO_SRC + '" alt="Logo Marcelo Quentinhas" width="96" height="96" /></div>' +
        '<p class="eyebrow">Cardápio de hoje</p>' +
        '<input type="text" class="name-input" id="restaurant-name" aria-label="Nome do restaurante" value="' + escAttr(state.restaurantName) + '" placeholder="Nome do restaurante" enterkeyhint="done" />' +
        '<label class="sr-only" for="restaurant-phone">Telefone do restaurante</label>' +
        '<input type="tel" class="detail-input" id="restaurant-phone" aria-label="Telefone do restaurante" value="' + escAttr(state.phone) + '" placeholder="Telefone para pedidos" inputmode="tel" autocomplete="tel" enterkeyhint="done" />' +
        '<label class="sr-only" for="day-subtitle">Observação ou subtítulo do dia</label>' +
        '<input type="text" class="detail-input" id="day-subtitle" aria-label="Observação ou subtítulo do dia, opcional" value="' + escAttr(state.subtitle) + '" placeholder="Observação do dia (opcional)" enterkeyhint="done" />' +
        '<p class="today-date">' + weekdayDate() + '</p>' +
        '<p class="storage-message" id="storage-message" role="alert" ' + (state.storageMessage ? '' : 'hidden') + '>' + esc(state.storageMessage) + '</p>' +
        '<div class="dish-heading"><p class="section-title">Pratos do dia</p><button class="btn btn-select-all" id="toggle-all" type="button">' + (count === state.dishes.length && count ? 'Desmarcar todos' : 'Marcar todos') + '</button></div>' +
        '<div id="dish-list">' + rows + '</div>' +
        '<form class="add-form" id="add-form">' +
          '<input type="text" class="f-name" name="name" aria-label="Nome do prato" placeholder="Nome do prato" enterkeyhint="next" required />' +
          '<input type="text" class="f-price" name="price" aria-label="Preço em reais" placeholder="Preço" inputmode="decimal" enterkeyhint="done" />' +
          '<button class="btn btn-add" type="submit" aria-label="Adicionar prato">+</button>' +
        '</form>' +
        '<button class="btn btn-primary" id="go-board" type="button" ' + (count ? '' : 'disabled') + '>' +
          (count ? 'Montar cardápio (' + count + ')' : 'Escolha pelo menos 1 prato') +
        '</button>' +
      '</div>'
    );
  }

  function cleanPrice(price){
    return String(price || '').trim().replace(/^R\$\s*/i, '');
  }

  function priceInCents(price){
    var normalized = cleanPrice(price).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
    var amount = Number(normalized);
    return Number.isFinite(amount) ? Math.round(amount * 100) : Number.MAX_SAFE_INTEGER;
  }

  function groupDishes(dishes){
    var groups = [];
    dishes.forEach(function(dish){
      var priceText = cleanPrice(dish.price);
      var hasPrice = priceText !== '';
      var cents = hasPrice ? priceInCents(priceText) : Number.MAX_SAFE_INTEGER;
      var key = hasPrice ? String(cents) : 'unpriced';
      var label = hasPrice ? 'R$ ' + priceText : 'Sem preço';
      var group = groups.find(function(entry){ return entry.key === key; });
      if(!group){
        group = { key: key, label: label, cents: cents, dishes: [] };
        groups.push(group);
      }
      group.dishes.push(dish);
    });
    return groups.sort(function(a,b){ return a.cents - b.cents; });
  }

  function estimateGroupWeight(group){
    return 1.6 + group.dishes.reduce(function(sum, dish){
      return sum + Math.max(1, Math.ceil(String(dish.name || '').length / 22));
    }, 0);
  }

  function splitGroupsBalanced(groups){
    if(groups.length === 1 && groups[0].dishes.length >= 6){
      var only = groups[0];
      var mid = Math.ceil(only.dishes.length / 2);
      return [
        [{ key: only.key, label: only.label, cents: only.cents, dishes: only.dishes.slice(0, mid) }],
        [{ key: only.key, label: only.label, cents: only.cents, dishes: only.dishes.slice(mid) }]
      ];
    }
    if(groups.length < 2) return [groups, []];
    var weights = groups.map(estimateGroupWeight);
    var total = weights.reduce(function(a,b){ return a + b; }, 0);
    var bestIndex = 1;
    var bestDiff = Infinity;
    var running = 0;
    for(var i = 0; i < groups.length - 1; i++){
      running += weights[i];
      var diff = Math.abs(running - (total - running));
      if(diff < bestDiff){
        bestDiff = diff;
        bestIndex = i + 1;
      }
    }
    return [groups.slice(0, bestIndex), groups.slice(bestIndex)];
  }

  function renderGroupSection(group){
    return '<section class="board-group">' +
      '<h2 class="group-title">' + esc(group.label) + '</h2>' +
      '<ul class="board-group-list">' + group.dishes.map(function(dish){
        return '<li class="board-item">' + esc(dish.name) + '</li>';
      }).join('') + '</ul>' +
    '</section>';
  }

  function renderGroups(dishes, className, twoCols){
    var groups = groupDishes(dishes);
    if(!groups.length) return '<p class="board-empty">Nenhum prato escolhido para hoje.</p>';
    if(twoCols){
      var cols = splitGroupsBalanced(groups);
      if(cols[1].length){
        return '<div class="' + className + '">' +
          cols.map(function(colGroups){
            return '<div class="board-col">' + colGroups.map(renderGroupSection).join('') + '</div>';
          }).join('') +
        '</div>';
      }
    }
    return '<div class="' + className + '">' + groups.map(renderGroupSection).join('') + '</div>';
  }

  function renderBoard(){
    var chosen = state.dishes.filter(function(d){ return state.todayIds.indexOf(d.id) > -1; });
    var boardLogoSrc = state.theme === 'edicao-da-semana' ? LOGO_LIGHT_SRC : LOGO_SRC;
    var hasCarousel = chosen.length >= 14;
    if(state.format === 'carousel' && !hasCarousel) state.format = 'status';
    var formatKey = state.format;
    var fmt = FORMATS[formatKey];
    var appWidth = document.getElementById('app').clientWidth || fmt.baseW + 28;
    var framePadding = appWidth < 340 ? 0 : 14;
    var previewWidth = Math.min(fmt.baseW, appWidth - framePadding * 2);
    var previewScale = previewWidth / fmt.baseW;
    var previewHeight = fmt.baseH * previewScale;
    var frameWidth = previewWidth + framePadding * 2;
    var frameHeight = previewHeight + framePadding * 2;
    var pageDishes = chosen;
    if(formatKey === 'carousel'){
      var sortedGroups = groupDishes(chosen);
      var groupSplit = splitGroupsBalanced(sortedGroups);
      var partGroups = state.carouselPart === 1 ? groupSplit[0] : groupSplit[1];
      pageDishes = partGroups.reduce(function(acc, g){ return acc.concat(g.dishes); }, []);
    }

    var formatBtns = Object.keys(FORMATS).filter(function(key){
      return key !== 'carousel' || hasCarousel;
    }).map(function(key){
      return '<button type="button" data-format="' + key + '" class="' + (formatKey === key ? 'active' : '') + '" aria-pressed="' + (formatKey === key ? 'true' : 'false') + '">' +
        FORMATS[key].label + '</button>';
    }).join('');
    var themeBtns = THEMES.map(function(theme){
      return '<button type="button" data-theme="' + theme.id + '" class="' + (state.theme === theme.id ? 'active' : '') + '" aria-pressed="' + (state.theme === theme.id ? 'true' : 'false') + '">' +
        theme.label + '</button>';
    }).join('');
    var partToggle = formatKey === 'carousel' ?
      '<div class="part-toggle" role="group" aria-label="Parte do carrossel">' +
        [1,2].map(function(part){
          return '<button type="button" data-part="' + part + '" aria-pressed="' + (state.carouselPart === part ? 'true' : 'false') + '">Parte ' + part + '</button>';
        }).join('') +
      '</div>' : '';
    var isDense = pageDishes.length >= 14 || (pageDishes.length >= 9 && formatKey !== 'status');
    var densityClass = isDense ? ' dense' : '';
    var printContent = renderGroups(chosen, 'print-price-groups', false);

    return (
      '<div class="board-wrap' + (state.animateSwitch ? ' is-switching' : '') + '">' +
        '<p class="storage-message" id="storage-message" role="alert" ' + (state.storageMessage ? '' : 'hidden') + '>' + esc(state.storageMessage) + '</p>' +
        '<div class="export-controls">' +
          '<div class="format-toggle" role="group" aria-label="Formato de exportação">' + formatBtns + '</div>' +
          '<div class="theme-toggle" role="group" aria-label="Tema do cardápio">' + themeBtns + '</div>' +
          partToggle +
        '</div>' +
        '<div class="board-frame" style="width:' + frameWidth + 'px;height:' + frameHeight + 'px;padding:' + framePadding + 'px;">' +
          '<div class="board-preview" style="width:' + fmt.baseW + 'px;height:' + fmt.baseH + 'px;transform:scale(' + previewScale + ');">' +
            '<div class="board ' + densityClass + '" id="board-capture" data-theme="' + escAttr(state.theme) + '" data-format="' + escAttr(formatKey) + '" style="width:' + fmt.baseW + 'px;height:' + fmt.baseH + 'px;">' +
              '<div class="board-inner" id="board-inner">' +
                '<header class="board-header">' +
                  '<p class="board-eyebrow"><span class="rule" aria-hidden="true"></span>cardápio do dia<span class="rule" aria-hidden="true"></span></p>' +
                  '<div class="board-logo-wrap"><img class="board-logo" src="' + boardLogoSrc + '" alt="Logo Marcelo Quentinhas" width="118" height="118" /></div>' +
                  '<p class="board-title">' + esc(state.restaurantName) + '</p>' +
                  '<p class="board-date">' + weekdayDate() + '</p>' +
                  (state.subtitle ? '<p class="board-subtitle">' + esc(state.subtitle) + '</p>' : '') +
                '</header>' +
                (formatKey === 'carousel' ? '<p class="board-page-label">Parte ' + state.carouselPart + ' de 2</p>' : '') +
                renderGroups(pageDishes, 'board-groups', isDense) +
                '<footer class="board-footer' + (state.phone ? '' : ' no-phone') + '"><span>Bom apetite</span>' +
                  (state.phone ? '<span class="board-phone">' + esc(state.phone) + '</span>' : '') +
                '</footer>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="board-actions" style="width:' + previewWidth + 'px;">' +
          '<button class="btn btn-back" id="back-btn" type="button">Voltar</button>' +
          '<button class="btn btn-copy" id="copy-btn" type="button">Copiar texto</button>' +
          '<button class="btn btn-print" id="print-btn" type="button">Imprimir / PDF (A4)</button>' +
          '<button class="btn btn-download" id="download-btn" type="button" aria-live="polite">Baixar imagem' + (formatKey === 'carousel' ? ' · Parte ' + state.carouselPart : '') + '</button>' +
        '</div>' +
        '<p class="action-status" id="action-status" role="status" aria-live="polite" aria-atomic="true"></p>' +
        '<section class="print-sheet" aria-label="Cardápio para impressão">' +
          '<header><h1>' + esc(state.restaurantName) + '</h1><p>Cardápio do dia · ' + weekdayDate() + '</p>' +
            (state.subtitle ? '<p>' + esc(state.subtitle) + '</p>' : '') +
          '</header>' + printContent +
          (state.phone ? '<footer>Pedidos: ' + esc(state.phone) + '</footer>' : '') +
        '</section>' +
      '</div>'
    );
  }

  function fitBoardContent(stage, inner){
    if(!stage || !inner) return;
    var count = stage.querySelectorAll('.board-item').length;
    var format = stage.getAttribute('data-format');
    var theme = stage.getAttribute('data-theme');
    var isStatus = format === 'status';
    var isBicolor = theme === 'bicolor';

    var safeTop = isStatus && !isBicolor ? 56 : 0;
    var safeBottom = isStatus ? 66 : 0;
    var available = stage.clientHeight - safeTop - safeBottom;

    var tiers = [
      { minCount: 0, maxCount: 3,   font: 18,   gap: 12, groupGap: 14, title: 26, logo: 108, bicolorLogo: 86, subtitle: 12,   groupTitle: 11 },
      { minCount: 0, maxCount: 8,   font: 16,   gap: 11, groupGap: 12, title: 25, logo: 100, bicolorLogo: 82, subtitle: 11,   groupTitle: 10 },
      { minCount: 9, maxCount: 13,  font: 14,   gap: 9,  groupGap: 10, title: 24, logo: 92,  bicolorLogo: 78, subtitle: 11,   groupTitle: 10 },
      { minCount: 14, maxCount: 999, font: 12.5, gap: 7,  groupGap: 8,  title: 22, logo: 84,  bicolorLogo: 72, subtitle: 10.5, groupTitle: 9.5 },
      { minCount: 14, maxCount: 999, font: 11.5, gap: 5,  groupGap: 6,  title: 20, logo: 74,  bicolorLogo: 66, subtitle: 10,   groupTitle: 9 },
      { minCount: 14, maxCount: 999, font: 10.5, gap: 4,  groupGap: 5,  title: 19, logo: 64,  bicolorLogo: 60, subtitle: 9.5,  groupTitle: 8.5 }
    ];

    var startIdx = tiers.findIndex(function(t){ return count >= t.minCount && count <= t.maxCount; });
    if(startIdx < 0) startIdx = 1;

    function applyTier(t){
      inner.style.setProperty('--item-font', t.font + 'px');
      inner.style.setProperty('--item-gap', t.gap + 'px');
      inner.style.setProperty('--group-gap', t.groupGap + 'px');
      inner.style.setProperty('--title-size', t.title + 'px');
      inner.style.setProperty('--logo-size', t.logo + 'px');
      inner.style.setProperty('--bicolor-logo-size', t.bicolorLogo + 'px');
      inner.style.setProperty('--subtitle-size', t.subtitle + 'px');
      inner.style.setProperty('--group-title-size', t.groupTitle + 'px');
    }

    inner.style.top = safeTop + 'px';
    inner.style.left = '0px';
    inner.style.right = 'auto';
    inner.style.transformOrigin = 'top left';
    inner.style.transform = 'none';
    inner.style.width = stage.clientWidth + 'px';
    inner.style.minHeight = '';

    for(var i = startIdx; i < tiers.length; i++){
      applyTier(tiers[i]);
      if(inner.scrollHeight <= available) break;
    }

    var contentHeight = inner.scrollHeight;
    if(contentHeight <= 0) return;

    var scale = Math.min(1, available / contentHeight);
    if(scale < 1){
      inner.style.width = (stage.clientWidth / scale) + 'px';
      contentHeight = inner.scrollHeight;
      scale = Math.min(1, available / contentHeight);
      inner.style.width = (stage.clientWidth / scale) + 'px';
      contentHeight = inner.scrollHeight;
      if(contentHeight * scale > available){
        scale = Math.min(1, available / contentHeight);
        inner.style.width = (stage.clientWidth / scale) + 'px';
      }
    }
    inner.style.minHeight = Math.ceil(available / scale) + 'px';
    inner.style.transform = scale < 1 ? 'scale(' + scale + ')' : 'none';
  }

  function render(){
    var app = document.getElementById('app');
    if(!loaded){ app.textContent = 'Carregando…'; return; }
    lastBoardWidth = state.view === 'board' ? app.clientWidth : 0;
    app.innerHTML = state.view === 'board' ? renderBoard() : renderComanda();
    state.animateSwitch = false;
    attachEvents();
    if(state.view === 'board'){
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          fitBoardContent(document.getElementById('board-capture'), document.getElementById('board-inner'));
        });
      });
    }
  }

  function setActionStatus(message){
    var status = document.getElementById('action-status');
    if(!status) return;
    status.textContent = message;
    status.classList.remove('is-visible');
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){ status.classList.add('is-visible'); });
    });
  }

  function menuText(){
    var lines = [state.restaurantName, 'Cardápio de hoje · ' + weekdayDate()];
    if(state.subtitle) lines.push(state.subtitle);
    groupDishes(state.dishes.filter(function(dish){
      return state.todayIds.indexOf(dish.id) > -1;
    })).forEach(function(group){
      lines.push('', group.label);
      group.dishes.forEach(function(dish){ lines.push('• ' + dish.name); });
    });
    if(state.phone) lines.push('', 'Pedidos: ' + state.phone);
    return lines.join('\n');
  }

  async function copyMenuText(){
    var text = menuText();
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        await navigator.clipboard.writeText(text);
      }else{
        throw new Error('A cópia direta não está disponível neste navegador.');
      }
      setActionStatus('Texto do cardápio copiado.');
    }catch(clipboardError){
      try{
        var textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.left = '-10000px';
        document.body.appendChild(textarea);
        textarea.select();
        var copied = document.execCommand('copy');
        textarea.remove();
        if(copied){
          setActionStatus('Texto do cardápio copiado.');
        }else{
          setActionStatus('Não foi possível copiar o texto. Selecione e copie manualmente.');
        }
      }catch(fallbackError){
        setActionStatus('Não foi possível copiar o texto. Selecione e copie manualmente.');
        console.error('Erro ao copiar texto do cardápio', fallbackError || clipboardError);
      }
    }
  }

  function downloadBoardImage(button){
    var preview = document.getElementById('board-capture');
    var formatKey = state.format;
    var fmt = FORMATS[formatKey];
    var part = state.carouselPart;
    var clone = preview.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelector('.board-inner').removeAttribute('id');
    clone.style.width = fmt.baseW + 'px';
    clone.style.height = fmt.baseH + 'px';
    clone.style.transform = 'none';

    var staging = document.createElement('div');
    staging.className = 'capture-staging';
    staging.style.width = fmt.baseW + 'px';
    staging.style.height = fmt.baseH + 'px';
    staging.appendChild(clone);
    document.body.appendChild(staging);

    var original = button.textContent;
    button.textContent = 'Gerando…';
    button.disabled = true;
    (async function(){
      try{
        await document.fonts.ready;
        fitBoardContent(clone, clone.querySelector('.board-inner'));
        var images = Array.from(clone.querySelectorAll('img'));
        await Promise.all(images.map(function(image){
          if(image.complete){
            if(image.naturalWidth === 0) throw new Error('A imagem do logo não foi carregada.');
            return Promise.resolve();
          }
          return new Promise(function(resolve, reject){
            image.addEventListener('load', resolve, { once: true });
            image.addEventListener('error', function(){ reject(new Error('A imagem do logo não foi carregada.')); }, { once: true });
          });
        }));
        var canvas = await html2canvas(clone, {
          backgroundColor: null,
          scale: fmt.captureScale,
          width: fmt.baseW,
          height: fmt.baseH,
          windowWidth: fmt.baseW,
          windowHeight: fmt.baseH
        });
        var link = document.createElement('a');
        link.download = 'cardapio-' + formatKey + (formatKey === 'carousel' ? '-parte-' + part : '') + '-' + slug() + '.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        setActionStatus('Imagem gerada em ' + (fmt.baseW * fmt.captureScale) + ' × ' + (fmt.baseH * fmt.captureScale) + ' px.');
      }catch(err){
        console.error('Erro ao gerar imagem do cardápio', err);
        setActionStatus('Não deu para gerar a imagem. Verifique a conexão e tente novamente.');
      }finally{
        staging.remove();
        button.textContent = original;
        button.disabled = false;
      }
    })();
  }

  function attachEvents(){
    if(state.view === 'comanda'){
      var nameInput = document.getElementById('restaurant-name');
      nameInput.addEventListener('change', function(){
        state.restaurantName = nameInput.value.trim() || 'Restaurante';
        save();
      });
      document.getElementById('restaurant-phone').addEventListener('change', function(event){
        state.phone = event.target.value.trim();
        save();
      });
      document.getElementById('day-subtitle').addEventListener('change', function(event){
        state.subtitle = event.target.value.trim();
        save();
      });

      document.querySelectorAll('[data-edit-name]').forEach(function(input){
        input.addEventListener('change', function(){
          var dish = state.dishes.find(function(entry){ return entry.id === input.getAttribute('data-edit-name'); });
          var name = input.value.trim();
          if(!dish || !name){
            if(dish) input.value = dish.name;
            return;
          }
          dish.name = name;
          input.value = name;
          input.setAttribute('aria-label', 'Nome do prato atual: ' + name);
          var row = input.closest('.dish-row');
          if(row){
            var checkbox = row.querySelector('[data-toggle]');
            var priceInput = row.querySelector('[data-edit-price]');
            var delBtn = row.querySelector('[data-del]');
            if(checkbox){
              var cbLabel = row.querySelector('label[for="' + checkbox.id + '"]');
              if(cbLabel) cbLabel.textContent = name;
            }
            if(priceInput){
              priceInput.setAttribute('aria-label', 'Preço em reais para ' + name);
              var priceLabel = row.querySelector('label[for="' + priceInput.id + '"]');
              if(priceLabel) priceLabel.textContent = 'Preço do prato: ' + name;
            }
            if(delBtn) delBtn.setAttribute('aria-label', 'Remover prato: ' + name);
          }
          save();
        });
      });
      document.querySelectorAll('[data-edit-price]').forEach(function(input){
        input.addEventListener('change', function(){
          var dish = state.dishes.find(function(entry){ return entry.id === input.getAttribute('data-edit-price'); });
          if(!dish) return;
          dish.price = input.value.trim();
          input.value = dish.price;
          save();
        });
      });

      document.querySelectorAll('[data-toggle]').forEach(function(cb){
        cb.addEventListener('change', function(){
          var id = cb.getAttribute('data-toggle');
          var idx = state.todayIds.indexOf(id);
          if(idx > -1) state.todayIds.splice(idx,1);
          else state.todayIds.push(id);
          save();
          render();
        });
      });
      document.getElementById('toggle-all').addEventListener('click', function(){
        var allSelected = state.dishes.length > 0 && state.dishes.every(function(dish){
          return state.todayIds.indexOf(dish.id) > -1;
        });
        state.todayIds = allSelected ? [] : state.dishes.map(function(dish){ return dish.id; });
        save();
        render();
      });

      document.querySelectorAll('[data-del]').forEach(function(btn){
        btn.addEventListener('click', function(){
          var id = btn.getAttribute('data-del');
          state.dishes = state.dishes.filter(function(d){ return d.id !== id; });
          state.todayIds = state.todayIds.filter(function(x){ return x !== id; });
          save();
          render();
        });
      });

      document.getElementById('add-form').addEventListener('submit', function(e){
        e.preventDefault();
        var name = e.target.elements.name.value.trim();
        var price = e.target.elements.price.value.trim();
        if(!name) return;
        var id = uid();
        state.dishes.push({ id: id, name: name, price: price });
        state.todayIds.push(id);
        save();
        render();
      });

      var goBtn = document.getElementById('go-board');
      if(goBtn){
        goBtn.addEventListener('click', function(){
          state.view = 'board';
          render();
        });
      }
    } else {
      document.getElementById('back-btn').addEventListener('click', function(){
        state.view = 'comanda';
        render();
      });

      document.querySelectorAll('[data-format]').forEach(function(btn){
        btn.addEventListener('click', function(){
          state.format = btn.getAttribute('data-format');
          state.carouselPart = 1;
          state.animateSwitch = true;
          save();
          render();
        });
      });

      document.querySelectorAll('button[data-theme]').forEach(function(btn){
        btn.addEventListener('click', function(){
          state.theme = btn.getAttribute('data-theme');
          state.animateSwitch = true;
          save();
          render();
        });
      });
      document.querySelectorAll('[data-part]').forEach(function(btn){
        btn.addEventListener('click', function(){
          state.carouselPart = Number(btn.getAttribute('data-part'));
          state.animateSwitch = true;
          render();
        });
      });
      document.getElementById('copy-btn').addEventListener('click', copyMenuText);
      document.getElementById('print-btn').addEventListener('click', function(){ window.print(); });
      document.getElementById('download-btn').addEventListener('click', function(){
        downloadBoardImage(this);
      });
    }
  }

  load();
  window.addEventListener('resize', function(){
    var app = document.getElementById('app');
    if(loaded && state.view === 'board' && app && app.clientWidth !== lastBoardWidth){
      render();
    }
  });
})();
