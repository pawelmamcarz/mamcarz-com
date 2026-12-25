import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, writeFile, rm, symlink, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import { PUBLIC_PAGES } from './verify-site.mjs';
import { DEMO_ASSETS, packageSite, PUBLIC_ROOT_FILES } from './package-site.mjs';
import { verifyRelease } from './verify-release.mjs';
import { analyseLlms, analysePage, crossPageChecks, runSeoReport } from './seo-report.mjs';
import { DESTINATIONS } from '../worker/navigation.js';
import { ASSET_CACHE_VERSION } from '../version.js';

const source = await readFile(new URL('../assets/js/main.js', import.meta.url), 'utf8');

test('public scheduling link is approved and identical on both home pages', async () => {
  const registry = JSON.parse(await readFile(resolve('content/site-facts.json'), 'utf8'));
  const fact = registry.facts.find((entry) => entry.id === 'contact.scheduling_link');
  assert.equal(fact?.status, 'approved');
  assert.deepEqual(fact.surfaces, ["index.html", "en/index.html", "uslugi/transformacja-zakupow/index.html", "en/uslugi/transformacja-zakupow/index.html", "uslugi/wdrozenie-sap-ariba/index.html", "en/uslugi/wdrozenie-sap-ariba/index.html", "uslugi/doradztwo-zamowienia-publiczne/index.html", "en/uslugi/doradztwo-zamowienia-publiczne/index.html", "llms.txt"]);
  assert.equal(fact.source_url, fact.value);
  for (const [path, label] of [['index.html', fact.display_pl], ['en/index.html', fact.display_en]]) {
    const html = await readFile(resolve(path), 'utf8');
    const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(html, new RegExp(`<a href="${escape(fact.value)}" target="_blank" rel="noopener noreferrer" class="contact-detail">\\s*<span data-fact-id="${escape(fact.id)}">${escape(label)}</span>`));
  }
});

test('privacy pages disclose Web Analytics, the chat models and Cal.com without claiming no analytics', async () => {
  for (const [path, heading] of [['prywatnosc/index.html', '<h2>Pomiar ruchu</h2>'], ['en/prywatnosc/index.html', '<h2>Traffic measurement</h2>']]) {
    const html = await readFile(resolve(path), 'utf8');
    assert.doesNotMatch(html, /bez analityki|narzędzi analitycznych|no analytics/iu, path);
    for (const required of [heading, 'Cloudflare Web Analytics', 'static.cloudflareinsights.com', 'Jev', 'TypeSafe', 'Cloudflare Workers AI', 'Cal.com']) {
      assert.ok(html.includes(required), `${path} must mention ${required}`);
    }
  }
});

function chatHarness(fetch) {
  const nodes = new Map();
  const element = () => ({
    children: [], hidden: false, disabled: false, value: '', textContent: '', events: {},
    append(node) { this.children.push(node); },
    replaceChildren(...children) { this.children = children; },
    setAttribute() {}, focus() {}, addEventListener(name, handler) { this.events[name] = handler; }
  });
  for (const id of ['chat-messages', 'chat-input', 'chat-send', 'chat-retry', 'chat-reset', 'ai-chat']) nodes.set(id, element());
  const fallback = element();
  const timers = new Map(); let sequence = 0;
  const context = { fetch, URL, TextEncoder, AbortController, crypto: webcrypto,
    localStorage: {getItem() {return null;}, setItem() {}},
    setTimeout(fn) { timers.set(++sequence, fn); return sequence; }, clearTimeout(id) {timers.delete(id);},
    document: {documentElement: {lang:'pl'}, getElementById: id => nodes.get(id),
      createElement:element, createTextNode:text => ({textContent:text}), querySelectorAll:selector => selector === "[data-chat-fallback]" ? [fallback] : []}
  };
  runInNewContext(source.slice(0, source.lastIndexOf('\ninitNavigation();')), context);
  context.initChat();
  return {nodes, context, timers, fallback, send(text) {nodes.get('chat-input').value=text; return nodes.get('chat-send').events.click();}};
}

