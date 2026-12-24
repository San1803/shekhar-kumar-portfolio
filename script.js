'use strict';
const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
const themeUse = themeButton.querySelector('use');
function applyTheme(theme) {
  const dark = theme === 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  themeUse.setAttribute('href', dark ? '#i-sun' : '#i-moon');
}
let storedTheme = null;
try { storedTheme = localStorage.getItem('portfolio-theme'); } catch (_) {}
applyTheme(storedTheme === 'light' ? 'light' : 'dark');
themeButton.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem('portfolio-theme', next); } catch (_) {}
});

const menuButton = document.querySelector('.menu-toggle');
const menuUse = menuButton.querySelector('use');
const nav = document.getElementById('navigation');
const mobile = matchMedia('(max-width: 1020px)');
function setMenu(open) {
  nav.hidden = mobile.matches && !open;
  const expanded = mobile.matches && open;
  menuButton.setAttribute('aria-expanded', String(expanded));
  menuButton.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  menuUse.setAttribute('href', expanded ? '#i-close' : '#i-menu');
}
setMenu(false);
mobile.addEventListener('change', () => setMenu(false));
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
[...nav.querySelectorAll('a'), ...(document.querySelectorAll('.header-contact') || [])].forEach(link => link.addEventListener('click', () => {
  if (mobile.matches) {
    setMenu(false);
    const destination = document.querySelector(link.hash);
    if (destination) {
      destination.tabIndex = -1;
      destination.focus({preventScroll:true});
    }
  }
}));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (mobile.matches && !nav.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
});

document.querySelectorAll('[data-tabs]').forEach(group => {
  const tabs = [...group.querySelectorAll('[role=tab]')];
  const tablist = group.querySelector('[role=tablist]');
  if (tablist && (tablist.classList.contains('skill-tabs') || tablist.classList.contains('milestone-track') || tablist.classList.contains('workflow-track'))) {
    const narrow = matchMedia('(max-width: 560px)');
    const setOrientation = () => tablist.setAttribute('aria-orientation', tablist.classList.contains('skill-tabs') ? (narrow.matches ? 'horizontal' : 'vertical') : (narrow.matches ? 'vertical' : 'horizontal'));
    setOrientation();
    narrow.addEventListener('change', setOrientation);
  }
  const select = (tab, focus) => {
    tabs.forEach(other => {
      const selected = other === tab;
      other.setAttribute('aria-selected', String(selected));
      other.tabIndex = selected ? 0 : -1;
      document.getElementById(other.getAttribute('aria-controls')).hidden = !selected;
    });
    if (tablist) tablist.style.setProperty('--progress', String(tabs.indexOf(tab) / (tabs.length - 1)));
    if (focus) tab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab, false));
    tab.addEventListener('keydown', event => {
      let target;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') target = tabs[(index+1)%tabs.length];
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') target = tabs[(index-1+tabs.length)%tabs.length];
      else if (event.key === 'Home') target = tabs[0];
      else if (event.key === 'End') target = tabs[tabs.length-1];
      else return;
      event.preventDefault();
      select(target, true);
    });
  });
});

