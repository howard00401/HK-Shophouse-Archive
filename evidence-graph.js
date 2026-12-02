(() => {
  const panel = document.querySelector('.evidence-panel[aria-labelledby="evidence-title"]');
  const scroll = panel.querySelector('#evidence-scroll');
  const diagram = panel.querySelector('.evidence-diagram');
  const columns = panel.querySelector('.evidence-columns');
  const svg = diagram.querySelector('svg');
  const detail = panel.querySelector('#evidence-detail');
  const viewButtons = [...panel.querySelectorAll('[data-view]')];
  const periodNames = {
    'before-1903': 'Before 1903',
    '1903-1935': '1903–1935',
    '1935-1941': '1935–1941',
    '1945-1960s': '1945–1960s',
  };
  const enclosureNames = {open: 'Open', mixed: 'Partly glazed', glazed: 'Glazed'};
  const svgNamespace = 'http://www.w3.org/2000/svg';

  function element(tag, label, className) {
    const item = document.createElement(tag);
    if (label) item.textContent = label;
    if (className) item.className = className;
    return item;
  }

  function button(label, onClick, className) {
    const item = element('button', label, className);
    item.type = 'button';
    if (onClick) item.addEventListener('click', onClick);
    return item;
  }

  function initialize({counts, photos}) {
    const byId = new Map(photos.map(photo => [photo.id, photo]));
    const nodes = new Map();
    let view = 'overview';
    let selected = '1945-1960s';
    let lastOverview = selected;
    let links = [];
    const countLabel = n => n === 1 ? '1 photograph' : n + ' photographs';

    function overview() {
      const periodNodes = Object.entries(periodNames).map(([id, label]) => ({
        id, label, kind: 'period', extra: countLabel(photos.filter(photo => photo.period === id).length),
      }));
      const enclosureNodes = Object.entries(enclosureNames).map(([id, label]) => ({
        id, label, kind: 'value', extra: countLabel(photos.filter(photo => photo.enclosure === id).length),
      }));
      return {
        groups: [
          ['Estimated construction period', periodNodes],
          ['Balcony enclosure in the photograph', enclosureNodes],
        ],
        links: counts.map(row => ({from: row.period, to: row.value, n: row.n})),
      };
    }

    function trace(photo) {
      const features = [{
        id: 'enclosure', label: enclosureNames[photo.enclosure], kind: 'value',
        summary: 'The enclosure describes the selected façade as it appears in this photograph.',
      }];
      if (photo.curvature === 'yes') {
        features.push({id: 'curve', label: 'Curved edge', kind: 'value',
          summary: 'A curved edge is visible on the selected façade or balcony.'});
      }
      if (photo.support === 'columns') {
        features.push({id: 'columns', label: 'Visible columns', kind: 'value',
          summary: 'The photograph shows columns aligned with the projecting upper level.'});
      }
      const context = [
        {id: 'place', label: photo.shortPlace || photo.place, kind: 'photo',
          summary: 'Recorded location: ' + photo.place + '. Location precision: ' + photo.precision + '.'},
        {id: 'period', label: periodNames[photo.period], kind: 'period',
          summary: photo.year ? 'Documented construction year: ' + photo.year + '.' : 'Estimated construction period assigned in the study.'},
      ];
      if (photo.id === 'R25') {
        context.push({id: 'law', label: 'Buildings Ordinance, 1955', kind: 'context',
          summary: 'The 1954 photograph predates the ordinance. It already shows both open and glazed balcony sections.'});
      }
      return {
        groups: [
          ['Observed features', features],
          ['Photograph', [{id: 'photo', label: photo.displayDate, kind: 'photo', extra: photo.archiveId}]],
          ['Place, period and law', context],
        ],
        links: [
          ...features.map(item => ({from: item.id, to: 'photo'})),
          ...context.map(item => ({from: 'photo', to: item.id, contextual: item.id === 'law'})),
        ],
      };
    }

    function drawEdges() {
      const bounds = diagram.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      svg.setAttribute('viewBox', '0 0 ' + bounds.width + ' ' + bounds.height);
      const rects = new Map([...nodes].map(([id, node]) => [id, node.control.getBoundingClientRect()]));
      svg.replaceChildren(...links.map(({from, to, contextual, n}) => {
        const a = rects.get(from);
        const b = rects.get(to);
        const x1 = a.right - bounds.left;
        const x2 = b.left - bounds.left;
        const y1 = a.top + a.height / 2 - bounds.top;
        const y2 = b.top + b.height / 2 - bounds.top;
        const middle = (x1 + x2) / 2;
        const path = document.createElementNS(svgNamespace, 'path');
        path.setAttribute('d', `M ${x1} ${y1} C ${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`);
        path.classList.add('evidence-edge');
        path.classList.toggle('is-active', selected === from || selected === to);
        path.classList.toggle('is-context', Boolean(contextual));
        if (n) path.style.strokeWidth = String(1 + Math.sqrt(n));
        return path;
      }));
    }

    function showDetails() {
      const item = nodes.get(selected);
      detail.replaceChildren(element('h3', item.label));
      if (view === 'overview') {
        const isPeriod = item.kind === 'period';
        const matching = photos.filter(photo => photo[isPeriod ? 'period' : 'enclosure'] === selected);
        const breakdown = Object.entries(isPeriod ? enclosureNames : periodNames)
          .map(([key, label]) => label + ' ' + matching.filter(photo => photo[isPeriod ? 'enclosure' : 'period'] === key).length);
        detail.append(element('p', countLabel(matching.length) + ' · ' + breakdown.join(' · ')));
        detail.append(element('h4', 'Explore the supporting photographs'));
        const list = element('div', '', 'evidence-photo-list');
        for (const photo of matching) {
          const control = button(photo.archiveId, () => switchView(photo.id));
          control.setAttribute('aria-label', 'Trace ' + photo.archiveId + ', ' + photo.place + ', ' + photo.displayDate);
          list.append(control);
        }
        detail.append(list);
        return;
      }

      const photo = byId.get(view);
      if (item.summary) detail.append(element('p', item.summary));
      const record = element('div', '', 'evidence-record');
      const image = element('img');
      image.src = photo.thumbnail;
      image.alt = photo.place + ' · ' + photo.displayDate;
      const text = element('div');
      const facts = element('dl');
      for (const [key, value] of [
        ['Photographed', photo.displayDate],
        ['Place', photo.place],
        ['Construction', photo.year ? photo.year + ' (documented)' : periodNames[photo.period] + ' (estimated)'],
        ['Collection', photo.provider],
      ]) {
        facts.append(element('dt', key), element('dd', value));
      }
      const actions = element('div', '', 'evidence-photo-list');
      const openRecord = button('Open archive record ↗');
      openRecord.dataset.record = photo.archiveId;
      actions.append(openRecord, button('Back to period comparison', () => switchView('overview')));
      text.append(facts, element('p', photo.note), actions);
      record.append(image, text);
      detail.append(record);
    }

    function selectNode(id) {
      selected = id;
      if (view === 'overview') lastOverview = id;
      for (const [key, node] of nodes) {
        node.control.setAttribute('aria-pressed', String(key === id));
      }
      drawEdges();
      showDetails();
    }

    function render() {
      const graph = view === 'overview' ? overview() : trace(byId.get(view));
      links = graph.links;
      nodes.clear();
      columns.style.setProperty('--evidence-columns', graph.groups.length);
      columns.replaceChildren(...graph.groups.map(([label, items]) => {
        const column = element('div', '', 'evidence-column');
        const list = element('div', '', 'evidence-node-list');
        for (const item of items) {
          const control = button('', () => selectNode(item.id), 'evidence-node');
          control.dataset.kind = item.kind;
          const mark = element('span', '', 'evidence-mark');
          mark.setAttribute('aria-hidden', 'true');
          control.append(mark, element('span', item.label));
          if (item.extra) control.append(element('small', item.extra));
          nodes.set(item.id, {...item, control});
          list.append(control);
        }
        column.append(element('h3', label), list);
        return column;
      }));
      for (const control of viewButtons) {
        control.setAttribute('aria-pressed', String(control.dataset.view === view));
      }
      selectNode(selected);
    }

    function switchView(next) {
      view = next;
      selected = view === 'overview' ? lastOverview : 'photo';
      render();
      nodes.get(selected).control.focus();
    }

    viewButtons.forEach(control => control.addEventListener('click', () => switchView(control.dataset.view)));
    scroll.hidden = false;
    render();
    new ResizeObserver(drawEdges).observe(diagram);
  }

  fetch('assets/evidence-graph.json')
    .then(response => {
      if (!response.ok) throw new Error('Evidence graph unavailable');
      return response.json();
    })
    .then(initialize)
    .catch(() => {
      viewButtons.forEach(control => { control.disabled = true; });
      detail.textContent = 'The evidence graph could not load. Please refresh the page to try again.';
    });
})();