test('chat retains bounded history with emoji, quotes and long multilingual messages', () => {
  const {context} = chatHarness(() => {});
  for (const text of ['😀'.repeat(1000), '\\"'.repeat(1000), 'ą'.repeat(2000)]) {
    const history = Array.from({length:30},(_,i)=>({role:i%2?'assistant':'user',content:text}));
    const messages = context.chatRequestHistory(history,text);
    assert(messages.length<=20);
    assert.equal(messages[0].role,'user');
    assert.equal(messages.at(-1).content,text);
    assert(messages.reduce((n,m)=>n+[...m.content].length,0)<=12000);
    assert(new TextEncoder().encode(JSON.stringify({messages})).length<=16384);
  }
});

test('chat excludes failed requests from the next request and exposes a retry', async () => {
  const bodies=[];
  const harness=chatHarness(async (_url, init)=>{bodies.push(JSON.parse(init.body)); return bodies.length===1?{ok:false,status:429}:{ok:true,json:async()=>({reply:'Odpowiedź',links:[]})};});
  let now = Date.now();
  harness.context.Date = {now: () => now};
  await harness.send('Nieudane pytanie');
  assert.equal(harness.nodes.get('chat-input').value,'Nieudane pytanie');
  assert.equal(harness.nodes.get('chat-retry').disabled,true);
  await harness.send('Nowe pytanie');
  harness.nodes.get('chat-input').events.input();
  assert.equal(harness.nodes.get('chat-retry').hidden,true);
  await harness.nodes.get('chat-retry').events.click();
  assert.equal(harness.nodes.get('chat-input').value,'Nowe pytanie');
  assert.equal(bodies.length,1);
  now += 60000;
  [...harness.timers.values()][0]();
  assert.equal(harness.nodes.get('chat-send').disabled,false);
  await harness.send('Nowe pytanie');
  assert.deepEqual(bodies[1].messages,[{role:'user',content:'Nowe pytanie'}]);
  assert.equal(harness.nodes.get('chat-retry').hidden,true);
  assert.equal(harness.fallback.hidden,true);
});

test('chat reset aborts a pending request and ignores its late reply', async () => {
  let finish, signal;
  const harness=chatHarness((_url,init)=>{signal=init.signal;return new Promise(resolve=>{finish=resolve;});});
  const pending=harness.send('Aplikacje');
  harness.nodes.get('chat-reset').events.click();
  assert.equal(signal.aborted,true);
  finish({ok:true,json:async()=>({reply:'Stara odpowiedź'})});
  await pending;
  assert.equal(harness.nodes.get('chat-messages').children.length,1);
  assert.equal(harness.nodes.get('chat-input').disabled,false);
  assert.equal(harness.timers.size,0);
});

test('chat timeout releases controls and preserves the email fallback', async () => {
  const harness=chatHarness((_url,init)=>new Promise((_resolve,reject)=>init.signal.addEventListener('abort',()=>reject(new Error('aborted')))));
  const pending=harness.send('Pytanie');
  [...harness.timers.values()][0]();
  await pending;
  assert.equal(harness.nodes.get('chat-input').disabled,false);
  assert.equal(harness.nodes.get('chat-retry').hidden,false);
  assert.equal(harness.nodes.get('chat-messages').children.at(-1).children[1].href,'mailto:pawel@mamcarz.com');
});

test('chat renders only existing destinations as text and links', async () => {
  const harness=chatHarness(async()=>({ok:true,json:async()=>({reply:'<img onerror=alert(1)>',links:[{label:'Projekty',url:'https://mamcarz.com/case-studies/'},{label:'Fake',url:'https://mamcarz.com/fake/'},{label:'Attack',url:'javascript:alert(1)'}]})}));
  await harness.send('Projekty');
  const message=harness.nodes.get('chat-messages').children.at(-1);
  assert.equal(message.textContent,'<img onerror=alert(1)>');
  // The status placeholder is a node in this small DOM harness.
  const anchors=message.children.filter(node=>node.href);
  assert.equal(anchors.length,1);
  assert.equal(anchors[0].href,'https://mamcarz.com/case-studies/');
  assert.equal(harness.context.safeChatLink('https://user:password@www.linkedin.com/in/pawelmamcarz/'),false);
  assert.equal(harness.context.safeChatLink('https://linkedin.com/in/pawelmamcarz/'),true);
  for(const entry of DESTINATIONS) for(const prefix of ['', 'en/']) assert(PUBLIC_PAGES.some(page=>page.route===`/${prefix}${entry.path}`));
});