// Scroll-driven roadmap. Recalculate on scroll, resize, and content changes.
const sections = [...document.querySelectorAll('main > section[id]')];
const roadmapLinks = [...document.querySelectorAll('.brand, #navigation a')];
const headerContact = document.querySelector('.header-contact');
if (headerContact) roadmapLinks.push(headerContact);
const readingTrack = document.querySelector('.reading-track');
const readingFill = document.querySelector('.reading-fill');
const readingSection = document.getElementById('reading-section');
const sectionLabels = {home:'Home',mission:'Project mission control',about:'About',services:'What I do',skills:'Skills',experience:'Experience',education:'Education',contact:'Contact'};
let framePending = false;
let currentSection = '';
function updateRoadmap() {
  framePending = false;
  const viewport = window.innerHeight;
  const distance = Math.max(0, root.scrollHeight - viewport);
  const progress = distance ? Math.max(0, Math.min(1, window.scrollY / distance)) : 0;
  readingFill.style.transform = 'scaleX(' + progress + ')';
  document.querySelector('.header').classList.toggle('is-condensed', window.scrollY > 48);
  const pageRailFill = document.querySelector('.editorial-rail-fill');
  if (pageRailFill) pageRailFill.style.transform = 'scaleY(' + progress + ')';
  readingTrack.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
  const threshold = Math.max(document.querySelector('.header').offsetHeight + 12, viewport * .28);
  let active = sections[0].id;
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= threshold) active = section.id;
  }
  if (distance > 0 && progress >= .995) active = sections.at(-1).id;
  // Bring the nearest visible career milestone into focus without auto-expanding it.
  const timelineRoles = [...document.querySelectorAll('[data-role]')];
  let focusedRole = null, nearest = Infinity;
  if (active === 'experience') {
    for (const card of timelineRoles) {
      if (card.hidden) continue;
      const box = card.getBoundingClientRect();
      const distanceFromReadingLine = box.top <= threshold && box.bottom >= threshold
        ? 0 : Math.min(Math.abs(box.top - threshold), Math.abs(box.bottom - threshold));
      if (distanceFromReadingLine < nearest) { nearest = distanceFromReadingLine; focusedRole = card; }
    }
  }
  for (const card of timelineRoles) card.classList.toggle('timeline-active', card === focusedRole);
  if (currentSection !== active) {
    currentSection = active;
    let reached = false;
    for (const section of sections) {
      section.classList.toggle('route-current', section.id === active);
      section.classList.toggle('route-passed', !reached && section.id !== active);
      if (section.id === active) reached = true;
    }
    readingSection.textContent = sectionLabels[active] || active;
    roadmapLinks.forEach(link => {
      if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
}
function scheduleRoadmap() {
  if (!framePending) {
    framePending = true;
    requestAnimationFrame(updateRoadmap);
  }
}
window.addEventListener('scroll', scheduleRoadmap, {passive:true});
window.addEventListener('resize', scheduleRoadmap, {passive:true});
window.addEventListener('load', scheduleRoadmap);
document.addEventListener('toggle', scheduleRoadmap, true);
if ('ResizeObserver' in window) new ResizeObserver(scheduleRoadmap).observe(document.querySelector('main'));
scheduleRoadmap();

// Skill explorer and industry filter share a state, but filtering is independent of highlighting.
const chips = [...document.querySelectorAll('.skill-chip')];
const roleCards = [...document.querySelectorAll('[data-role]')];
const industryButtons = [...document.querySelectorAll('.industry-filters button')];
const spotlights = [...document.querySelectorAll('[data-spotlight]')];
const evidenceTitle = document.getElementById('skill-evidence-title');
const evidenceDescription = document.getElementById('skill-evidence-description');
const evidenceRoles = document.getElementById('evidence-roles');
const clearSkill = document.getElementById('clear-skill');
const viewMatches = document.getElementById('view-matches');
const activeSkillBox = document.getElementById('active-skill');
const activeSkillText = document.getElementById('active-skill-text');
const filterStatus = document.getElementById('filter-status');
let activeSkill = null;
let industry = 'all';
function currentMatches() {
  return activeSkill ? activeSkill.dataset.roles.split(' ').filter(Boolean) : [];
}
function renderExperience() {
  const matching = currentMatches();
  let visible = 0, visibleMatches = 0;
  roleCards.forEach(card => {
    const id = card.id.slice(5);
    const shown = industry === 'all' || card.dataset.industry === industry;
    const match = !!activeSkill && matching.includes(id);
    card.hidden = !shown;
    card.classList.toggle('skill-match', match);
    card.querySelector('.match-marker').hidden = !match;
    if (shown) { visible++; if (match) visibleMatches++; }
  });
  let shownSpotlights = 0;
  spotlights.forEach(card => {
    card.hidden = !(industry === 'all' || card.dataset.industry === industry);
    if (!card.hidden) shownSpotlights++;
  });
  document.getElementById('project-spotlights').hidden = shownSpotlights === 0;
  industryButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.industry === industry)));
  const selectedFilter = industryButtons.find(button => button.dataset.industry === industry).textContent.trim();
  filterStatus.textContent = industry === 'all' ? 'Showing all roles.' : 'Showing ' + visible + (visible === 1 ? ' role' : ' roles') + ' in ' + selectedFilter + '.';
  activeSkillBox.hidden = !activeSkill;
  if (activeSkill) {
    activeSkillText.textContent = 'Skill: ' + activeSkill.textContent.trim() + ' · ' + visibleMatches + (visibleMatches === 1 ? ' matching role' : ' matching roles') + ' in this view';
  }
  scheduleRoadmap();
}
function renderSkill() {
  const matching = currentMatches();
  chips.forEach(chip => chip.setAttribute('aria-pressed', String(chip === activeSkill)));
  clearSkill.hidden = !activeSkill;
  evidenceRoles.replaceChildren();
  evidenceRoles.hidden = !activeSkill || matching.length === 0;
  viewMatches.hidden = !activeSkill || matching.length === 0;
  if (!activeSkill) {
    evidenceTitle.textContent = 'Explore skills by role';
    evidenceDescription.textContent = 'Select a skill to see the roles where it is documented in my resume.';
  } else {
    const name = activeSkill.textContent.trim();
    evidenceTitle.textContent = name;
    evidenceDescription.textContent = matching.length ? 'Documented in the following role descriptions. These links highlight related delivery experience, not hands-on proficiency.' : 'Listed in my professional summary, but not tied to a specific role in the resume.';
    roleCards.filter(card => matching.includes(card.id.slice(5))).forEach(card => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + card.id;
      link.textContent = card.querySelector('.company').textContent.split(' · ')[0] + ' · ' + card.querySelector('.role-title').textContent;
      link.addEventListener('click', () => {
        industry = 'all';
        renderExperience();
        const detail = card.querySelector('details');
        detail.open = true;
        detail.querySelector('summary').focus({preventScroll:true});
      });
      li.append(link);
      evidenceRoles.append(li);
    });
  }
  renderExperience();
}
chips.forEach(chip => chip.addEventListener('click', () => {
  activeSkill = activeSkill === chip ? null : chip;
  renderSkill();
}));
function clearSelectedSkill(fromTimeline) {
  const previouslySelected = activeSkill;
  activeSkill = null;
  renderSkill();
  if (fromTimeline) industryButtons.find(button => button.dataset.industry === industry).focus();
  else if (previouslySelected && previouslySelected.offsetParent) previouslySelected.focus();
  else document.querySelector('.skill-tab[aria-selected="true"]').focus();
}
clearSkill.addEventListener('click', () => clearSelectedSkill(false));
document.getElementById('clear-timeline-skill').addEventListener('click', () => clearSelectedSkill(true));
viewMatches.addEventListener('click', () => {
  industry = 'all';
  renderExperience();
});
industryButtons.forEach(button => button.addEventListener('click', () => {
  industry = button.dataset.industry;
  renderExperience();
}));
renderSkill();

