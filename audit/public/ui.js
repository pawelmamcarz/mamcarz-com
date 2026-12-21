import {review} from './review.js'
const en=new URLSearchParams(location.search).get('lang')==='en'
const t=(pl,eng)=>en?eng:pl
const $=id=>document.getElementById(id)
const put=(id,v)=>$(id).textContent=v
const node=(tag,value='')=>{const el=document.createElement(tag);el.textContent=value;return el}
document.documentElement.lang=t('pl','en')
$('lang').href=t('/?lang=en','/')
for(const [id,p,e] of [
 ['lang','EN','PL'],
 ['intro','Bezpłatny przegląd UX','Free UX review'],
 ['title','Co może utrudniać korzystanie z Twojej strony?','Where could visitors get stuck?'],
 ['subtitle','Porównaj widok telefonu i komputera. Zobacz do trzech problemów, sposób ich sprawdzenia i gotowy prompt dla agenta.','Compare phone and desktop layouts. Get up to three findings, a test for each and a prompt for your coding agent.'],
 ['label','Adres publicznej strony HTTPS','Public HTTPS page'],
 ['permission','Mam prawo zlecić analizę tej strony i zgadzam się na pobranie jej publicznego HTML i CSS. Adres nie zawiera prywatnych danych.','I have permission to review this page and agree to fetch its public HTML and CSS. The URL contains no private data.'],
 ['start','Sprawdź stronę →','Review page →'],
 ['demo','Wypróbuj na przykładowej stronie','Try a sample page'],
 ['how','Jak działa analiza i co zapisujemy?','What gets checked and stored?'],
 ['explain','Cloudflare pobiera podany adres i do pięciu arkuszy CSS z tej samej domeny. Nie podawaj parametrów, prywatnych ścieżek ani danych logowania. Przeglądarka porównuje statyczne układy 390 i 1440 px bez skryptów witryny, obrazów i zewnętrznych fontów. IP służy do ograniczenia liczby prób. Statystyki obejmują tylko nazwy zdarzeń, np. ukończenie analizy i kliknięcie instalacji. Nie zapisujemy treści ani adresu strony w raporcie analitycznym.','Cloudflare retrieves the URL and up to five same-origin stylesheets. Omit parameters, private paths and credentials. Your browser compares static layouts at 390 and 1440 px without site scripts, images or external fonts. IP addresses are used for rate limiting. Analytics count events such as review completion and installation clicks without recording page content or the submitted URL.'],
 ['next','Następny krok','Next step'],
 ['try','Sprawdź to w swoim kodzie','Check this in your code'],
 ['howto','Zainstaluj bezpłatny skill Neuroscience Design. Otwórz projekt w nowej sesji, wybierz skill i wklej poniższy prompt.','Install the free Neuroscience Design skill. Open your project in a new session, select the skill and paste this prompt.'],
 ['copy','Kopiuj prompt','Copy prompt'],
 ['scope','Zakres przeglądu','Review coverage'],
 ['pdf','Drukuj lub zapisz PDF','Print or save PDF'],
 ['star','☆ Dodaj gwiazdkę na GitHubie','☆ Star on GitHub'],
 ['foot','Neuroscience Design · 8 kontroli bez AI','Neuroscience Design · 8 rule-based checks']
])put(id,t(p,e))
const rules=[
 ['overflow','',t('Poziome przewijanie','Horizontal scrolling'),t('Nadmiar szerokości w px','Extra width in pixels'),t('Część treści może wymagać przesuwania strony w bok.','Some content may require sideways scrolling.'),t('Znajdź najszerszy element i sprawdź jego minimalną szerokość. Zachowaj przewijanie tabel, jeśli jest potrzebne.','Inspect the widest element and its minimum width. Preserve scrolling inside tables when needed.'),t('Przy 390 px dotrzyj do głównej akcji bez przewijania całej strony w bok.','At 390 px, reach the primary action without scrolling the whole page sideways.')],
 ['labels','fields',t('Etykiety pól','Field labels'),t('Pola bez wykrytej etykiety','Fields with no detected label'),t('Po rozpoczęciu pisania może zniknąć jedyna wskazówka.','Typing may hide the only instruction.'),t('Dodaj trwałą etykietę powiązaną z polem.','Associate a persistent label with each field.'),t('Wpisz wartość i sprawdź nazwę pola w czytniku ekranu.','Type a value and check its field name in a screen reader.')],
 ['actions','controls',t('Nazwy akcji','Action names'),t('Akcje bez wykrytej nazwy','Actions with no detected name'),t('Przed kliknięciem trudno przewidzieć rezultat.','The outcome may be hard to predict.'),t('Nadaj kontrolce nazwę opisującą skutek.','Label the control with its outcome.'),t('Przejdź do elementu klawiszem Tab i sprawdź nazwę dostępną.','Tab to the control and check its accessible name.')],
 ['links','anchors',t('Cele linków','Link destinations'),t('Różne cele ogólnych linków','Distinct destinations with generic labels'),t('Poza kontekstem odnośniki mogą brzmieć identycznie.','Links may be indistinguishable out of context.'),t('Dodaj do nazwy odnośnika temat lub produkt.','Include the subject or product in the link label.'),t('Odczytaj same nazwy linków i wskaż ich cele.','Predict each destination from the link list alone.')],
 ['viewport','',t('Widok mobilny','Mobile viewport'),t('Brak deklaracji viewport','Missing viewport declaration'),t('Telefon może pomniejszyć widok.','Phones may scale the page down.'),t('Sprawdź width=device-width i zachowaj powiększanie.','Check width=device-width and keep zoom enabled.'),t('Zweryfikuj czytelność na prawdziwym telefonie.','Check readability on a real phone.')],
 ['small','controls',t('Małe cele dotykowe','Small touch targets'),t('Elementy mniejsze niż 24 × 24 px w obu wymiarach','Controls below 24 × 24 px in both dimensions'),t('Sąsiedni element może przejąć dotknięcie.','An adjacent control may receive an unintended tap.'),t('Sprawdź odstępy i wyjątki dla linków w tekście przed powiększeniem celu.','Check spacing and inline link exceptions before enlarging the target.'),t('Spróbuj dotknąć obu sąsiednich celów jedną ręką.','Try both adjacent controls one-handed.')],
 ['heading','',t('Główny nagłówek','Main heading'),t('Brak widocznego tekstu h1','No visible h1 text'),t('Trudniej ustalić temat strony z listy nagłówków.','The heading list may omit the page topic.'),t('Zweryfikuj nagłówek po uruchomieniu skryptów.','Inspect the heading after scripts run.'),t('Odszukaj cel strony na liście nagłówków.','Find the page purpose in the heading list.')],
 ['alt','images',t('Opisy obrazów','Image alternatives'),t('Obrazy bez atrybutu alt','Images missing alt'),t('Znaczenie ilustracji może być niedostępne.','An illustration’s meaning may be lost.'),t('Opisz treść. Dla dekoracji użyj pustego alt.','Describe informative images and use empty alt for decoration.'),t('Czy bez obrazów nadal da się wykonać zadanie?','Can the task be completed without images?')]
]
let sample=false
const event=name=>{if(!sample)fetch('/event/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:"{}",keepalive:true}).catch(()=>{})}
function show(data){
 const rows=data.results
 put('kind',sample?t('Przykład · zapisy na warsztaty','Example · workshop signup'):t('Przegląd publicznej strony','Public page review'))
 put('site',sample?t('Pracownia','Studio'):data.host)
 $('metrics').replaceChildren()
 for(const r of rows){
 const box=node('div');box.className='metric'
 box.append(node('b',(r.width===390?t('Telefon','Phone'):t('Komputer','Desktop'))+' · '+r.width+' px'),node('span',t('Linki: ','Links: ')+r.anchors+t(' · Pola: ',' · Fields: ')+r.fields));$('metrics').append(box)
 }
 const hits=[]
 $('checks').replaceChildren();$('findings').replaceChildren()
 for(const [key,base,title,evidence,risk,fix,test] of rules){
 const relevant=rows.filter(r=>(key!=='small'||r.width===390)&&(!base||r[base]))
 const flags=relevant.filter(r=>r[key]>(key==='links'||key==='overflow'?1:0))
 const result=flags.map(r=>r.width+' px → '+r[key]).join(' · ')
 const c=node('div');c.className='check';c.append(node('span',title),node('span',result||(relevant.length?t('Bez sygnału','No flag'):t('Brak elementów','No elements'))));$('checks').append(c)
 if(!flags.length||hits.length>=3)continue
 const a=node('article'),left=node('div'),right=node('div')
 left.append(node('small','0'+(hits.length+1)+' / '+flags.map(r=>r.width+' px').join(' + ')),node('h3',title))
 const example=flags[0].where?.[key]
 const fact=evidence+' ('+result+')'+(example?t('. Przykład w kolejności HTML: ','. Example in HTML order: ')+example:'')
 for(const [label,val] of [[t('Pomiar','Evidence'),fact],[t('Ryzyko','Risk'),risk],[t('Poprawka','Fix'),fix],[t('Test','Test'),test]]){
 const p=node('p');p.append(node('strong',label+'. '),val);right.append(p)
 }
 a.append(left,right);$('findings').append(a);hits.push(fact+'. '+test)
 }
 const manual=t('Sprawdź, czy po powrocie z podstrony da się wznowić zadanie.','Check whether the task can be resumed after returning from a detail page.')
 put('summary',hits.length?t('Do sprawdzenia w kodzie: ','Priority checks: ')+hits.length:t('Brak sygnałów w badanym zakresie. ','No flags within scope. ')+manual)
 put('limits',(rows.some(r=>r.sparse)?t('Mało treści w HTML. Wynik może obejmować tylko szkielet aplikacji. ','Sparse HTML. The result may cover only an app shell. '):'')+t('Pominięte skrypty: ','Excluded scripts: ')+data.scripts+t('. Pominięte arkusze CSS: ','. Skipped stylesheets: ')+data.skipped+t('. Symulacja bez obrazów i fontów sieciowych. Nie sprawdzono działania formularzy, backendu ani zgodności z WCAG.','. Simulation excludes images and web fonts. Form behavior, backend and WCAG conformance were not tested.'))
 $('prompt').value=t('Użyj Neuroscience Design w trybie audit. Sprawdź w kodzie widok dla ','Use Neuroscience Design in audit mode. Review the code for ')+(sample?t('przykładowego formularza warsztatów','the sample workshop form'):data.host)+t(' przy 390 i 1440 px. Potraktuj pomiary jako hipotezy. Oddziel obserwacje od przypuszczeń. Podaj plik, minimalną zmianę i test. Nie zmieniaj kodu.',' at 390 and 1440 px. Treat measurements as hypotheses. Separate observations from assumptions. Identify the file, minimal fix and test. Leave code unchanged.')+'\n'+(hits.length?hits.join('\n'):manual)
 put('feedback','');$('report').hidden=false;$('site').focus()
}
async function run(demo){
 sample=demo;$('report').hidden=true
 for(const id of ['start','demo','consent','url'])$(id).disabled=true
 put('status',t('Porównuję układ na dwóch szerokościach…','Comparing two viewport widths…'))
 try{
 event('audit_started')
 const data=await review(demo,$('url').value.trim(),$('consent').checked)
 show(data);event('audit_completed');put('status','')
 }catch(e){put('status',['429','409'].includes(e.message)?t('Serwer jest zajęty. Spróbuj za minutę.','Busy. Try again in a minute.'):t('Nie udało się sprawdzić strony. Podaj publiczny adres HTTPS bez parametrów. Witryna może blokować pobieranie.','Unable to review this page. Use a public HTTPS address without parameters. The site may block retrieval.'))}
 finally{for(const id of ['start','demo','consent','url'])$(id).disabled=false}
}
$('scan').onsubmit=e=>{e.preventDefault();run(false)}
$('url').oninput=()=>{$('consent').checked=false;$('report').hidden=true;put('status','')}
$('demo').onclick=()=>run(true)
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('prompt').value);event('prompt_copied');put('feedback',t('Skopiowano prompt.','Prompt copied.'))}catch{$('prompt').select();put('feedback',t('Użyj skrótu kopiowania.','Use your copy shortcut.'))}}
$('pdf').onclick=()=>{event('report_requested');window.print()}
for(const id of ['claude','codex','star','github'])$(id).onclick=()=>event(['claude','codex'].includes(id)?'install_clicked':'github_clicked')
