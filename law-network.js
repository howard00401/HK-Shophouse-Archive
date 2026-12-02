(async () => {
  const panel = document.querySelector('.law-network');
  const picker = panel.querySelector('#law-network-topic');
  const mode = panel.querySelector('#law-network-mode');
  const pickerLabel = panel.querySelector('#law-network-picker-label');
  const reset = panel.querySelector('#law-network-reset');
  const moves = new Map();
  const count = panel.querySelector('#law-network-count');
  const scroll = panel.querySelector('.law-network-scroll');
  const diagram = scroll.querySelector('.evidence-diagram');
  const columns = diagram.querySelector('.evidence-columns');
  const svg = diagram.querySelector('svg');
  const detail = panel.querySelector('.law-network-detail');
  const marks = new Map();
  const svgNS = 'http://www.w3.org/2000/svg';
  let selected;
  let visibleEdges = [];
  const item = (tag, content, css) => {
    const element = document.createElement(tag);
    if (content) element.textContent = content;
    if (css) element.className = css;
    return element;
  };

  try {
    const response = await fetch('assets/law-metadata-graph.json?v=interactive-graph');
    if (!response.ok) throw new Error('Could not load case-study data');
    const {nodes, edges, comparisons} = await response.json();
    const byId = new Map(nodes.map(node => [node.id, node]));
    const topics = nodes.filter(node => node.kind === 'topic')
      .sort((a, b) => a.name.localeCompare(b.name));
    const countLabel = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

    function draw() {
      const bounds = diagram.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      svg.setAttribute('viewBox', '0 0 ' + bounds.width + ' ' + bounds.height);
      const links = visibleEdges.map(edge => {
        const left = marks.get(edge.source).getBoundingClientRect();
        const right = marks.get(edge.target).getBoundingClientRect();
        const x1 = left.right - bounds.left;
        const x2 = right.left - bounds.left;
        const y1 = left.top + left.height / 2 - bounds.top;
        const y2 = right.top + right.height / 2 - bounds.top;
        const mid = (x1 + x2) / 2;
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', ['M', x1, y1, 'C', mid, y1, mid, y2, x2, y2].join(' '));
        path.setAttribute('class', 'evidence-edge' + (selected === edge.source || selected === edge.target ? ' is-active' : ''));
        return path;
      });
      svg.replaceChildren(...links);
    }

    function selectNode(id) {
      selected = id;
      for (const [key, mark] of marks) mark.setAttribute('aria-pressed', String(key === id));
      const node = byId.get(id);
      const comparison = mode.value === 'comparisons' ? comparisons.find(entry => entry.law === picker.value) : null;
      detail.replaceChildren(item('h3', node.name));
      if (node.date) detail.append(item('p', node.date + (node.place ? ' · ' + node.place : '')));
      if (node.text) detail.append(item('p', node.text));
      if (comparison) {
        const record = comparison.records.find(entry => entry.case === id);
        if (record) detail.append(item('p', record.period + ' · ' + record.evidence), item('p', record.pages));
        detail.append(item('h4', comparison.question), item('p', comparison.finding));
      }
      if (node.kind === 'topic') {
        detail.append(item('p', 'Select a law to read its scope or a building to see the book evidence behind its connection.'));
      }
      const records = visibleEdges.filter(edge => edge.text && (edge.source === id || edge.target === id));
      if (records.length) {
        const list = item('ul', '', 'law-network-sources');
        for (const record of records) {
          const row = item('li');
          const other = byId.get(record.source === id ? record.target : record.source);
          row.append(item('strong', other.name), item('span', record.text),
            item('small', 'Book pp. ' + record.pages + ' · ' + record.basis));
          list.append(row);
        }
        detail.append(list);
      }
      draw();
    }

    function showTopic() {
      const topic = byId.get(picker.value);
      const lawLinks = edges.filter(edge => edge.target === topic.id);
      const topicLinks = edges.filter(edge => edge.source === topic.id);
      const features = topicLinks.map(edge => edge.target);
      const caseLinks = edges.filter(edge => features.includes(edge.source));
      const cases = [...new Set(caseLinks.map(edge => edge.target))].sort();
      visibleEdges = [...lawLinks, ...topicLinks, ...caseLinks];
      const groups = [
        ['Laws', lawLinks.map(edge => edge.source), 'context'],
        ['Topic', [topic.id], 'period'],
        ['Recorded features', features, 'value'],
        ['Building cases', cases, 'photo'],
      ];
      render(groups, topic.id, countLabel(lawLinks.length, 'law') + ' · ' + countLabel(cases.length, 'case'));
      if (!cases.length) detail.append(item('p', 'The case notes do not provide a matching observation for this topic.'));
    }

    function showComparison() {
      const comparison = comparisons.find(entry => entry.law === picker.value);
      const periods = [['Before', 'Before'], ['After', 'After'], ['Unclear', 'Date unclear']];
      visibleEdges = comparison.records.map(record => ({source:comparison.law,target:record.case}));
      const groups = [['Regulation', [comparison.law], 'context'], ...periods.map(([key, label]) =>
        [label, comparison.records.filter(record => record.period === key).map(record => record.case), 'photo'])];
      render(groups, comparison.law, countLabel(comparison.records.length, 'comparison record'));
    }

    function move(id, dx, dy) {
      const control = marks.get(id);
      const old = moves.get(id) || {x:0,y:0};
      const boundary = diagram.getBoundingClientRect();
      const box = control.getBoundingClientRect();
      const x = Math.max(boundary.left - box.left, Math.min(dx, boundary.right - box.right)) + old.x;
      const y = Math.max(boundary.top - box.top, Math.min(dy, boundary.bottom - box.bottom)) + old.y;
      moves.set(id, {x,y});
      control.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      draw();
    }

    function addInteraction(control, id) {
      let pointer, x, y, moved = false;
      control.addEventListener('pointerdown', event => {
        if (event.button !== 0 || pointer !== undefined) return;
        pointer = event.pointerId;
        x = event.clientX;
        y = event.clientY;
        moved = false;
        control.setPointerCapture(pointer);
      });
      control.addEventListener('pointermove', event => {
        if (event.pointerId !== pointer) return;
        if (!moved && Math.hypot(event.clientX - x, event.clientY - y) < 5) return;
        moved = true;
        control.classList.add('is-dragging');
        move(id, event.clientX - x, event.clientY - y);
        x = event.clientX;
        y = event.clientY;
      });
      control.addEventListener('lostpointercapture', () => {
        pointer = undefined;
        control.classList.remove('is-dragging');
      });
      control.addEventListener('click', event => {
        if (!moved || event.detail === 0) selectNode(id);
        moved = false;
      });
      control.addEventListener('keydown', event => {
        const step = {ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[event.key];
        if (!step) return;
        event.preventDefault();
        move(id, ...step);
      });
    }

    function render(groups, initial, summary) {
      marks.clear();
      moves.clear();
      columns.style.setProperty('--evidence-columns', groups.length);
      columns.replaceChildren(...groups.map(([label, ids, kind]) => {
        const column = item('div', '', 'evidence-column');
        const list = item('div', '', 'evidence-node-list');
        column.append(item('h3', label), list);
        if (!ids.length) list.append(item('p', 'No displayed cases', 'law-network-empty'));
        for (const id of ids) {
          const node = byId.get(id);
          const control = item('button', '', 'evidence-node');
          control.type = 'button';
          control.dataset.kind = kind;
          const marker = item('span', '', 'evidence-mark');
          marker.setAttribute('aria-hidden', 'true');
          control.append(marker);
          if (node.kind === 'law') {
            control.append(item('strong', node.date), item('small', node.name.split(' (')[0]));
            control.setAttribute('aria-label', node.date + ' · ' + node.name);
          } else {
            control.append(item('span', node.name));
          }
          addInteraction(control, id);
          marks.set(id, control);
          list.append(control);
        }
        return column;
      }));
      count.textContent = summary;
      scroll.hidden = false;
      selectNode(initial);
    }

    function populatePicker() {
      const isComparison = mode.value === 'comparisons';
      pickerLabel.textContent = isComparison ? 'Research question' : 'Explore a topic';
      const options = isComparison
        ? comparisons.map(entry => ({id:entry.law,name:entry.name}))
        : topics;
      picker.replaceChildren(...options.map(entry => {
        const option = item('option', entry.name);
        option.value = entry.id;
        return option;
      }));
      picker.value = isComparison ? comparisons[0].law : 'topic:construction';
      updateView();
    }

    function updateView() {
      if (mode.value === 'comparisons') showComparison();
      else showTopic();
    }

    mode.disabled = picker.disabled = reset.disabled = false;
    mode.addEventListener('change', populatePicker);
    picker.addEventListener('change', updateView);
    reset.addEventListener('click', () => {
      moves.clear();
      for (const control of marks.values()) control.style.transform = '';
      draw();
    });
    new ResizeObserver(draw).observe(diagram);
    populatePicker();
  } catch (error) {
    detail.replaceChildren(item('p', 'The case-study graph could not load. Reload the page to try again.'));
  }
})();