// Quick view: native dialog provides focus trapping and Escape handling.
// Clipboard fallback exposes an accessible selectable text field when copying is unavailable.
const quickView = document.getElementById('quick-view');
const quickOpen = document.getElementById('open-quick-view');
const quickClose = document.getElementById('close-quick-view');
const copyButton = document.getElementById('copy-summary');
const copyStatus = document.getElementById('copy-status');
const copyFallback = document.getElementById('copy-fallback');
quickOpen.addEventListener('click', () => {
  copyStatus.textContent = '';
  copyFallback.hidden = true;
  if (typeof quickView.showModal === 'function') quickView.showModal();
  else quickView.setAttribute('open', '');
  quickClose.focus();
});
quickClose.addEventListener('click', () => {
  if (typeof quickView.close === 'function') quickView.close();
  else { quickView.removeAttribute('open'); quickOpen.focus(); }
});
quickView.addEventListener('close', () => quickOpen.focus());
quickView.addEventListener('click', event => {
  if (event.target === quickView) {
    const box = quickView.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) quickView.close();
  }
});
function getQuickSummary() {
  const fields = [...document.querySelectorAll('#quick-summary dl > div')].map(field => field.querySelector('dt').textContent + ': ' + field.querySelector('dd').textContent);
  return ['Shekhar Kumar', 'Senior IT Project Manager', ...fields].join('\n');
}
copyButton.addEventListener('click', async () => {
  const summary = getQuickSummary();
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') throw new Error('Clipboard access unavailable');
    await navigator.clipboard.writeText(summary);
    copyFallback.hidden = true;
    copyStatus.textContent = 'Summary copied to clipboard.';
  } catch (_) {
    copyFallback.value = summary;
    copyFallback.hidden = false;
    copyFallback.focus();
    copyFallback.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) {}
    if (copied) {
      copyFallback.hidden = true;
      copyButton.focus();
      copyStatus.textContent = 'Summary copied to clipboard.';
    } else copyStatus.textContent = 'Clipboard access is unavailable. The summary is selected; copy it manually.';
  }
});
document.getElementById('year').textContent = new Date().getFullYear();