test('release package excludes private sources, hidden files and stale bytes', async t => {
  const root=await mkdtemp(resolve(tmpdir(),'mamcarz-release-test-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const file of [...PUBLIC_ROOT_FILES,...DEMO_ASSETS,'audit/public/index.html','audit/public/example.html','infographic_procurement_2026_EN.html']) {
    await mkdir(dirname(resolve(root,file)),{recursive:true});
    await copyFile(resolve(file),resolve(root,file));
  }
  await mkdir(resolve(root,'assets/js'),{recursive:true});
  await writeFile(resolve(root,'assets/js/main.js'),'// public');
  await copyFile(resolve('assets/js/design-demo.js'),resolve(root,'assets/js/design-demo.js'));
  await writeFile(resolve(root,'assets/js/private.js'),'// private');
  await writeFile(resolve(root,'AGENTS.md'),'private');
  await writeFile(resolve(root,'assets/js/private.json'),'private');
  await writeFile(resolve(root,'assets/video/neuroscience-demos/private.mp4'),'private');
  await mkdir(resolve(root,'assets/img/.private'),{recursive:true});
  await writeFile(resolve(root,'assets/img/.private.jpg'),'private');
  await writeFile(resolve(root,'assets/img/.private/photo.jpg'),'private');
  const result=await packageSite(root);
  assert(!result.files.some(file=>file.startsWith('audit/')));
  assert(!result.files.includes('AGENTS.md'));
  assert(!result.files.includes('assets/js/private.json'));
  assert(!result.files.includes('assets/js/private.js'));
  assert(result.files.includes('assets/js/design-demo.js'));
  assert(DEMO_ASSETS.every(file=>result.files.includes(file)));
  assert(!result.files.includes('assets/video/neuroscience-demos/private.mp4'));
  assert(!result.files.some(file=>file.includes('.private')));
  await verifyRelease({source:root});
  await writeFile(resolve(root,'.public/.secret'),'private');
  await assert.rejects(verifyRelease({source:root}),/exactly the allowed files/);
  await packageSite(root);
  await writeFile(resolve(root,'.public/index.html'),'stale');
  await assert.rejects(verifyRelease({source:root}),/stale/);
  await symlink(resolve(root,'AGENTS.md'),resolve(root,'assets/leak.svg'));
  await assert.rejects(packageSite(root),/Symbolic link/);
});

test('offline SEO report finds no errors across PUBLIC_PAGES, sitemap, robots and llms', async () => {
  const report = await runSeoReport();
  assert.equal(report.online, false);
  assert.equal(report.pages.length, PUBLIC_PAGES.length);
  assert.deepEqual(report.errors, []);
});

test('SEO report flags metadata, heading, alt, em dash and llms drift', async () => {
  const page = PUBLIC_PAGES.find((entry) => entry.route === '/uslugi/wdrozenie-sap-ariba/');
  const html = await readFile(resolve(page.file), 'utf8');
  const broken = analysePage(page, html
    .replace('<h1', '<h1>Extra</h1><h1')
    .replace('</main>', '<img src="/x.png">\u2014</main>')
    .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="Other">'));
  for (const fragment of ['og:title', '<h1>', 'without alt', 'em dash']) {
    assert.ok(broken.errors.some((item) => item.includes(fragment)), fragment);
  }
  const original = analysePage(page, html);
  assert.ok(crossPageChecks([original, { ...original, page: { ...page, file: 'copy.html', route: '/copy/' } }]).errors.some((item) => item.startsWith('duplicate title')));
  const llms = analyseLlms('llms.txt', (await readFile(resolve('llms.txt'), 'utf8')).replace(`https://mamcarz.com${page.route}`, 'https://mamcarz.com/missing/'));
  assert.ok(llms.errors.some((item) => item.includes(page.route)));
  assert.ok(llms.errors.some((item) => item.includes('/missing/')));
});

const claudeDirectory = 'https://claude.ai/customize/plugins/id/a864a022-c7dd-4f98-9c10-155cc2b6a5b8%40anthropic-plugin-directory?via=directory';

test('both profiles lead to the localised Neuroscience Design example and its public sources', async () => {
  const repository = 'https://github.com/pawelmamcarz/neuroscience-design';
  const { facts } = JSON.parse(await readFile('content/site-facts.json', 'utf8'));
  const project = facts.filter(fact => fact.id.startsWith('portfolio.neuroscience_design'));
  for (const [lang, prefix, other] of [['pl', '', '/en'], ['en', '/en', '']]) {
    const profilePath = `${prefix}/o-mnie/index.html`.slice(1);
    const route = `${prefix}/neuroscience-design/`;
    const projectPath = route.slice(1) + 'index.html';
    const profile = await readFile(profilePath, 'utf8');
    const section = profile.match(/<section\b[^>]*id="neuroscience-design"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(section?.includes(`href="${route}"`), profilePath);
    const page = await readFile(projectPath, 'utf8');
    assert.ok(page.includes(`href="${other}/neuroscience-design/" class="nav-lang"`));
    assert.ok(page.includes(`href="${repository}"`));
    const skill = `${repository}/blob/main/skills/neuroscience-design`;
    assert.ok(page.includes(`href="${skill}/examples/scored-save-flow.md"`));
    assert.ok(page.includes(`href="${skill}/references/scientific-sources.md"`));
    const instructions = lang === 'pl' ? '/blob/main/README.pl.md#instalacja' : '#install';
    assert.ok(page.includes(`href="${repository}${instructions}"`));
    const demo = page.match(/<section\b[^>]*id="payment-example"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.equal(demo?.match(/<summary>/g)?.length, 3);
    const states = [...demo.matchAll(/<details( open)?>/g)];
    assert.deepEqual(states.map(match => Boolean(match[1])), [false, true, false]);
    for (const [file, html] of [[profilePath, section], [projectPath, page]]) {
      const expected = project.filter(fact => fact.surfaces.includes(file));
      assert.ok(expected.some(fact => fact.id === 'portfolio.neuroscience_design'));
      for (const fact of expected) {
        assert.equal(fact.status, 'approved');
        if (['portfolio.neuroscience_design.practice', 'portfolio.neuroscience_design.origin'].includes(fact.id)) {
          assert.equal(fact.source_type, 'owner_verified');
          assert.equal(fact.source_url, null);
          assert.deepEqual(fact.surfaces, ['neuroscience-design/index.html', 'en/neuroscience-design/index.html']);
        } else {
          assert.equal(fact.source_type, 'public_source');
          if (fact.id === 'portfolio.neuroscience_design.claude_directory') {
            assert.equal(fact.source_url, claudeDirectory);
            assert.equal(fact.value, claudeDirectory);
            assert.deepEqual(fact.surfaces, ['neuroscience-design/index.html', 'en/neuroscience-design/index.html']);
          } else {
            assert.ok(fact.source_url === repository || fact.source_url.startsWith(repository + '/'));
          }
        }
        assert.ok(html.includes(`data-fact-id="${fact.id}">${fact['display_' + lang]}<`), file + ' ' + fact.id);
      }
    }
  }
});

test('Neuroscience Design 3.0.0 links each plugin to the matching installation instructions', async () => {
  const repository = 'https://github.com/pawelmamcarz/neuroscience-design';
  for (const [prefix, readme, label] of [
    ['', '/blob/main/README.pl.md', 'Otwórz w Claude Directory'],
    ['en/', '', 'Open in Claude Directory']
  ]) {
    const page = await readFile(prefix + 'neuroscience-design/index.html', 'utf8');
    const hero = page.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0];
    assert.match(hero, /data-fact-id="portfolio\.neuroscience_design\.version">(?:Wersja|Version) 3\.0\.0</);
    assert.ok(hero.includes('href="#plugins"'));
    const section = page.match(/<section\b[^>]*id="plugins"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(section);
    const directoryLink = `href="${claudeDirectory}" data-fact-id="portfolio.neuroscience_design.claude_directory">${label}</a>`;
    assert.ok(!hero.includes(directoryLink), prefix + 'directory link belongs in installation');
    assert.ok(section.includes(directoryLink), prefix + 'installation directory link');
    for (const [name, anchor] of [['Codex', 'codex'], ['Grok Build CLI', 'grok-build-cli'], ['Claude Code', 'claude-code']]) {
      assert.ok(section.includes(`href="${repository}${readme}#${anchor}">${name}</a>`), prefix + name);
    }
    assert.ok(section.includes('data-fact-id="portfolio.neuroscience_design.grok_command">/neuroscience-design:audit</code>'));
    const description = page.match(/<meta name="description" content="([^"]+)"/)?.[1];
    for (const term of ['3.0.0', 'Codex', 'Grok Build', 'Claude Code']) assert.ok(description.includes(term));
  }
});

test('both project pages describe the Play the Bug gallery after the demos and link to it once', async () => {
  const gallery = 'https://pawelmamcarz.github.io/neuroscience-design/';
  const { facts } = JSON.parse(await readFile('content/site-facts.json', 'utf8'));
  const fact = facts.find(item => item.id === 'portfolio.neuroscience_design.gallery');
  assert.equal(fact.status, 'approved');
  assert.deepEqual(fact.surfaces, ['neuroscience-design/index.html', 'en/neuroscience-design/index.html']);
  const scope = facts.find(item => item.id === 'portfolio.neuroscience_design.scope');
  for (const [lang, prefix, label] of [
    ['pl', '', 'Otwórz galerię Play the Bug (EN)'],
    ['en', 'en/', 'Open the Play the Bug gallery']
  ]) {
    const file = prefix + 'neuroscience-design/index.html';
    const page = await readFile(file, 'utf8');
    const section = page.match(/<section class="design-review" id="gallery" aria-labelledby="gallery-title">[\s\S]*?<\/section>/)?.[0];
    assert.ok(section, file);
    assert.ok(page.indexOf('id="videos"') < page.indexOf(section) && page.indexOf(section) < page.indexOf('id="disclosure"'), file);
    assert.equal(page.match(/ id="gallery-title"/g)?.length, 1, file);
    assert.ok(section.includes(`data-fact-id="portfolio.neuroscience_design.gallery">${fact['display_' + lang]}</p>`), file);
    assert.ok(section.includes(`<a class="text-link" href="${gallery}">${label}</a>`), file);
    assert.equal(page.split(gallery).length, 2, file);
    // Both sentences give the same count of defects and the scope names the command.
    assert.ok(fact['display_' + lang].includes(lang === 'pl' ? 'siedem par' : 'seven pairs'), file);
    assert.ok(scope['display_' + lang].includes(lang === 'pl' ? 'siedmiu wad' : 'seven playable defects'), file);
    assert.ok(scope['display_' + lang].includes('npm run demo'), file);
    // The runner is not on npm yet, so neither page may suggest an npx command.
    assert.ok(!page.includes('npx'), file);
  }
});

test('the interactive demo is linked, labelled and loaded once on each project page', async () => {
  const script = `<script src="/assets/js/design-demo.js?v=${ASSET_CACHE_VERSION}" defer></script>`;
  for (const prefix of ['', 'en/']) {
    const file = prefix + 'neuroscience-design/index.html';
    const html = await readFile(file, 'utf8');
    assert.ok(html.includes('href="#demo"'), file);
    assert.ok(html.includes('<section class="design-demo" id="demo" aria-labelledby="demo-title">'), file);
    assert.equal(html.match(/ id="demo-title"/g)?.length, 1, file);
    assert.equal(html.split(script).length, 2, file);
  }
});

test('Save demo counts accepted clicks, blocks overlapping runs and cancels pending writes on reset', async () => {
  const script = await readFile('assets/js/design-demo.js', 'utf8');
  function button(clicks) {
    return {
      dataset: { clicks },
      addEventListener(name, fn) { this[name] = fn; },
      setAttribute(name, value) { this[name] = value; }
    };
  }
  const one = button('1'), two = button('2'), reset = button();
  const report = { textContent: 'double', dataset: { idle: 'idle', single: 'single', running: 'running' } };
  const labels = { ready: 'ready', pending: 'pending', saved: 'saved' };
  const forms = ['off', 'on'].map(guard => ({
    dataset: { guard },
    fields: { '.demo-state': {}, '[data-requests]': {}, '[data-writes]': {} },
    querySelector(selector) { return this.fields[selector]; }
  }));
  const actions = { hidden: true, querySelectorAll: () => [one, two], querySelector: () => reset };
  const demo = {
    querySelectorAll: () => forms,
    querySelector: selector => ({
      '.demo-actions': actions, '.demo-readout': { dataset: labels }, '[role="status"]': report
    })[selector]
  };
  // Advance simulated time deterministically without opening a browser or waiting for timers.
  let now = 0;
  const timers = new Set();
  function advance(ms) {
    const end = now + ms;
    while (timers.size) {
      const first = [...timers].sort((a, b) => a.at - b.at)[0];
      if (first.at > end) break;
      timers.delete(first);
      now = first.at;
      first.fn();
    }
    now = end;
  }
  const backToTop = { hidden: false };
  let onIntersection;
  runInNewContext(script, {
    document: { querySelector: selector => selector === '.design-demo' ? demo : null, getElementById: () => backToTop },
    IntersectionObserver: class {
      constructor(fn) { onIntersection = fn; }
      observe(target) { assert.equal(target, demo); }
    },
    setTimeout(fn, delay) {
      const id = { fn, at: now + delay };
      timers.add(id);
      return id;
    },
    clearTimeout(id) { timers.delete(id); }
  });
  const values = selector => forms.map(form => form.fields[selector].textContent);
  const writes = () => values('[data-writes]');
  onIntersection([{ isIntersecting: true }]);
  assert.equal(backToTop.hidden, true);
  onIntersection([{ isIntersecting: false }]);
  assert.equal(backToTop.hidden, false);
  assert.equal(actions.hidden, false);
  assert.deepEqual(writes(), ['0', '0']);
  two.click();
  one.click();
  advance(150);
  assert.equal(one['aria-disabled'], 'true');
  assert.deepEqual(values('[data-requests]'), ['2', '1']);
  assert.deepEqual(writes(), ['0', '0']);
  advance(750);
  assert.deepEqual(values('.demo-state'), ['pending', 'saved']);
  advance(150);
  assert.deepEqual(writes(), ['2', '1']);
  assert.equal(report.textContent, 'double');
  assert.equal(one['aria-disabled'], 'false');
  two.click();
  advance(50);
  reset.click();
  advance(1200);
  assert.deepEqual(writes(), ['0', '0']);
  assert.equal(report.textContent, 'idle');
  two.click();
  advance(250);
  reset.click();
  one.click();
  advance(1100);
  assert.deepEqual(values('[data-requests]'), ['1', '1']);
  assert.deepEqual(writes(), ['1', '1']);
  assert.equal(report.textContent, 'single');
  assert.equal(timers.size, 0);
});

test('both project pages introduce the author’s experience and research before the simulation', async () => {
  for (const prefix of ['', 'en/']) {
    const page = await readFile(prefix + 'neuroscience-design/index.html', 'utf8');
    const intro = page.match(/<section class="design-review" aria-labelledby="design-origin">[\s\S]*?<\/section>/)?.[0];
    assert.ok(intro && page.indexOf(intro) < page.indexOf('id="demo"'));
    assert.ok(intro.includes('<h2 id="design-origin">'));
    assert.ok(intro.includes('data-fact-id="portfolio.neuroscience_design.practice"'));
    assert.ok(intro.includes('data-fact-id="portfolio.neuroscience_design.origin"'));
    assert.match(intro, prefix ? /spent my life designing interfaces/ : /całe życie/);
    assert.match(intro, prefix ? /research/ : /badań/);
  }
});
