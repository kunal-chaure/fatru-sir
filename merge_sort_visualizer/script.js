(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const elements = {
    arrayForm: $('arrayForm'), arrayInput: $('arrayInput'), inputError: $('inputError'),
    randomBtn: $('randomBtn'), arraySize: $('arraySize'), speedRange: $('speedRange'), speedLabel: $('speedLabel'),
    startBtn: $('startBtn'), pauseBtn: $('pauseBtn'), resumeBtn: $('resumeBtn'), resetBtn: $('resetBtn'),
    prevBtn: $('prevBtn'), nextBtn: $('nextBtn'), statusText: $('statusText'), statusPill: $('statusPill'),
    phaseBadge: $('phaseBadge'), progressText: $('progressText'), progressPercent: $('progressPercent'),
    progressFill: $('progressFill'), rangeLabel: $('rangeLabel'), bars: $('bars'), activityIcon: $('activityIcon'),
    activityText: $('activityText'), comparisonHint: $('comparisonHint'), leftCandidate: $('leftCandidate'),
    rightCandidate: $('rightCandidate'), comparisonCount: $('comparisonCount'), mergeCount: $('mergeCount'),
    currentStep: $('currentStep'), arrayStatus: $('arrayStatus'), pseudoCode: $('pseudoCode')
  };

  const state = {
    original: [38, 12, 27, 43, 9, 31, 18, 25],
    trace: [],
    stepIndex: 0,
    timer: null,
    playing: false,
    delay: 560
  };

  const speedSettings = {
    1: { label: 'Slow', delay: 1250 },
    2: { label: 'Relaxed', delay: 850 },
    3: { label: 'Medium', delay: 560 },
    4: { label: 'Fast', delay: 300 },
    5: { label: 'Very fast', delay: 140 }
  };

  function copyArray(values) {
    return values.slice();
  }

  function buildTrace(input) {
    const working = copyArray(input);
    const events = [];
    let comparisons = 0;
    let merges = 0;
    const completedRuns = [];

    function record(type, details = {}) {
      events.push({
        type,
        array: copyArray(working),
        comparisons,
        merges,
        completedRuns: completedRuns.map((run) => ({ ...run })),
        ...details
      });
    }

    record('ready', {
      stage: 'READY', line: 1,
      message: 'The original array is ready. Start the animation to begin dividing it into smaller parts.',
      icon: '✦'
    });

    function mergeSort(left, right) {
      if (left >= right) {
        record('base', {
          stage: 'DIVIDE', line: 2, low: left, high: right,
          message: `Index ${left} contains only one element (${working[left]}). A single-element segment is already sorted.`,
          icon: '●'
        });
        return;
      }

      const mid = Math.floor((left + right) / 2);
      record('divide', {
        stage: 'DIVIDE', line: 3, low: left, high: right, mid,
        message: `Divide the segment at index ${mid}: [${working.slice(left, mid + 1).join(', ')}] and [${working.slice(mid + 1, right + 1).join(', ')}].`,
        icon: '↘'
      });

      record('leftCall', {
        stage: 'DIVIDE', line: 4, low: left, high: mid,
        message: `Now sort the left half, from index ${left} to ${mid}.`, icon: '↙'
      });
      mergeSort(left, mid);

      record('rightCall', {
        stage: 'DIVIDE', line: 5, low: mid + 1, high: right,
        message: `The left half is handled. Now sort the right half, from index ${mid + 1} to ${right}.`, icon: '↘'
      });
      mergeSort(mid + 1, right);

      merge(left, mid, right);
    }

    function merge(left, mid, right) {
      const leftValues = working.slice(left, mid + 1);
      const rightValues = working.slice(mid + 1, right + 1);
      const leftSources = Array.from({ length: leftValues.length }, (_, index) => left + index);
      const rightSources = Array.from({ length: rightValues.length }, (_, index) => mid + 1 + index);
      let i = 0;
      let j = 0;
      let k = left;

      merges += 1;
      record('mergeStart', {
        stage: 'MERGE', line: 7, low: left, high: right, mid,
        message: `Merge the two sorted parts: [${leftValues.join(', ')}] and [${rightValues.join(', ')}].`,
        icon: '⇄'
      });

      while (i < leftValues.length && j < rightValues.length) {
        comparisons += 1;
        const chooseLeft = leftValues[i] <= rightValues[j];
        record('compare', {
          stage: 'COMPARE', line: 10, low: left, high: right, mid,
          leftValue: leftValues[i], rightValue: rightValues[j],
          leftSource: leftSources[i], rightSource: rightSources[j],
          chosen: chooseLeft ? 'left' : 'right', target: k,
          message: `Compare ${leftValues[i]} (left) with ${rightValues[j]} (right). ${chooseLeft ? `${leftValues[i]} is smaller or equal, so choose the left value.` : `${rightValues[j]} is smaller, so choose the right value.`}`,
          icon: '⚖'
        });

        const value = chooseLeft ? leftValues[i] : rightValues[j];
        const source = chooseLeft ? leftSources[i] : rightSources[j];
        const side = chooseLeft ? 'left' : 'right';
        working[k] = value;
        record('write', {
          stage: 'WRITE', line: 11, low: left, high: right, mid,
          value, source, side, target: k,
          message: `Place ${value} at index ${k} in the merged segment.`,
          icon: '↓'
        });
        if (chooseLeft) i += 1;
        else j += 1;
        k += 1;
      }

      while (i < leftValues.length) {
        const value = leftValues[i];
        const source = leftSources[i];
        working[k] = value;
        record('append', {
          stage: 'APPEND', line: 12, low: left, high: right, mid,
          value, source, side: 'left', target: k,
          message: `The right part has no values left. Append the remaining left value ${value} at index ${k}.`,
          icon: '＋'
        });
        i += 1;
        k += 1;
      }

      while (j < rightValues.length) {
        const value = rightValues[j];
        const source = rightSources[j];
        working[k] = value;
        record('append', {
          stage: 'APPEND', line: 12, low: left, high: right, mid,
          value, source, side: 'right', target: k,
          message: `The left part has no values left. Append the remaining right value ${value} at index ${k}.`,
          icon: '＋'
        });
        j += 1;
        k += 1;
      }

      completedRuns.push({ low: left, high: right });
      record('mergeComplete', {
        stage: 'MERGED', line: 13, low: left, high: right, mid,
        message: `The segment from index ${left} to ${right} is now sorted: [${working.slice(left, right + 1).join(', ')}].`,
        icon: '✓'
      });
    }

    if (working.length > 0) {
      mergeSort(0, working.length - 1);
    }

    record('complete', {
      stage: 'COMPLETE', line: 13, low: 0, high: working.length - 1,
      message: `Sorting complete! The full array is now in ascending order: [${working.join(', ')}].`,
      icon: '✓'
    });

    return events;
  }

  function setStatus(text, mode = 'ready') {
    elements.statusText.textContent = text;
    const dot = elements.statusPill.querySelector('i');
    const colors = {
      ready: { color: 'var(--accent)', background: 'rgba(107,228,197,.07)', border: 'rgba(107,228,197,.2)' },
      playing: { color: 'var(--accent-2)', background: 'rgba(91,182,255,.08)', border: 'rgba(91,182,255,.22)' },
      paused: { color: 'var(--yellow)', background: 'rgba(255,207,112,.07)', border: 'rgba(255,207,112,.2)' },
      done: { color: 'var(--green)', background: 'rgba(105,226,173,.07)', border: 'rgba(105,226,173,.2)' }
    };
    const selected = colors[mode] || colors.ready;
    elements.statusPill.style.color = selected.color;
    elements.statusPill.style.background = selected.background;
    elements.statusPill.style.borderColor = selected.border;
    dot.style.background = selected.color;
    dot.style.boxShadow = `0 0 8px ${selected.color}`;
  }

  function stopPlayback() {
    if (state.timer !== null) {
      window.clearInterval(state.timer);
      state.timer = null;
    }
    state.playing = false;
  }

  function updateButtons() {
    const atStart = state.stepIndex <= 0;
    const atEnd = state.stepIndex >= state.trace.length - 1;
    elements.startBtn.disabled = state.playing;
    elements.pauseBtn.disabled = !state.playing;
    elements.resumeBtn.disabled = state.playing || atEnd || state.trace.length === 0;
    elements.resetBtn.disabled = state.trace.length === 0 || atStart && !state.playing;
    elements.prevBtn.disabled = state.playing || atStart;
    elements.nextBtn.disabled = state.playing || atEnd || state.trace.length === 0;
  }

  function formatCandidate(card, value, source, note) {
    const strong = card.querySelector('strong');
    const small = card.querySelector('small');
    strong.textContent = value === undefined || value === null ? '—' : String(value);
    small.textContent = source === undefined || source === null ? note : `${note} · index ${source}`;
  }

  function renderBars(event) {
    const values = event.array;
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const range = maxValue - minValue;
    const activeLow = Number.isInteger(event.low) ? event.low : -1;
    const activeHigh = Number.isInteger(event.high) ? event.high : -1;
    const mid = Number.isInteger(event.mid) ? event.mid : -1;
    const sortedRuns = event.completedRuns || [];
    const parts = [];

    values.forEach((value, index) => {
      let classes = ['bar-slot'];
      const isActive = index >= activeLow && index <= activeHigh;
      if (isActive) classes.push('in-segment');
      if (isActive && mid >= activeLow && mid < activeHigh) {
        classes.push(index <= mid ? 'left-half' : 'right-half');
      }
      if (sortedRuns.some((run) => index >= run.low && index <= run.high)) classes.push('sorted-run');
      if (event.type === 'compare') {
        if (index === event.leftSource) classes.push('compared-left');
        if (index === event.rightSource) classes.push('compared-right');
      }
      if ((event.type === 'write' || event.type === 'append') && index === event.target) classes.push('written');
      if (event.type === 'complete') classes.push('final-sorted');

      const height = range === 0 ? 82 : 34 + ((value - minValue) / range) * 112;
      parts.push(
        `<div class="${classes.join(' ')}" title="Index ${index}: ${value}">` +
          `<div class="bar" style="height:${height}px"><span>${escapeHtml(String(value))}</span></div>` +
          `<span class="bar-index">${index}</span>` +
        `</div>`
      );
    });

    elements.bars.innerHTML = parts.join('');
    elements.bars.setAttribute('aria-label', `Current array values: ${values.join(', ')}`);

    if (activeLow >= 0 && activeHigh >= 0) {
      if (Number.isInteger(event.mid) && event.mid < activeHigh) {
        elements.rangeLabel.textContent = `Active: ${activeLow}–${activeHigh}  ·  Midpoint: ${mid}`;
      } else {
        elements.rangeLabel.textContent = `Active segment: ${activeLow}–${activeHigh}`;
      }
    } else {
      elements.rangeLabel.textContent = event.type === 'complete' ? 'Entire array is sorted' : 'Original array';
    }
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function render() {
    if (!state.trace.length) return;
    const event = state.trace[state.stepIndex];
    renderBars(event);

    elements.phaseBadge.textContent = event.stage || 'READY';
    elements.progressText.textContent = `Step ${state.stepIndex + 1} of ${state.trace.length}`;
    const percentage = state.trace.length <= 1 ? 100 : Math.round((state.stepIndex / (state.trace.length - 1)) * 100);
    elements.progressPercent.textContent = `${percentage}%`;
    elements.progressFill.style.width = `${percentage}%`;
    elements.activityIcon.textContent = event.icon || '✦';
    elements.activityText.textContent = event.message || '';

    if (event.type === 'compare') {
      formatCandidate(elements.leftCandidate, event.leftValue, event.leftSource, 'Left part');
      formatCandidate(elements.rightCandidate, event.rightValue, event.rightSource, 'Right part');
      elements.comparisonHint.textContent = `Comparing for index ${event.target}`;
    } else if (event.type === 'write' || event.type === 'append') {
      formatCandidate(elements.leftCandidate, event.value, event.source, event.side === 'left' ? 'Selected from left' : 'Selected from right');
      formatCandidate(elements.rightCandidate, undefined, null, 'Waiting');
      elements.comparisonHint.textContent = `Placed at index ${event.target}`;
    } else {
      formatCandidate(elements.leftCandidate, undefined, null, 'Waiting');
      formatCandidate(elements.rightCandidate, undefined, null, 'Waiting');
      elements.comparisonHint.textContent = event.type === 'complete' ? 'All values are sorted' : 'Waiting for a comparison';
    }

    elements.comparisonCount.textContent = String(event.comparisons);
    elements.mergeCount.textContent = String(event.merges);
    elements.currentStep.textContent = `${state.stepIndex + 1} / ${state.trace.length}`;
    elements.arrayStatus.textContent = event.type === 'complete' ? 'Sorted ✓' : event.type === 'ready' ? 'Unsorted' : 'In progress';

    elements.pseudoCode.querySelectorAll('li').forEach((line) => {
      line.classList.toggle('active-line', Number(line.dataset.line) === event.line);
    });

    if (event.type === 'complete') setStatus('Completed', 'done');
    else if (state.playing) setStatus('Running', 'playing');
    else if (state.stepIndex === 0) setStatus('Ready', 'ready');
    else setStatus('Paused', 'paused');

    updateButtons();
  }

  function prepare(input) {
    stopPlayback();
    state.original = copyArray(input);
    state.trace = buildTrace(state.original);
    state.stepIndex = 0;
    elements.arrayInput.value = state.original.join(', ');
    elements.inputError.textContent = '';
    render();
  }

  function parseInput(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return { error: 'Enter at least one integer.' };
    const tokens = trimmed.split(/[\s,]+/).filter(Boolean);
    if (tokens.length > 16) return { error: 'Please use no more than 16 values.' };
    const values = [];
    for (const token of tokens) {
      if (!/^-?\d+$/.test(token)) return { error: `“${token}” is not a valid integer.` };
      const number = Number(token);
      if (!Number.isSafeInteger(number) || number < -999 || number > 999) {
        return { error: 'Each value must be an integer between -999 and 999.' };
      }
      values.push(number);
    }
    return { values };
  }

  function play() {
    if (!state.trace.length) prepare(state.original);
    if (state.stepIndex >= state.trace.length - 1) state.stepIndex = 0;
    if (state.playing) return;
    state.playing = true;
    render();
    state.timer = window.setInterval(() => {
      if (state.stepIndex < state.trace.length - 1) {
        state.stepIndex += 1;
        render();
      }
      if (state.stepIndex >= state.trace.length - 1) {
        stopPlayback();
        render();
      }
    }, state.delay);
    updateButtons();
  }

  function pause() {
    if (!state.playing) return;
    stopPlayback();
    render();
  }

  function resume() {
    if (state.stepIndex >= state.trace.length - 1) return;
    if (state.trace.length === 0) prepare(state.original);
    playFromCurrentStep();
  }

  function playFromCurrentStep() {
    if (state.playing || state.stepIndex >= state.trace.length - 1) return;
    state.playing = true;
    render();
    state.timer = window.setInterval(() => {
      if (state.stepIndex < state.trace.length - 1) {
        state.stepIndex += 1;
        render();
      }
      if (state.stepIndex >= state.trace.length - 1) {
        stopPlayback();
        render();
      }
    }, state.delay);
    updateButtons();
  }

  function stepForward() {
    if (state.playing || state.stepIndex >= state.trace.length - 1) return;
    state.stepIndex += 1;
    render();
  }

  function stepBackward() {
    if (state.playing || state.stepIndex <= 0) return;
    state.stepIndex -= 1;
    render();
  }

  function reset() {
    stopPlayback();
    state.stepIndex = 0;
    render();
  }

  function generateRandomArray() {
    const size = Number(elements.arraySize.value);
    const values = Array.from({ length: size }, () => Math.floor(Math.random() * 91) + 5);
    prepare(values);
  }

  elements.arrayForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const parsed = parseInput(elements.arrayInput.value);
    if (parsed.error) {
      elements.inputError.textContent = parsed.error;
      return;
    }
    prepare(parsed.values);
  });

  elements.randomBtn.addEventListener('click', generateRandomArray);
  elements.startBtn.addEventListener('click', play);
  elements.pauseBtn.addEventListener('click', pause);
  elements.resumeBtn.addEventListener('click', resume);
  elements.resetBtn.addEventListener('click', reset);
  elements.prevBtn.addEventListener('click', stepBackward);
  elements.nextBtn.addEventListener('click', stepForward);

  elements.speedRange.addEventListener('input', () => {
    const setting = speedSettings[elements.speedRange.value];
    state.delay = setting.delay;
    elements.speedLabel.textContent = setting.label;
    if (state.playing) {
      stopPlayback();
      playFromCurrentStep();
    }
  });

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const isTyping = target instanceof HTMLElement && (
      target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)
    );
    if (isTyping) return;
    if (event.code === 'Space') {
      event.preventDefault();
      if (state.playing) pause();
      else if (state.stepIndex === 0 || state.stepIndex >= state.trace.length - 1) play();
      else resume();
    } else if (event.code === 'ArrowRight' && !state.playing) {
      stepForward();
    } else if (event.code === 'ArrowLeft' && !state.playing) {
      stepBackward();
    }
  });

  window.addEventListener('beforeunload', stopPlayback);
  state.delay = speedSettings[elements.speedRange.value].delay;
  elements.speedLabel.textContent = speedSettings[elements.speedRange.value].label;
  prepare(state.original);
})();