// High-end visual interaction layer. Static content stays fully readable without this code.
(function showcaseEffects() {
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const finePointer = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 851px)') : null;
  const canMove = () => !!finePointer && finePointer.matches && !(reduced && reduced.matches);
  const surfaces = [...document.querySelectorAll('.hero-tabs .milestone-track, .spotlight-card')];
  surfaces.forEach(surface => {
    let frame = 0, nextX = 0, nextY = 0;
    const reset = () => {
      if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      frame = 0;
      surface.style.setProperty('--tilt-x','0deg');
      surface.style.setProperty('--tilt-y','0deg');
      surface.style.setProperty('--spot-x','50%');
      surface.style.setProperty('--spot-y','40%');
      surface.classList.remove('pointer-active');
    };
    surface.addEventListener('pointermove', event => {
      if (!canMove() || event.pointerType !== 'mouse' || surface.open) return;
      const bounds = surface.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      nextX = Math.min(1, Math.max(0,(event.clientX - bounds.left)/bounds.width));
      nextY = Math.min(1, Math.max(0,(event.clientY - bounds.top)/bounds.height));
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        surface.style.setProperty('--tilt-x', ((.5-nextY)*4).toFixed(2)+'deg');
        surface.style.setProperty('--tilt-y', ((nextX-.5)*5).toFixed(2)+'deg');
        surface.style.setProperty('--spot-x',(nextX*100).toFixed(1)+'%');
        surface.style.setProperty('--spot-y',(nextY*100).toFixed(1)+'%');
        surface.classList.add('pointer-active');
      });
    }, {passive:true});
    surface.addEventListener('pointerleave', reset);
    surface.addEventListener('toggle', reset);
    if (reduced) reduced.addEventListener('change',reset);
    if (finePointer) finePointer.addEventListener('change',reset);
  });
  if ('IntersectionObserver' in window && !(reduced && reduced.matches)) {
    const headings = document.querySelectorAll('.section-heading h2, .contact-card h2');
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('heading-revealed');
          reveal.unobserve(entry.target);
        }
      });
    }, {threshold:.16});
    headings.forEach(heading => reveal.observe(heading));
  }
})();

// Project mission control. Each industry-stage entry comes from the corresponding resume role.
// The walkthrough illustrates delivery activities, not real project status or results.
(function missionControl() {
  const board = document.getElementById('mission-board');
  if (!board) return;
  const stages = ['Requirements','Planning','Development','Testing','Deployment'];
  const scenarios = {
    health: {
      employer:'Optum · Senior IT Project Manager',
      steps:[
        ['I coordinate requirements, clarify acceptance criteria and assess changes across healthcare application workstreams.','Member and provider services, claims processing, eligibility and enrollment','','Business stakeholders, product owners, business analysts and technical teams','Scope changes, HIPAA requirements and PHI privacy considerations'],
        ['I align scope, work breakdown, schedules, resources and integration milestones across modernization workstreams.','Member services, provider services, claims, eligibility and EHR interoperability','REST APIs, HL7/FHIR','Business stakeholders, solution architects, engineering and integration teams','Cross-application dependencies, implementation risks, HIPAA and PHI requirements'],
        ['I coordinate application delivery, data exchange, API interfaces and database dependencies across engineering workstreams.','Healthcare application modernization and EHR integration','Java, Spring Boot, Angular, .NET Core, microservices, REST APIs, SQL Server, Python','Engineering, architecture, database, integration and infrastructure teams','API and data dependencies, privacy-related requirements and implementation risks'],
        ['I track test execution, defects, integration validation and outstanding technical issues before release.','Claims, eligibility and healthcare data exchange','REST APIs, HL7/FHIR, SQL Server','QA, engineering and database teams','Critical defects, data validation, performance and scalability risks'],
        ['I coordinate cloud readiness, deployment schedules, release approvals and production transition.','Healthcare applications and supporting cloud environments','Azure, Docker, Kubernetes, Azure DevOps CI/CD','Engineering, QA, infrastructure and business stakeholders','Environment dependencies, release prerequisites, outstanding issues and production readiness']
      ]
    },
    retail: {
      employer:'Target · Senior IT Project Manager',
      steps:[
        ['I coordinate requirements analysis and scope definition for retail application enhancements.','E-commerce, point of sale (POS), inventory and order fulfillment','','Business stakeholders and cross-functional technology teams','Cross-platform requirements, scope changes and retail operational needs'],
        ['I align schedules, workstreams and release plans with retail delivery priorities.','Connected e-commerce, POS, inventory and fulfillment platforms','Jira, Confluence, Microsoft Project, ServiceNow','Business stakeholders, engineering and infrastructure teams','API and database dependencies, peak shopping periods and code-freeze planning'],
        ['I coordinate frontend, backend, API and database delivery across retail technology workstreams.','E-commerce, POS, inventory synchronization and order fulfillment','Java, Spring Boot, React.js, Node.js, Python, REST APIs, PostgreSQL','Frontend, backend, API, database and QA teams','Integration dependencies, schema changes and data exchange'],
        ['I coordinate integration and release validation, tracking test execution, defects and acceptance criteria.','E-commerce, POS, inventory and order fulfillment','REST APIs, PostgreSQL','QA, engineering and business teams','Integration defects, performance, scalability and release readiness'],
        ['I align cloud and CI/CD readiness with deployment restrictions and retail release schedules.','Retail applications across cloud environments','Google Cloud Platform (GCP), Azure, Docker, Kubernetes, Target Vela','Engineering, infrastructure and business teams','Holiday and peak-season restrictions, code freezes and pipeline dependencies']
      ]
    },
    finance: {
      employer:'Fiserv · IT Project Manager',
      steps:[
        ['I clarify payment transaction requirements, validation rules, workflow dependencies and exception scenarios.','Card payments, transaction authorization, fraud monitoring, settlement and core banking','','Business stakeholders, architects and technical teams','Transaction validation, exception handling, PCI DSS-related requirements and payment data protection'],
        ['I align project scope, delivery schedules and architecture dependencies across connected financial systems.','Payment platforms, settlement, reconciliation and core banking integration','Kafka, REST APIs','Business stakeholders, architects, developers, QA and operations teams','Architecture risks, integration dependencies, access controls and PCI DSS considerations'],
        ['I coordinate application workstreams, event-driven integrations, synchronous interfaces and financial data requirements.','Payment processing, fraud monitoring, settlement and core banking connectivity','Java, Spring Boot, .NET Core, React.js, Kafka, REST APIs, SQL','Engineering leads, development and database teams','Downstream service dependencies, transaction data consistency and secure transaction handling'],
        ['I coordinate functional, API, integration, regression and user acceptance testing, and facilitate defect triage.','Transaction processing, authorization, settlement, reconciliation and banking workflows','REST APIs, Kafka, SQL','QA engineers, engineering and business stakeholders','Transaction defects, integration failures, reconciliation exceptions and business acceptance dependencies'],
        ['I coordinate build validation, testing sign-off, change approvals, deployment dependencies and operational handoff.','Payment and financial applications across AWS environments','AWS, CI/CD','Engineering, infrastructure and operations teams','Release-critical issues, production readiness, PCI DSS-related considerations and handoff requirements']
      ]
    }
  };
  const industryButtons = [...board.querySelectorAll('[data-mission-industry]')];
  const stageButtons = [...board.querySelectorAll('[data-mission-stage]')];
  const track = board.querySelector('.mission-track');
  const byId = id => document.getElementById('mission-' + id);
  const play = byId('play'), pause = byId('pause'), next = byId('next');
  const delay = 6000; // Give visitors time to read each stage; controls are always available.
  let selected = 'health', step = 0, playing = false, timer = null;

  function render(announce = true) {
    const scenario = scenarios[selected];
    const [description, systems, tools, teams, risks] = scenario.steps[step];
    industryButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.missionIndustry === selected)));
    stageButtons.forEach((button,index) => {
      if (index === step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      button.classList.toggle('is-passed',index < step);
    });
    track.style.setProperty('--mission-progress', String(step/(stages.length-1)));
    byId('employer').textContent = scenario.employer;
    byId('stage-count').textContent = 'Stage ' + (step+1) + ' of ' + stages.length;
    byId('stage-heading').textContent = stages[step];
    byId('description').textContent = description;
    byId('systems').textContent = systems;
    byId('tools').textContent = tools;
    byId('tools-row').hidden = !tools;
    byId('teams').textContent = teams;
    byId('risks').textContent = risks;
    byId('play-label').textContent = playing ? 'Playing delivery' : step === 4 ? 'Replay delivery' : step === 0 ? 'Play delivery' : 'Resume delivery';
    play.disabled = playing;
    pause.disabled = !playing;
    next.disabled = step === stages.length - 1;
    if (announce) byId('announcement').textContent = scenario.employer + '. Stage ' + (step+1) + ' of 5: ' + stages[step] + '. ' + (playing ? 'Playing walkthrough.' : 'Walkthrough paused.');
  }
  function stop() { if(timer !== null) clearTimeout(timer); timer = null; playing = false; }
  function schedule() {
    if (timer !== null) clearTimeout(timer);
    if (!playing) return;
    timer = setTimeout(() => {
      timer = null;
      if (++step >= stages.length - 1) {step = stages.length - 1;stop();}
      render();
      if (playing) schedule();
    },delay);
  }
  function selectStage(index) {
    stop();step = Math.max(0, Math.min(stages.length-1,index));render();
  }
  industryButtons.forEach(button => button.addEventListener('click', () => {
    if (selected === button.dataset.missionIndustry) return;
    stop();selected = button.dataset.missionIndustry;step = 0;render();
  }));
  stageButtons.forEach((button,index) => {
    button.addEventListener('click', () => selectStage(index));
    button.addEventListener('keydown', event => {
      let destination;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') destination = Math.min(index+1,4);
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') destination = Math.max(index-1,0);
      else if (event.key === 'Home') destination = 0;
      else if (event.key === 'End') destination = 4;
      else return;
      event.preventDefault();selectStage(destination);stageButtons[destination].focus();
    });
  });
  play.addEventListener('click', () => {
    if (playing) return;
    if (step === stages.length - 1) step = 0;
    playing = true;render();pause.focus();schedule();
  });
  pause.addEventListener('click', () => {stop();render();play.focus();});
  next.addEventListener('click', () => {
    selectStage(step+1);if (next.disabled) play.focus();
  });
  // Stop when leaving the browser tab; a user can resume the sequence at any time.
  document.addEventListener('visibilitychange', () => {if (document.hidden && playing) {stop();render(false);}});
  render(false);
})();

// Non-committing previews for the roadmap and skill explorer. Click/tap still selects the
// existing full detail view. No resume evidence is inferred or changed.
(function interactionPreviews() {
  if (!document.body || !document.createElement) return;
  const preview = document.createElement('div');
  preview.className = 'interaction-preview';
  preview.id = 'interaction-preview';
  preview.setAttribute('role','tooltip');
  document.body.append(preview);
  const entries = new Map();
  const heroNotes = ['Scope, milestones, resources','Applications, APIs, cloud','QA, risks, dependencies','Release readiness, handoff'];
  const workflowNotes = ['Requirements and scope; planning and alignment','Development and integration','Testing and validation','Deployment and transition'];
  const missionNotes = ['Define requirements and acceptance criteria','Align scope, schedules and dependencies','Coordinate development and integration','Track testing, defects and validation','Coordinate release readiness and handoff'];
  [[document.querySelectorAll('.hero-tabs .milestone'),heroNotes],[document.querySelectorAll('.workflow-step'),workflowNotes],[document.querySelectorAll('[data-mission-stage]'),missionNotes]].forEach(([buttons,notes]) => {
    [...buttons].forEach((button,index) => entries.set(button,{text:notes[index],roles:[]}));
  });
  chips.forEach(chip => {
    const matches = chip.dataset.roles.split(' ').filter(Boolean);
    const employers = roleCards.filter(card => matches.includes(card.id.slice(5))).map(card => card.querySelector('.company').textContent.split(' · ')[0]);
    entries.set(chip,{text:employers.length ? 'Documented roles: ' + employers.join(' · ') : 'Listed in the professional summary, with no specific role documented.',roles:matches,skill:true});
  });
  let current = null, focused = null, hovered = null, tooltipHovered = false, timer = null;
  function clearHighlights() {
    chips.forEach(chip => chip.classList.remove('is-previewing'));
    roleCards.forEach(card => card.classList.remove('skill-preview'));
  }
  function hide() {
    if (!current && timer === null) return;
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if(current) current.removeAttribute('aria-describedby');
    preview.classList.remove('preview-visible');
    clearHighlights(); current = null; tooltipHovered = false;
  }
  function show(button) {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (current && current !== button) current.removeAttribute('aria-describedby');
    clearHighlights();
    const data = entries.get(button);
    if (!data || !data.text) return;
    current = button; preview.textContent = data.text;
    button.setAttribute('aria-describedby',preview.id);
    if(data.skill) {
      button.classList.add('is-previewing');
      roleCards.forEach(card => card.classList.toggle('skill-preview',data.roles.includes(card.id.slice(5))));
    }
    positionPreview(button);
  }
  function positionPreview(button) {
    const rect = button.getBoundingClientRect();
    const tip = preview.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    preview.classList.toggle('preview-visible', rect.bottom > 0 && rect.top < height);
    const left = Math.max(14,Math.min(width-tip.width-14,rect.left+(rect.width-tip.width)/2));
    const top = rect.top-tip.height-9 >= 8 ? rect.top-tip.height-9 : Math.min(height-tip.height-8,rect.bottom+9);
    preview.style.left = left+'px';preview.style.top = Math.max(8,top)+'px';
  }
  function settle() {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if(tooltipHovered) return;
      if(hovered) show(hovered);
      else if(focused) show(focused);
      else hide();
    },160);
  }
  entries.forEach((_,button) => {
    button.addEventListener('pointerenter',event => {if(event.pointerType !== 'mouse') return;hovered=button;show(button);});
    button.addEventListener('pointerleave',event => {if(event.pointerType !== 'mouse') return;if(hovered===button)hovered=null;settle();});
    button.addEventListener('focus',() => {if(button.matches(':focus-visible')){focused=button;show(button);}});
    button.addEventListener('blur',() => {if(focused===button)focused=null;settle();});
    button.addEventListener('click',() => {hovered=null;focused=null;hide();});
  });
  preview.addEventListener('pointerenter',()=>{tooltipHovered=true;if(timer!==null)clearTimeout(timer);timer=null;});
  preview.addEventListener('pointerleave',()=>{tooltipHovered=false;settle();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&current){focused=null;hovered=null;hide();}});
  let previewFrame = false;
  function handleViewportChange() {
    if (!current || previewFrame) return;
    previewFrame = true;
    requestAnimationFrame(() => {
      previewFrame = false;
      if (!current) return;
      // Keyboard focus may cause smooth scrolling; keep its preview attached to the
      // focused control rather than dismissing it as soon as scrolling begins.
      if (focused === current) positionPreview(current);
      else {hovered=null;hide();}
    });
  }
  ['scroll','resize'].forEach(event=>window.addEventListener(event,handleViewportChange,{passive:true}));
})();

// Contact copy buttons are separate from email/phone links, visible on touch, and
// announce the actual clipboard outcome. Both controls copy the displayed value.
(function copyContactDetails() {
  const status = document.getElementById('contact-copy-status');
  if (!status) return;
  let resetTimer = null;
  function notify(message) {
    status.textContent = message;
    if(resetTimer !== null)clearTimeout(resetTimer);
    resetTimer=setTimeout(()=>{status.textContent='';resetTimer=null;},3500);
  }
  [...document.querySelectorAll('[data-copy-contact]')].forEach(button => {
    button.addEventListener('click',async () => {
      const type=button.dataset.copyContact;
      const value=button.closest('.contact-copy-row').querySelector('.contact-link strong').textContent.trim();
      let copied=false;
      try {
        if(!navigator.clipboard || typeof navigator.clipboard.writeText!=='function') throw Error('Clipboard unavailable');
        await navigator.clipboard.writeText(value);copied=true;
      } catch (_) {
        const fallback=document.createElement('textarea');
        fallback.value=value;fallback.setAttribute('readonly','');
        fallback.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;';
        document.body.append(fallback);
        try {fallback.select();copied=document.execCommand('copy');} catch (_) {}
        fallback.remove();button.focus({preventScroll:true});
      }
      if(copied) {
        notify(type==='email'?'Email address copied.':'Phone number copied.');
        const label=button.querySelector('span');
        label.textContent='Copied';
        clearTimeout(button.copyReset);
        button.copyReset=setTimeout(()=>{label.textContent='Copy';},2200);
      } else notify('Copy unavailable. Select the '+(type==='email'?'email address':'phone number')+' to copy it manually.');
    });
  });
})();
