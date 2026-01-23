# SISTEM ZA UPRAVLJANJE PROJEKTIMA I TASKOVIMA

## 1. UVOD

U današnjem digitalnom dobu, efikasno upravljanje projektima i zadacima predstavlja ključni faktor uspeha u bilo kom poslovnom okruženju. Složenost modernih organizacija zahteva sofisticirane alate koji omogućavaju timovima da praće napredak, koordinišu aktivnosti i održavaju transparentnost kroz sve faze projekta. Međutim, većina postojećih rešenja na tržištu, iako funkcionalno moćna, često zanemaruje aspekt korisničkog iskustva, što rezultuje složenim interfejsima koji mogu da ometaju produktivnost timova.

Ovaj diplomski rad predstavlja razvoj kompletnog web-based sistema za upravljanje projektima i taskovima, dizajniranog sa fokusom na jednostavnost korišćenja i intuitivno korisničko iskustvo. Aplikacija je razvijena kao alternativa postojećim komercijalnim rešenjima poput Jira, Trello i Linear-a, koja zadržava sve ključne funkcionalnosti potrebne za efikasno upravljanje projektima, ali sa značajno pojednostavljenim korisničkim interfejsom. Iako su postojeća rešenja korišćena kao uzor za razvoj, ideja je bila da se proizvede unikatan način rada i interfejs, dovoljno jednostavan za svakog korisnika. Glavna filozofija dizajna je "jednostavnost bez kompromitovanja funkcionalnosti" - svaka funkcionalnost je implementirana tako da bude intuitivna i pristupačna korisnicima različitih tehničkih nivoa.

Motivacija rada proističe iz potrebe za kreiranjem alata koji će biti pristupačan širokom spektru korisnika - od malih timova do srednjih organizacija - bez kompromitovanja funkcionalnosti. Postojeća rešenja na tržištu, iako moćna, često imaju previše složene interfejse koji mogu da ometaju produktivnost manjih timova ili korisnika koji ne zahtevaju napredne funkcionalnosti. Ova aplikacija pokušava da reši ovaj problem kroz pažljivo dizajniran korisnički interfejs koji prioritizuje čistu vizuelnu hijerarhiju i brz pristup najčešće korišćenim funkcionalnostima.

Ciljevi rada uključuju razvoj kompletnog full-stack web aplikacije za upravljanje projektima koja kombinuje modernu tehnologiju sa intuitivnim dizajnom. Implementacija modernih web tehnologija i projektnih uzoraka omogućava kreiranje skalabilne i održive aplikacije. Kreiranje intuitivnog korisničkog interfejsa sa fokusom na jednostavnost predstavlja ključni cilj, dok integracija sa eksternim servisima kao što je Slack poboljšava komunikaciju unutar timova. Implementacija naprednih funkcionalnosti kao što su Gantt dijagrami i analitika pruža korisnicima potrebne alate za praćenje napretka projekata.

Struktura rada je organizovana u sedam glavnih sekcija koje sistematski pristupaju analizi problema i predstavljanju rešenja. Nakon ovog uvoda, u sekciji 2 analiziraju se postojeća rešenja na tržištu i njihove karakteristike, sa posebnim fokusom na komparativnu analizu koja ističe prednosti ovog pristupa. Sekcija 3 detaljno opisuje korišćene tehnologije i njihovu primenu u sistemu, objašnjavajući zašto je svaka tehnologija izabrana i kako doprinosi celokupnoj arhitekturi. Sekcija 4 fokusira se na arhitekturu i strukturu sistema, dok se u sekciji 5 analiziraju implementirani projektni uzorci. Sekcija 6 opisuje funkcionalnosti sistema, a rad se završava zaključkom u sekciji 7 koji sumira postignute rezultate i ukazuje na buduće pravce razvoja.

## 2. PREGLED POSTOJEĆIH REŠENJA

### 2.1 Analiza komercijalnih alata za upravljanje projektima

Trenutno tržište alata za upravljanje projektima i taskova je veoma raznovrsno, sa brojnim komercijalnim rešenjima koja se razlikuju po funkcionalnostima, cenovnom modelu i ciljnoj grupi korisnika. Ova sekcija analizira najznačajnije predstavnike ove kategorije softvera, ističući njihove prednosti i nedostatke u kontekstu korisničkog iskustva i funkcionalnosti. Analiza je posebno fokusirana na aspekte koji su relevantni za dizajn naše aplikacije, uključujući jednostavnost korišćenja, funkcionalnu pokrivenost i pristupačnost različitim tipovima korisnika.

#### 2.1.1 Atlassian Jira

Jira predstavlja jedan od najpopularnijih alata za upravljanje projektima, posebno u IT industriji, i razvijen je od strane Atlassian-a kao fleksibilna platforma koja podržava različite metodologije upravljanja projektima uključujući Agile i Scrum. Aplikacija je dizajnirana sa fokusom na maksimalnu funkcionalnost i prilagodljivost, što je rezultovalo moćnim alatom koji može da se prilagodi najrazličitijim potrebama organizacija. Međutim, ova kompleksnost često dolazi po cenu korisničkog iskustva, jer interfejs može biti preopterećen opcijama i funkcionalnostima koje nisu potrebne svim korisnicima.

Ključne karakteristike Jira-e uključuju napredni workflow sistem sa prilagodljivim statusima i prelazima, moćni sistem za praćenje bugova i issue management, ekstenzivne integracije sa drugim alatima kao što su Confluence i Bitbucket, naprednu reporting i analitiku funkcionalnost, kao i custom fields i konfigurabilne ekrane. Prednosti ovog pristupa su visoka fleksibilnost i prilagodljivost, moćne automatske funkcionalnosti, dobra podrška za velike timove i složene projekte, i ekstenzivna ekosistema dodataka. Nedostaci uključuju složen interfejs koji zahteva obuku, visoku cenu za manje timove, preopterećenost funkcionalnostima za jednostavne projekte, i sporiji setup i konfiguraciju.

#### 2.1.2 Trello

Trello, koji je sada deo Atlassian portfolija, predstavlja vizuelno orijentisan alat baziran na Kanban metodologiji, dizajniran sa fokusom na jednostavnost i intuitivnost korišćenja. Aplikacija je kreirana sa idejom da vizuelni pristup upravljanju taskovima može značajno da poboljša produktivnost timova, posebno onih koji rade na kreativnim ili iterativnim projektima. Trello je postao popularan zbog svoje jednostavnosti, ali je istovremeno kritikovan zbog ograničenih naprednih funkcionalnosti.

Ključne karakteristike Trello-a uključuju kartice i board sistem za vizuelno upravljanje, Power-Ups za proširenje funkcionalnosti, kolaborativne funkcionalnosti u realnom vremenu, mobilnu aplikaciju, i integracije sa popularnim alatima. Prednosti su izuzetno intuitivan interfejs, brza implementacija i početak rada, dobra podrška za manje timove, i vizuelno privlačan dizajn. Nedostaci uključuju ograničene napredne funkcionalnosti, nedostatak složenih workflow-ova, ograničenu analitiku i reporting, i zavisnost od Power-Ups za napredne funkcionalnosti.

#### 2.1.3 Linear

Linear je relativno novi alat dizajniran specifično za software development timove, sa fokusom na brzinu i efikasnost u upravljanju taskovima i bugovima. Aplikacija je kreirana od strane tima koji je prethodno radio na Google-u i Atlassian-u, sa ciljem da reši probleme koje su identifikovali u postojećim alatima za upravljanje projektima. Linear se ističe svojom brzinom i modernim dizajnom, ali je ograničen na software development projekte.

Ključne karakteristike Linear-a uključuju brz i responsive interfejs, keyboard shortcuts za brže korišćenje, automatsko grupiranje i organizovanje taskova, integracije sa Git repozitorijumima, i napredne filter i search funkcionalnosti. Prednosti su izuzetno brz i responsive dizajn, optimizacija za developer timove, moćne keyboard shortcuts, i dobra Git integracija. Nedostaci uključuju ograničenost na software development, manju fleksibilnost za druge tipove projekata, relativno novi status na tržištu, i ograničenu customizaciju.

#### 2.1.4 Asana

Asana je sveobuhvatan alat za upravljanje projektima koji kombinuje task management sa tim kolaboracijom i komunikacijom, dizajniran da bude balans između jednostavnosti i funkcionalnosti. Aplikacija je kreirana od strane osnivača Facebook-a sa ciljem da poboljša produktivnost timova kroz bolju organizaciju i komunikaciju. Asana pokušava da reši problem fragmentacije komunikacije kroz integraciju task management-a sa tim kolaboracijom.

Ključne karakteristike Asane uključuju kombinaciju task management-a i tim komunikacije, različite prikaze uključujući listu, board, kalendar i timeline, napredne automatske funkcionalnosti, integracije sa popularnim alatima, i mobile aplikacije. Prednosti su dobra balansa između funkcionalnosti i jednostavnosti, moćne automatske funkcionalnosti, dobra podrška za različite tipove projekata, i integrisana komunikacija. Nedostaci uključuju moguću preopterećenost za jednostavne projekte, složeniji setup od Trello-a, ograničenu customizaciju workflow-ova, i visoku cenu za veće timove.

### 2.2 Komparativna analiza sa ovim rešenjem

Ova aplikacija je dizajnirana da adresira glavne nedostatke postojećih rešenja, posebno u oblasti korisničkog iskustva i jednostavnosti korišćenja. Analiza pokazuje da postoji jasna podela između jednostavnih alata kao što je Trello i moćnih enterprise rešenja kao što je Jira, dok ova aplikacija pokušava da pronađe balans između ova dva pristupa. Glavna filozofija je zadržavanje jednostavnosti korišćenja dok se pružaju sve potrebne funkcionalnosti za efikasno upravljanje projektima.

#### 2.2.1 Jednostavnost korisničkog interfejsa

Dok se Jira i Asana fokusiraju na maksimalnu funkcionalnost što često rezultuje preopterećenim interfejsom, ova aplikacija prioritizuje čist i intuitivan dizajn gde korisnici mogu da pristupe svim ključnim funkcionalnostima bez potrebe za dodatnu obuku ili istraživanje kroz složene menije. Minimalistički dizajn sa jasnom vizuelnom hijerarhijom omogućava korisnicima da se fokusiraju na svoj rad umesto na učenje kako da koriste alat. Konzistentan korisnički interfejs kroz sve sekcije aplikacije pruža predvidljivo iskustvo koje značajno smanjuje kognitivno opterećenje korisnika. Brz pristup najčešće korišćenim funkcionalnostima je osiguran kroz pažljivo dizajniranu navigaciju i dashboard, dok responsive dizajn optimizovan za sve uređaje omogućava produktivnost bez obzira na platformu.

#### 2.2.2 Pokrivenost ključnih funkcionalnosti

Iako ova aplikacija nije namenjena za ekstremno složene enterprise projekte, pokriva sve osnovne potrebe za upravljanje projektima bez kompromitovanja jednostavnosti korišćenja. Implementirane funkcionalnosti uključuju upravljanje projektima sa statusima i datumima, task management sa prioritetima i dodeljivanjem, tim management i korisničke uloge, notifikacije i aktivnost log, Gantt dijagrame za vizuelizaciju projekata, Slack integraciju za komunikaciju, i analitiku i izveštavanje. Svaka funkcionalnost je implementirana sa fokusom na intuitivnost, što znači da korisnici mogu da počnu da koriste aplikaciju odmah bez dodatne obuke ili istraživanja.

#### 2.2.3 Ciljna grupa i pristupačnost

Ova aplikacija je optimizovana za male do srednje timove (5-50 članova) koji traže jednostavnost bez kompromitovanja funkcionalnosti. Ova ciljna grupa uključuje organizacije koje ne zahtevaju ekstremno složene workflow-ove, ali ipak trebaju sve osnovne funkcionalnosti za efikasno upravljanje projektima. Korisnici koji cene intuitivnost pre kompleksnosti predstavljaju idealnu ciljnu grupu, jer ova aplikacija je dizajnirana da bude pristupačna korisnicima različitih tehničkih nivoa. Ovo je posebno važno za timove koji se sastoje od korisnika sa različitim pozadinama i nivoima tehničkog znanja.

#### 2.2.4 Tehnička prednost i fleksibilnost

Za razliku od komercijalnih rešenja koja su često "black box" sistemi, ova aplikacija je open-source i potpuno prilagodljiva, što omogućava organizacijama da je hostuju na svojim serverima, prilagode prema svojim potrebama i integrišu sa postojećim sistemima. Ova fleksibilnost je posebno važna za organizacije koje imaju specifične zahteve ili postojeće sisteme sa kojima treba da se integriše aplikacija. Dodatno, mogućnost prilagođavanja omogućava organizacijama da evoluiraju aplikaciju prema svojim rastućim potrebama bez potrebe za prelazak na druge platforme.

### 2.3 Zaključak pregleda postojećih rešenja

Analiza postojećih rešenja pokazuje da postoji jasna podela između jednostavnih alata i moćnih enterprise rešenja, dok ova aplikacija pokušava da pronađe balans između ova dva pristupa zadržavajući jednostavnost korišćenja dok pruža sve potrebne funkcionalnosti za efikasno upravljanje projektima. Glavna prednost ovog rešenja leži u fokusu na korisničko iskustvo i intuitivnost, što čini aplikaciju pristupačnom širokom spektru korisnika bez obzira na njihovo tehničko znanje ili prethodno iskustvo sa alatima za upravljanje projektima. Ova filozofija dizajna, kombinovana sa modernom tehnologijom i pažljivo implementiranim funkcionalnostima, pozicionira ovu aplikaciju kao konkurentnu alternativu postojećim rešenjima na tržištu.

## 3. PREGLED KORIŠĆENIH TEHNOLOGIJA

### 3.1 Backend tehnologije

Backend deo aplikacije je izgrađen koristeći moderne JavaScript tehnologije koje omogućavaju brz razvoj, efikasno rukovanje asinhronim operacijama i skalabilnu arhitekturu. Izbor tehnologija je vođen potrebom za kreiranje robustnog API-ja koji može da podrži real-time funkcionalnosti, integracije sa eksternim servisima i efikasno rukovanje velikim količinama podataka. Svi backend alati su odabrani sa fokusom na developer experience, održivost koda i mogućnost budućeg proširivanja funkcionalnosti.

#### 3.1.1 Server-side runtime i web framework

Node.js je izabran kao server-side runtime na osnovu potrebe za efikasnim rukovanjem asinhronim operacijama i mogućnosti korišćenja istog programskog jezika na frontend i backend strani. Event-driven arhitektura Node.js-a je posebno korisna za real-time funkcionalnosti kao što su notifikacije i live updates, dok NPM (Node Package Manager) ekosistem pruža ogromnu biblioteku dostupnih modula za različite funkcionalnosti. Ova karakteristika omogućava timu da koristi iste konvencije koda, biblioteke i alate kroz celu aplikaciju, što značajno poboljšava produktivnost razvoja i smanjuje kompleksnost održavanja.

Express.js je korišćen kao minimalistički web framework koji pruža robustan set funkcionalnosti za razvoj REST API-ja. Framework je izabran zbog svoje jednostavnosti, fleksibilnosti i široke podrške u JavaScript zajednici. Express omogućava elegantno rukovanje HTTP zahtevima kroz middleware sistem koji se koristi za autentifikaciju, CORS handling, body parsing i error handling. Routing sistem omogućava organizovano rukovanje API endpoint-ima, dok static file serving funkcionalnost služi za serviranje frontend aplikacije u produkciji.

Struktura backend direktorijuma prati MVC (Model-View-Controller) arhitekturu sa jasnom separacijom odgovornosti. Ova struktura omogućava modularan pristup razvoju gde svaki direktorijum ima specifičnu ulogu u arhitekturi aplikacije, uključujući konfiguraciju baze podataka, kontrolere za rukovanje HTTP zahtevima, middleware za autentifikaciju, modele za bazu podataka, API rute definicije i servise za poslovnu logiku.

#### 3.1.2 Baza podataka i objektno-dokumentno mapiranje

MongoDB je izabran kao glavna baza podataka zbog svoje fleksibilne šeme koja je idealna za različite tipove projekata i taskova koji se mogu značajno razlikovati u strukturi i zahtevima. NoSQL pristup omogućava efikasno čuvanje složenih hijerarhijskih struktura podataka bez potrebe za normalizacijom koja je karakteristična za relacione baze podataka. JSON-like dokumenti pružaju prirodnu integraciju sa JavaScript/TypeScript kodom, dok horizontalno skaliranje kroz sharding omogućava rast aplikacije sa povećanjem broja korisnika i podataka.

Mongoose je korišćen kao ODM (Object Document Mapper) biblioteka koja pruža elegantan način za rad sa MongoDB-om u Node.js aplikacijama. Biblioteka omogućava definisanje šema sa validacijom, middleware funkcionalnostima i statičkim metodama koje pojednostavljuju rad sa podacima. Mongoose pruža type safety kroz definisanje modela, automatsko rukovanje veza između kolekcija kroz populate funkcionalnost, i moćne query metode koje omogućavaju složene pretrage i filtriranje podataka. Dodatno, biblioteka pruža ugrađenu podršku za indeksiranje, TTL (Time To Live) funkcionalnosti i aggregation framework koji je posebno koristan za analitičke funkcionalnosti aplikacije.

#### 3.1.3 Autentifikacija i bezbednost

JWT (JSON Web Tokens) je korišćen za autentifikaciju korisnika i održavanje sesija kroz pristup bez čuvanja stanja koji je idealan za REST API arhitekturu. Tokovi se generišu nakon uspešne prijave i sadrže enkodovane informacije o korisniku koje se koriste za autorizaciju API zahteva. Ovaj pristup omogućava skalabilnost jer server ne mora da čuva informacije o sesijama, dok istovremeno pruža sigurnost kroz digitalno potpisane tokove koji se ne mogu falsifikovati bez poznavanja tajnog ključa.

Bezbednosni aspekti aplikacije uključuju hashovanje lozinki koristeći bcrypt algoritam, validaciju svih ulaznih podataka na server strani, i implementaciju CORS (Cross-Origin Resource Sharing) politika koje kontrolišu pristup API-ju. Middleware sistem omogućava centralizovano rukovanje autentifikacijom kroz sve zaštićene rute, dok middleware za rukovanje greškama pruža konzistentno rukovanje greškama kroz celu aplikaciju. Dodatno, implementirana je funkcionalnost ograničavanja brzine zahteva koja sprečava zloupotrebu API-ja i zaštitu od uobičajenih web napada.

#### 3.1.4 API dokumentacija i Swagger

Swagger (OpenAPI) je implementiran za automatsko generisanje i prikaz interaktivne API dokumentacije. Swagger/OpenAPI predstavlja industrijski standard za opis i dokumentaciju REST API-jeva, omogućavajući programerima da lakše razumeju, testiraju i integrišu se sa API-jem bez potrebe za čitanje izvornog koda. Implementacija koristi swagger-jsdoc biblioteku koja automatski generiše OpenAPI specifikaciju na osnovu JSDoc komentara u kodovima kontrolera i ruta.

Dokumentacija je dostupna na `/api-docs` endpointu i pruža interaktivni Swagger UI interfejs gde korisnici mogu da vide sve dostupne endpointe, testiraju API pozive direktno iz browsera, i pogledaju primere request i response formata. Svaki endpoint ima detaljno objašnjenje svog načina rada, parametara koji su potrebni, mogućih response kodova i primera upotrebe. Konfiguracija uključuje definisanje šema za sve glavne entitete u sistemu (User, Organization, Project, Task, Team, Notification), omogućavajući Swagger-u da generiše kompletnu dokumentaciju koja omogućava razumevanje strukture podataka.

Dodatno, Swagger konfiguracija uključuje definisanje security shema za JWT bearer token i cookie-based autentifikaciju, omogućavajući interaktivno testiranje zaštićenih endpointa direktno iz Swagger UI-ja. Ova implementacija značajno poboljšava developer experience omogućavajući programerima da brzo upoznaju API, testiraju funkcionalnosti bez potrebe za pisanje posebnih test skripti, i integrišu sa API-jem poznavajući tačnu strukturu zahteva i odgovora. Automatsko generisanje dokumentacije osigurava da dokumentacija uvek odgovara aktuelnoj implementaciji API-ja, eliminišući problem zastarele dokumentacije.

### 3.2 Frontend tehnologije

Frontend deo aplikacije je izgrađen koristeći Angular framework koji pruža robustnu platformu za kreiranje SPA aplikacija sa fokusom na tipizaciju, modularnost i održivost koda. Izbor Angular-a je vođen potrebom za kreiranje skalabilne aplikacije koja može da se proširuje sa novim funkcionalnostima bez kompromitovanja postojećeg koda. TypeScript je korišćen kroz celu frontend aplikaciju za poboljšanje kvaliteta koda, dok RxJS pruža moćne alate za reaktivno programiranje i upravljanje stanjem.

#### 3.2.1 Frontend framework i komponentna arhitektura

Angular je izabran kao glavni frontend framework zbog svoje robustnosti, ugrađene TypeScript podrške i ekstenzivnog ekosistema koji pruža sve potrebne alate za razvoj enterprise aplikacija. Framework pruža moćan sistem ubrizgavanja zavisnosti koji omogućava elegantno upravljanje zavisnostima kroz celu aplikaciju, dok reaktivni formulari pružaju sofisticiran sistem za rukovanje formama sa validacijom i rukovanjem greškama. Komponentna arhitektura omogućava kreiranje modularnog i ponovno upotrebljivog koda koji je lak za održavanje i testiranje.

Standalone komponente su korišćene kroz aplikaciju za pojednostavljenje strukture i poboljšanje performansi, dok lenjo učitavanje omogućava efikasno učitavanje komponenti samo kada su potrebne. Angular CLI pruža moćne alate za generisanje komponenti, servisa i drugih elemenata aplikacije, dok ugrađene optimizacije omogućavaju automatsko uklanjanje nekorišćenog koda i minifikaciju koda za produkciju. Routing sistem omogućava kreiranje jednostranične aplikacije sa URL navigacijom koja pruža intuitivno korisničko iskustvo.

#### 3.2.2 Tipizacija i razvojni alati

TypeScript je korišćen kroz celu frontend aplikaciju kao superset JavaScript-a koji dodaje statičku tipizaciju za poboljšanje kvaliteta koda i iskustva programera. Tipizacija omogućava ranu detekciju grešaka tokom razvoja, poboljšava IntelliSense podršku u IDE-u, i čini kod samodokumentujućim kroz eksplicitne tipove i interfejse. Ova karakteristika je posebno važna za velike aplikacije gde je potrebno održavati konzistentnost kroz različite delove koda.

Interfejsi su definisani za sve modele podataka koji se koriste u aplikaciji, uključujući Task, Project, User, Organization i Notification modele. Ovi interfejsi omogućavaju sigurnost tipova kroz celu aplikaciju i pružaju jasnu definiciju strukture podataka koja se koristi u komunikaciji sa backend-om. Generički tipovi su korišćeni za kreiranje ponovno upotrebljivih komponenti koje mogu da rade sa različitim tipovima podataka, dok union tipovi omogućavaju definisanje ograničenih vrednosti za enum-like svojstva.

#### 3.2.3 Reaktivno programiranje i upravljanje stanjem

RxJS je korišćen za reaktivno programiranje i upravljanje stanjem kroz frontend aplikaciju, pružajući moćne alate za rad sa asinhronim tokovima podataka. BehaviorSubject je korišćen za kreiranje deljenog stanja koji se može posmatrati od strane više komponenti, dok Observable pruža elegantan način za rukovanje HTTP zahtevima i asinhronim operacijama. Operatori kao što su map, filter, switchMap i debounceTime omogućavaju transformaciju i kombinovanje tokova podataka na sofisticiran način.

Real-time funkcionalnosti su implementirane koristeći polling mehanizam koji automatski osvežava podatke u određenim intervalima, dok rukovanje greškama omogućava elegantno rukovanje greškama koje se mogu desiti tokom HTTP komunikacije. Upravljanje stanjem je centralizovano kroz servise koji koriste RxJS za kreiranje reaktivnih tokova podataka koji se mogu posmatrati od strane komponenti, omogućavajući automatsko osvežavanje korisničkog interfejsa kada se podaci promene.

### 3.3 Spoljne biblioteke i integracije

#### 3.3.1 Biblioteke za vizuelizaciju i interaktivnost

Aplikacija koristi nekoliko spoljnih biblioteka za poboljšanje korisničkog iskustva i funkcionalnosti. Chart.js biblioteka je korišćena za kreiranje Gantt dijagrama koji vizuelno prikazuju timeline projekata i taskova. Biblioteka je izabrana zbog svoje jednostavnosti, fleksibilnosti i dobre performanse sa velikim količinama podataka. Gantt dijagrami omogućavaju korisnicima da vizuelno prate napredak projekata, identifikuju potencijalne konflikte u rasporedu, i planiraju buduće aktivnosti.

Konva biblioteka je implementirana za kreiranje interaktivnog planning canvas-a koji omogućava korisnicima da kreiraju vizuelne dijagrame i planove projekata. Ova biblioteka pruža moćne 2D canvas funkcionalnosti sa podrškom za interaktivnost, drag-and-drop funkcionalnosti i real-time editing. Implementacija koristi HTML5 Canvas API sa dodatnim funkcionalnostima za kreiranje složenih interaktivnih elemenata.

FullCalendar biblioteka je integrisana za kalendarsku funkcionalnost koja omogućava korisnicima da prikazuju taskove i projekte u kalendarskom formatu. Biblioteka pruža različite prikaze uključujući mesec, nedelja i dan, dok interaktivnost omogućava kreiranje i editovanje događaja direktno iz kalendara.

Flatpickr biblioteka je korišćena za poboljšanje date picker funkcionalnosti kroz aplikaciju. Ova biblioteka pruža elegantan i prilagodljiv interfejs za odabir datuma sa podrškom za različite formate, ograničavanje datuma i lokalizaciju.

#### 3.3.2 Eksterni servisi i API integracije

Slack integracija je implementirana za poboljšanje komunikacije unutar timova kroz slanje notifikacija direktno u Slack kanale. Integracija omogućava automatsko slanje obaveštenja o kreiranju, ažuriranju i završetku taskova, kao i o drugim važnim događajima u aplikaciji. Ova funkcionalnost je posebno korisna za timove koji već koriste Slack za komunikaciju, jer omogućava centralizovano praćenje svih aktivnosti vezanih za projekte.

Implementacija koristi Slack Web API za slanje poruka u konfigurisane kanale, dok OAuth 2.0 protokol omogućava sigurnu autentifikaciju i autorizaciju. Organizacije mogu da konfigurišu više kanala za različite tipove notifikacija, dok custom message funkcionalnost omogućava slanje ad-hoc poruka direktno iz aplikacije. Error handling osigurava da greške u Slack komunikaciji ne utiču na osnovne funkcionalnosti aplikacije.

Supabase Storage je integrisan u sistem za upravljanje fajlovima i čuvanje slika korisnika i organizacija. Supabase je BaaS (Backend as a Service) platforma koja pruža cloud storage rešenje sa robustnim API-jem i RESTful pristupom. Integracija omogućava efikasno čuvanje i serviranje avatar slika korisnika, logo slika organizacija i drugih multimedia fajlova potrebnih za funkcionisanje aplikacije. Supabase Storage pruža automatizovano generisanje public URL-ova, podršku za različite tipove fajlova i skalabilno skladištenje. Implementacija uključuje validaciju tipova fajlova i veličine pre upload-a, automatsko generisanje jedinstvenih imena fajlova radi izbegavanja konflikata, i error handling koji osigurava graceful degradation u slučaju problema sa storage servisom. Ova integracija znatno pojednostavljuje implementaciju file upload funkcionalnosti bez potrebe za održavanje sopstvenog storage infrastrukture.

### 3.4 Development i deployment tehnologije

#### 3.4.1 Kontejnerizacija i orkestracija

Kontejnerizacija je korišćena za pakovanje aplikacije kako bi se osiguralo konzistentno okruženje kroz različite faze razvoja i produkciju. Backend i frontend su pakovani u zasebne kontejnere koji se mogu nezavisno postaviti i skalirati, dok MongoDB baza podataka je takođe kontejnerizovana za potpunu portabilnost. Ova arhitektura omogućava lakše testiranje, postavljanje i održavanje aplikacije u različitim okruženjima.

Docker Compose je korišćen za orkestraciju više kontejnera i definisanje međusobnih zavisnosti. Konfiguracija omogućava automatsko pokretanje svih potrebnih servisa jednom komandom, dok varijable okruženja omogućavaju konfiguraciju aplikacije za različita okruženja. Montiranje volumena osigurava perzistentnost podataka baze, dok mrežna konfiguracija omogućava sigurnu komunikaciju između kontejnera.

#### 3.4.2 Web server i reverse proxy

Nginx je korišćen kao reverse proxy za frontend aplikaciju u produkciji, pružajući efikasno serviranje statičkih fajlova i funkcionalnost balansiranja opterećenja. Konfiguracija uključuje gzip kompresiju za poboljšanje performansi, zaglavlja za keširanje za optimizaciju učitavanja, i sigurnosna zaglavlja za dodatnu zaštitu. Nginx takođe služi kao ulazna tačka za sve zahteve, rutirajući API pozive ka backend kontejneru dok servira frontend aplikaciju direktno.

### 3.5 Zaključak pregleda tehnologija

Izbor tehnologija za ovaj projekat je vođen nekoliko ključnih principa koji su osigurali kreiranje robustne, skalabilne i održive aplikacije. JavaScript/TypeScript ekosistem omogućava korišćenje istog programskog jezika na frontend i backend strani, što značajno poboljšava integraciju i olakšava održavanje koda. Moderni web standardi predstavljeni kroz Angular, TypeScript i RxJS pružaju najsavremenije tehnologije za web razvoj koje omogućavaju kreiranje sofisticiranih aplikacija sa odličnim performansama.

Skalabilnost je osigurana kroz MongoDB i Node.js koji omogućavaju horizontalno skaliranje aplikacije sa rastom broja korisnika i podataka. Iskustvo programera je poboljšano kroz TypeScript, Angular CLI i moderne alate za razvoj koji ubrzavaju proces razvoja i značajno smanjuju verovatnoću grešaka. Kontejnerizacija kroz Docker omogućava konzistentno okruženje i lakše postavljanje, dok integracije sa eksternim servisima kao što je Slack proširuju funkcionalnost aplikacije bez potrebe za kompleksnim prilagođenim rešenjima. Kombinacija ovih tehnologija rezultira aplikacijom koja zadovoljava sve zahteve modernog web razvoja dok istovremeno pruža odlično korisničko iskustvo.

## 4. IMPLEMENTACIJA

### 4.1 Arhitektura sistema

Arhitektura sistema je dizajnirana sa fokusom na modularnost, skalabilnost i održivost koda. Sistem je podeljen na tri glavna sloja: backend koji implementira REST API, frontend koji predstavlja korisnički interfejs, i komunikacioni sloj koji obezbeđuje bezbednu i efikasnu razmenu podataka između ova dva sloja. Ova razdvojena arhitektura omogućava nezavisni razvoj i razmestaj komponenti, dok jasna separacija odgovornosti olakšava održavanje i proširivanje funkcionalnosti.

#### 4.1.1 Backend arhitektura

Backend deo aplikacije implementiran je koristeći MVC (Model-View-Controller) arhitekturni uzorak koji omogućava jasnu separaciju poslovne logike od rukovanja HTTP zahtevima. Struktura backend direktorijuma je organizovana u nekoliko ključnih sekcija koje imaju specifičnu ulogu u arhitekturi sistema. Direktorijumi `controllers`, `models`, `routes`, `services`, `middlewares` i `config` predstavljaju glavne komponente arhitekture, gde svaki od njih ima jasno definisanu odgovornost.

Struktura direktorijuma je organizovana tako da omogućava modularan pristup razvoju gde svaki direktorijum ima specifičnu ulogu. Direktorijum `controllers` sadrži sve kontrolere koji rukuju HTTP zahtevima i pozivaju odgovarajuće servise za izvršavanje poslovne logike. Direktorijum `models` definiše šeme podataka za MongoDB koristeći Mongoose ODM biblioteku, dok `routes` direktorijum definiše sve HTTP rute koje su dostupne klijentskim aplikacijama. Direktorijum `services` sadrži poslovnu logiku koja je izdvojena iz kontrolera radi ponovne upotrebe i održivosti, dok `middlewares` direktorijum implementira dodatnu funkcionalnost kao što su autentifikacija i autorizacija koja se primenjuje na nivou ruta.

Kontroleri su dizajnirani da budu tanaki sloj između HTTP zahteva i poslovne logike, delegirajući kompleksniju logiku servisima. Ova implementacija omogućava testiranje poslovne logike nezavisno od HTTP zahteva i pojednostavljuje proces proširivanja funkcionalnosti bez uticaja na postojuće rute. Modele su definisani koristeći Mongoose sheme sa validacijom, middleware funkcijama i virtual poljima koja omogućavaju efikasno rukovanje složenim hijerarhijskim strukturama podataka. RESTful API endpointi implementirani su koristeći Express.js router koji omogućava elegantno rukovanje različitim HTTP metodama i parametrima rute, dok servisi enkapsuliraju poslovnu logiku omogućavajući ponovnu upotrebu u različitim kontekstima.

Middleware sistem omogućava implementaciju funkcionalnosti koja se primenjuje pre obrade zahteva, kao što su autentifikacija i validacija podataka. Ova arhitektura omogućava centralizovano rukovanje zajedničkom funkcionalnosti kroz sve API endpointove, dok custom middleware za rukovanje greškama pruža konzistentno rukovanje greškama kroz celu aplikaciju. Dizajn je optimizovan za održivost koda, omogućavajući testiranje i proširivanje funkcionalnosti bez uticaja na ostale delove sistema.

#### 4.1.2 Frontend arhitektura

Frontend deo aplikacije implementiran je koristeći Angular framework sa komponentnom arhitekturom koja omogućava kreiranje modularnog i ponovno upotrebljivog koda. Struktura frontend direktorijuma je organizovana u komponente, servise, modele i dodatne pomoćne fajlove koji olakšavaju implementaciju funkcionalnosti. Svaka komponenta implementira prezentacioni sloj koji prikazuje korisnički interfejs, dok servisi omogućavaju komunikaciju sa backend-om i upravljanje stanjem aplikacije.

Struktura direktorijuma je dizajnirana tako da omogućava jasnu separaciju odgovornosti između različitih delova aplikacije. Direktorijum `components` sadrži sve Angular komponente koje implementiraju korisnički interfejs, dok direktorijum `services` definiše servise koji omogućavaju komunikaciju sa backend API-jem i upravljanje deljenim stanjem aplikacije. Direktorijum `models` sadrži TypeScript interfejse koji definišu tipove podataka korišćenih u aplikaciji, dok direktorijum `interceptors` implementira HTTP interceptor koji automatski dodaje autentifikacione informacije u sve HTTP zahteve.

Komponente su dizajnirane da budu self-contained moduli koji implementiraju specifičnu funkcionalnost korisničkog interfejsa. Ova implementacija omogućava kreiranje ponovno upotrebljivih komponenti koje se mogu kombinovati za kreiranje složenijih interfejsa, dok komponenta arhitektura omogućava izolovano testiranje različitih delova aplikacije. Servisi implementiraju business logic koji nije vezan za specifičnu komponentu, omogućavajući deljenje funkcionalnosti između više komponenti. Servisi koriste RxJS BehaviorSubject i Observable za kreiranje reaktivnih tokova podataka koje komponente mogu da posmatraju za automatsko osvežavanje korisničkog interfejsa kada se podaci promene.

Routing sistem omogućava kreiranje jednostranične aplikacije gde se različite stranice učitavaju bez potrebe za refresh cele stranice. Angular Routing modul rukuje navigacijom između različitih komponenti i omogućava lazy loading za optimizaciju početnog učitavanja aplikacije. Dependency Injection sistem omogućava Angular-u da automatski upravlja zavisnostima između komponenti i servisa, pojednostavljujući arhitekturu i omogućavajući jednostavno testiranje. Ova arhitektura omogućava kreiranje skalabilne aplikacije koja može da se proširuje sa novim funkcionalnostima bez uticaja na postojeći kod.

#### 4.1.3 REST API dizajn

REST API dizajn implementiran je koristeći RESTful konvencije koje omogućavaju predvidljivu i intuitivnu strukturu endpointa. API je organizovan oko resursa kao što su korisnici, organizacije, projekti, taskovi, timovi i notifikacije, gde svaki resurs ima svoju kolekciju endpointa za CRUD operacije. HTTP metode (GET, POST, PUT, DELETE) su korišćene konzistentno kroz celu aplikaciju, omogućavajući klijentskim aplikacijama da implementiraju standardne operacije bez potrebe za specificiranje dodatnih parametara.

Endpointi su organizovani po funkcionalnim grupama sa logičkim URL strukturama koje odražavaju hijerarhiju resursa. Na primer, `/api/auth/login` definiše endpoint za prijavu korisnika, dok `/api/project/:projectId/tasks` omogućava pristup taskovima povezanim sa specifičnim projektom. Ova struktura omogućava lako razumevanje odnosa između resursa i olakšava implementaciju frontend aplikacije koja koristi API. HTTP status kodovi su korišćeni konzistentno kroz celu aplikaciju za signalizaciju ishoda zahteva, omogućavajući frontend aplikaciji da pravilno rukuje različitim scenarijima uključujući uspešne operacije i greške.

Request i response formati su standardizovani kroz celu aplikaciju korišćenjem JSON formata koji omogućava efikasnu serializaciju složenih struktura podataka. Response objekti uključuju `success` flag koji označava uspeh ili neuspeh operacije, `message` koje daje ljudski čitljivu poruku o rezultatu operacije, i `data` koji sadrži stvarne podatke. Ova konzistentna struktura olakšava rukovanje odgovorima na frontend strani i omogućava centralizovano rukovanje greškama kroz HTTP interceptor koji automatski obrađuje neuspjele zahteve i prikazuje korisniku odgovarajuće poruke.

Swagger dokumentacija je implementirana za sve API endpointe, omogućavajući pristup kompleksnoj dokumentaciji direktno iz aplikacije. Ova dokumentacija automatski generiše API specifikaciju na osnovu komentara u kodu, omogućavajući lakše razumevanje i korišćenje API-ja. Dokumentacija uključuje detaljne opise parametara, response formata i primer upotrebe koji olakšavaju implementaciju klijentskih aplikacija i integracije sa drugim sistemima.

#### 4.1.4 Komunikacija frontend-backend

Komunikacija između frontend i backend aplikacije je implementirana koristeći HTTP protokol sa implementacijom različitih mehanizama za poboljšanje bezbednosti i performansi. Backend implementira CORS (Cross-Origin Resource Sharing) konfiguraciju koja kontroliše koji origins mogu da pristupe API-ju, dok cookie-based autentifikacija omogućava bezbedno rukovanje sesijama. Frontend koristi Angular HttpClient servis za kreiranje HTTP zahteva koji automatski uključuje potrebne headere i cookies za autentifikaciju.

HTTP Interceptor je implementiran na frontend strani za automatsko dodavanje autentifikacionih informacija u sve HTTP zahteve. Interceptor dodaje `withCredentials` flag na sve zahteve, omogućavajući backend-u da pošalje i primi cookies koji sadrže JWT tokene. Ova implementacija osigurava da se autentifikacione informacije automatski prenose u svakom zahtevu bez potrebe za manuelno specifikovanje u svakoj komponenti, što značajno pojednostavljuje kod i smanjuje mogućnost grešaka.

Reaktivno programiranje korišćenjem RxJS biblioteke omogućava elegantan način rukovanja asinhronim operacijama i primenom transfromacija na toku podataka. BehaviorSubject pruža mehanizam za deljenje stanja između komponenti, omogućavajući automatsko osvežavanje korisničkog interfejsa kada se stanje promeni. Observable pruža elegantan način za rukovanje HTTP zahtevima i asinhronim operacijama, dok operatori kao što su `map`, `filter` i `switchMap` omogućavaju transformaciju i kombinovanje tokova podataka.

Error handling je implementiran na više nivoa kako bi se osiguralo robustno rukovanje greškama. Backend implementira centralizovani error handler koji hvata sve greške i vraća strukturisane odgovore sa odgovarajućim HTTP status kodovima. Frontend implementira globalni error handler koji hvata sve HTTP greške i prikazuje korisniku odgovarajuće poruke, dok pojedinačne komponente mogu dodatno rukovati specifičnim greškama po potrebi. Ova arhitektura osigurava da greške budu konzistentno rukovane kroz celu aplikaciju i da korisnici uvek dobiju smisleno povratne informacije.

### 4.2 Projektni uzorci

Projektni uzorci su predstavljali ključni aspekt razvoja aplikacije, omogućavajući kreiranje skalabilne, održive i testibilne arhitekture. Implementacija različitih projektnih uzoraka kroz sistem omogućavala je jasnu separaciju odgovornosti, poboljšanje ponovne upotrebe koda, i olakšavanje procesa održavanja i proširivanja funkcionalnosti. Svaki uzorak je implementiran sa specifičnom svrhom u umu, od upravljanja HTTP zahtevima do rukovanja stanjem aplikacije.

#### 4.2.1 Backend projektni uzorci

Backend deo aplikacije implementira nekoliko projektnih uzoraka koji omogućavaju efikasnu organizaciju koda i separaciju odgovornosti. **Sablonski metod** je implementiran kroz Mongoose schema middleware koji omogućava definisanje template metoda koje se izvršavaju pre ili posle specifičnih događaja kao što su save, update, delete. Mongoose pruža set predefinisanih metoda (save, find, update, delete) čija struktura je fiksirana, ali korisnik može da doda custom logiku pre ili posle pozivanja osnovnih operacija kroz pre i post hook-ove. Ovaj pristup omogućava definisanje strukture algoritma osnovnih CRUD operacija dok omogućava dodavanje specifične logike za svaki model (npr. automatsko logovanje aktivnosti, validacija, ili notifikacije).

**Strategija** je implementiran kroz konfiguraciju različitih opcija za file upload koristeći multer konfiguraciju koja može biti parametrizovana prema potrebama. Backend implementira različite strategije za upload fajlova - memory storage koristi se za male fajlove gde je potrebna provera validacije, dok disk storage bi se mogao koristiti za veće fajlove direktno na disku. Ova implementacija omogućava definisanje različitih strategija za upload fajlova bez modifikacije osnovnog koda kontrolera, omogućavajući lakše proširivanje funkcionalnosti.

**Adapter** je korišćen za integraciju sa eksternim servisima kao što je Slack i Supabase, gde su kreirani adapteri koji transformišu pozive naše aplikacije u pozive eksternih API-jeva. SlackNotificationService implementira adapter koji transformiše notifikacije našeg sistema u format koji Slack očekuje, dok Supabase storage service deli kao adapter između našeg file upload sistema i Supabase Storage API-ja. Ovaj pristup omogućava integraciju sa eksternim servisima bez modifikacije osnovnog koda aplikacije, omogućavajući lakše zamenjivanje ili dodavanje novih integracija.

**Lanac odgovornosti** je implementiran kroz Express middleware lanac koji omogućava sekvencijalno izvršavanje middleware funkcionalnosti pre obrađivanja zahteva. Svaki middleware u lancu odlučuje da li da nastavi ka narednom middleware-u ili da zaustavi lanac vraćajući odgovor. Middleware za CORS, cookie parsing, autentifikaciju i validaciju su povezani u lanac gde svaki procesira request na specifičan način pre prenošenja sledećem članu. Ovaj pristup omogućava modularno dodavanje funkcionalnosti bez modifikacije postojećeg koda.

**Fasada** je implementirana kroz servisne klase kao što su NotificationService i ActivityLogService koje pružaju pojednostavljeno okruženje skrivajući kompleksnost detaljnih operacija. NotificationService deli kao fasada između kontrolera i različitih sistema notifikacija (baza podataka, Slack), dok ActivityLogService centralizuje različite načine logovanja aktivnosti u jedan pojednostavljeni interfejs. Ova implementacija omogućava klijentima da rade sa kompleksnim podsistemima kroz jednostavan interfejs bez potrebe za poznavanjem detaljnog načina rada unutrašnjih komponenti.

#### 4.2.2 Frontend projektni uzorci

Frontend deo aplikacije implementira projektne uzorke karakteristične za Angular framework i reaktivno programiranje. **Posmatrač** je implementiran kroz RxJS biblioteku koja omogućava kreiranje reaktivnih tokova podataka. BehaviorSubject pruža mehanizam za deljenje stanja između komponenti, gde komponente se subscribe-uju na promene i automatski ažuriraju korisnički interfejs kada se stanje promeni. NotificationService koristi Observer pattern za emitovanje notifikacija kada se novi događaji dese u aplikaciji, omogućavajući real-time ažuriranje korisničkog interfejsa bez potrebe za aktivnim polling-om.

**Unikat** je implicitno implementiran kroz Angular servise koji su registrovani u root injectoru, omogućavajući kreiranje jedne instance koja se deli kroz celu aplikaciju. Angular DI sistem automatski upravlja životnim vekom instanci i osigurava da sve komponente koriste istu instancu servisa i deljenog stanja. Ova implementacija je posebno korisna za CurrentOrganizationService koji održava aktivnu organizaciju korisnika kroz celu aplikaciju, omogućavajući deljenje stanja između različitih komponenti bez potrebe za eksplicitno prosleđivanje podataka.

**Posrednik** je implementiran na nekoliko nivoa kroz sistema. Angular Dependency Injection sistem deli kao posrednik koji upravlja zavisnostima između različitih delova aplikacije, omogućavajući komponentama da deklarišu svoje zavisnosti kao parametre konstruktora dok sistem automatski ubrizgava potrebne instance. Dodatno, LayoutService implementira posredničku komunikaciju između AppComponent-a i ostatka aplikacije za upravljanje prikazom header-a i sidebar-a, omogućavajući centralizovano kontrolisanje layout-a bez direktnih zavisnosti između komponenti. CurrentOrganizationService takođe deli kao posrednik za deljenje aktivne organizacije između različitih delova aplikacije, omogućavajući komponentama da pristupe informacijama o trenutnoj organizaciji bez direktne komunikacije. Ova implementacija olakšava testiranje jer zavisnosti mogu lako biti mock-ovane, dok runtime upravlja životnim vekom instanci i omogućava kreiranje modularnijeg koda.

**Fasada** je implementirana kroz Angular servise koji pružaju pojednostavljeno okruženje skrivajući kompleksnost komunikacije sa backend API-jem i upravljanja deljenim stanjem. AuthService, ProjectService, TaskService i drugi servisi dele kao fasade između komponenti i backend API-ja, skrivajući detalje HTTP komunikacije, autentifikacije i transformacije podataka. Ova implementacija omogućava komponentama da rade sa kompleksnom backend logikom kroz jednostavan interfejs bez potrebe za poznavanjem detalja HTTP zahteva i response formata.

**Lanac odgovornosti** je implementiran kroz Angular HTTP interceptor lanac koji omogućava sekvencijalno izvršavanje transformacija HTTP zahteva i odgovora. AuthInterceptor je implementiran kao deo ovog lanca i automatski dodaje `withCredentials` flag na sve HTTP zahteve, omogućavajući cookie-based autentifikaciju bez potrebe za manuelnim specifikovanjem u svakoj komponenti. Svaki interceptor u lancu odlučuje da li da nastavi ka narednom interceptor-u ili da zaustavi lanac vraćajući odgovor. Ovaj pristup smanjuje dupliranje koda i osigurava konzistentno rukovanje autentifikacijom kroz celu aplikaciju.

**Adapter** je korišćen za transformaciju podataka između backend API-ja i frontend modela, gde servisi implementiraju adaptere koji konvertišu strukturu podataka iz API formata u TypeScript interfejse korišćene u frontend aplikaciji. Ova implementacija omogućava apstrakciju razlike između backend i frontend struktura podataka, omogućavajući promenu jedne stranice bez uticaja na drugu.

Kombinovana implementacija ovih projektnih uzoraka rezultira čistom, modularnom arhitekturom koja omogućava održivost, testabilnost i skalabilnost aplikacije. Svaki uzorak doprinosi jasnoj separaciji odgovornosti i olakšava proces proširivanja funkcionalnosti bez uticaja na postojeći kod.

### 4.3 Autentifikacija i autorizacija

Autentifikacija i autorizacija su implementirane kroz kombinaciju JWT tokova, cookie-based session management i middleware zaštite. Implementacija omogućava bezbedan pristup resursima baziran na ulogama korisnika, dok se autentifikacija korisnika odvija kroz token-based pristup bez čuvanja stanja na serveru. Ova arhitektura omogućava skalabilnost i visok nivo bezbednosti kroz digitalno potpisane tokene koji sadrže informacije o korisniku i njegovim dozvolama za pristup resursima aplikacije.

#### 4.3.1 JWT implementacija i token upravljanje

JWT (JSON Web Tokens) implementacija omogućava bezbednu autentifikaciju korisnika kroz tokene koji se generišu nakon uspešne prijave. Tokeni se koriste za autentifikaciju svih sljedećih zahteva, omogućavajući serveru da verifikuje identitet korisnika bez čuvanja informacija o sesijama. Implementacija koristi nestateless pristup gde server ne mora da čuva informacije o sesijama, pojednostavljujući skaliranje i omogućavajući distribuciju aplikacije kroz više servera.

Token se generiše nakon uspešne prijave koristeći `jwt.sign()` funkciju sa korisnikovim ID-em i tajnim ključem. Token sadrži informacije o korisniku uključujući user_id i expiration time koji određuje trajanje važenja tokena. Generisani token se šalje klijentu kroz HTTP-only cookie, omogućavajući bezbedno skladištenje i automatsko slanje u svakom zahtevu. Backend takođe podržava alternativa pristup gde se token može slati kroz Authorization header, omogućavajući kompatibilnost sa različitim tipovima klijenata. Implementacija takođe omogućava čuvanje više tokena po korisniku omogućavajući istovremeno prijavljivanje sa više uređaja, dok sistemski administrator može da banuje određene tokene za zabranu pristupa.

Verifikacija tokena se izvršava kroz middleware koji proverava validnost tokena koristeći `jwt.verify()` funkciju. Middleware proverava digitalni potpis tokena koristeći tajni ključ, validira expiration time, i potvrđuje da korisnik i dalje postoji u bazi podataka. Dodatna provera potvrđuje da token postoji u korisnikovom tokens array-u, omogućavajući odbacivanje tokena nakon logout-a ili izmena bezbednosti. Implementacija handle-uje različite scenarije grešaka uključujući nevažeće tokene, istekle tokene, ili tokene koji ne postoje u korisnikovom tokens array-u, vraćajući odgovarajuće HTTP status kodove i poruke o grešci.

#### 4.3.2 Middleware za zaštitu ruta

Middleware sistem za autentifikaciju implementiran je kroz `authenticateToken` funkciju koja se primenjuje na sve zaštićene rute. Middleware deluje kao Lanac odgovornosti pattern gde svaki korak procesira request i odlučuje da li da nastavi ka sledećem koraku ili da zaustavi lanac vraćajući grešku. Implementacija omogućava jasnu separaciju autentifikacije od poslovne logike, pojednostavljujući održavanje i testiranje koda.

Middleware prvo pokušava da izvuče token iz HTTP-only cookie-a kao poželjan način, dok fallback mehanizam omogućava čitanje tokena iz Authorization header-a za kompatibilnost sa starijim klijentima. Nakon izvlačenja tokena, middleware proverava njegovu validnost koristeći JWT verifikaciju, proverava da korisnik postoji u bazi podataka, i potvrđuje da token postoji u korisnikovom tokens array-u. U slučaju uspešne provere, middleware dodaje informacije o korisniku u request objekat uključujući user_id, type, organizations, i active_organization_id, omogućavajući ostalim delovima aplikacije da rade sa korisnikovim informacijama bez potrebe za ponovnom proverom baze podataka.

Error handling implementacija omogućava graciozno rukovanje različitim scenarijima grešaka. JsonWebTokenError se hvata za neispravno oblikovane tokene, TokenExpiredError se hvata za tokene čiji je vek istekao, dok generičke greške se hvataju za sistemske probleme. Svaki tip greške vraća odgovarajuće HTTP status kodove i ljudski čitljive poruke, omogućavajući frontend aplikaciji da pravilno rukuje greškama i prikaže korisniku smisleno povratne informacije. Implementacija takođe omogućava centralizovano logovanje grešaka za debugging i monitoring bezbednosnih incidenata.

#### 4.3.3 Frontend autentifikacija

Frontend autentifikacija implementirana je kroz kombinaciju HTTP interceptor mehanizma, AuthService za upravljanje autentifikacijom, i localStorage za čuvanje korisničkih informacija. AuthInterceptor automatski dodaje `withCredentials` flag na sve HTTP zahteve, omogućavajući slanje HTTP-only cookies koji sadrže JWT tokene. Implementacija koristi Event-Driven pristup gde komponente mogu da se subscribe-uju na promene autentifikacijskog stanja kroz BehaviorSubject, omogućavajući automatsko ažuriranje korisničkog interfejsa kada se korisnik prijavi ili odjavi.

AuthService omogućava centralizovano upravljanje autentifikacijom kroz celu aplikaciju. Service implementira metode za login, register, logout, i checkAuthStatus koje omogućavaju kontrolu nad autentifikacijskim stanjem. Login metoda šalje korisničke kredencijale backend-u i što je uspešan zahtev čuva korisničke informacije u localStorage i emituje promene kroz BehaviorSubject. Implementacija takođe automatski preuzima aktivnu organizaciju i čuva je u localStorage, omogućavajući aplikaciji da "zapamti" izbor korisnika između različitih sesija.

Session management implementiran je kroz kombinaciju HTTP-only cookies za sigurno čuvanje tokena i localStorage za čuvanje korisničkih informacija. Token je čuvan u HTTP-only cookie-u koji je automatski šalje u svakom zahtevu, sprečavajući JavaScript pristup tokenu i smanjujući rizik od XSS napada. Korisničke informacije se čuvaju u localStorage omogućavajući aplikaciji da funkcioniše offline i omogućavajući brzo učitavanje korisnikovih podataka bez potrebe za dodatnim API pozivima. Implementacija takođe omogućava proveru autentifikacijskog stanja tokom inicijalizacije aplikacije, omogućavajući aplikaciji da obnovi sessiju korisnika nakon refresh-a stranice.

### 4.4 Upravljanje podacima i stanjem

Upravljanje podacima i stanjem je implementirano kroz optimizacije na nivou baze podataka i reaktivne alate na frontend strani. Backend implementira selective field fetching i populacije za minimizaciju transfera podataka, dok frontend koristi reaktivne tokove za automatsko ažuriranje korisničkog interfejsa. Kombinovana implementacija omogućava efikasno upravljanje velikim količinama podataka dok obezbeđuje responsive korisničko iskustvo.

#### 4.4.1 Backend: MongoDB šeme, ODM mapiranje (Mongoose)

MongoDB šeme su definisane koristeći Mongoose ODM biblioteku sa specifičnim indeksima i validacijama koje optimizuju performanse upita. Mongoose omogućava definisanje šema sa validacijom, middleware funkcijama i indeksima koji značajno ubrzavaju pretrage i filtriranja podataka. Implementacija koristi kombinaciju pojedinačnih i složenih indeksa na poljima koja se često koriste u upitima, kao što su organization_id, project_id, status, priority, i due_date polja.

Kritična polja su indeksirana radi značajnog poboljšanja performansi upita. Organization model sadrži indekse na `approved` i `created_by` poljima, omogućavajući brzu pretragu organizacija po statusu odobravanja i kreiranju. Task model implementira indekse na `organization_id`, `project_id`, `assigned_to`, `status`, `priority`, i `due_date` poljima, omogućavajući efikasno filtriranje taskova po različitim kriterijumima bez potrebe za full collection scan. User model sadrži unique indekse na `email` i `username` poljima, osiguravajući jedinstvenost ovih vrednosti i omogućavajući brzu pretragu korisnika po ovim poljima. Notification model koristi indekse na `user_id` i `is_read` poljima, omogućavajući brzu pretragu notifikacija po korisniku i statusu čitanja.

Optimizacija transfera podataka implementirana je kroz selektivno dohvatanje polja koristeći `select()` i `populate()` metode. Umesto dohvatanja kompletnih objekata iz baze podataka, upiti specifikuju tačno koja polja su potrebna za određenu funkcionalnost. Na primer, kada se dohvataju taskovi, koristi se `select()` metoda za dohvatanje samo potrebnih polja kao što su `first_name`, `last_name`, `username`, `email`, i `avatar_url` za assigned korisnike, umesto čitavog korisničkog objekta. `populate()` metoda omogućava dohvatanje povezanih dokumenata sa specifičnim poljima, kao što je `populate('created_by', 'first_name last_name username email avatar_url')`, koja automatski popuni referencu sa samo potrebnim poljima povezanog dokumenta.

Implementacija takođe koristi `project()` metodu za eksplicitno izuzimanje senzitivnih polja kao što su `password` i `tokens` iz odgovora koji se šalju frontend aplikaciji. Ovaj pristup smanjuje transfer podataka i bezbednosni rizik ostavljajući senzitivne informacije na serveru. Dodatno, implementacija koristi `lean()` metodu za konverziju Mongoose dokumenta u obične JavaScript objekte, smanjujući overhead povezan sa Mongoose dokumentima kada nisu potrebne dodatne Mongoose funkcionalnosti.

#### 4.4.2 Frontend: reaktivno upravljanje stanjem (BehaviorSubject, Observable)

Frontend implementira reaktivno upravljanje stanjem koristeći RxJS biblioteku koja omogućava kreiranje reaktivnih tokova podataka i automatsko ažuriranje korisničkog interfejsa. BehaviorSubject pruža mehanizam za deljenje stanja između komponenti, gde komponente mogu da se subscribe-uju na promene i automatski ažuriraju korisnički interfejs kada se stanje promeni bez potrebe za aktivnim polling-om. Ova implementacija omogućava decoupled komunikaciju između komponenti, omogućavajući kreiranje modularnije arhitekture.

AuthService koristi BehaviorSubject za održavanje trenutno ulogovanog korisnika, omogućavajući svakoj komponenti da se subscribe-uje na promene autentifikacijskog stanja i automatski reaguje na prijavljivanje ili odjavljivanje korisnika. NotificationService implementira dva BehaviorSubject objekta - jedan za listu notifikacija i drugi za broj nepročitanih notifikacija - omogućavajući real-time ažuriranje notifikacionog brojača bez potrebe za manuelnim osvežavanjem podataka. CurrentOrganizationService koristi BehaviorSubject za održavanje aktivne organizacije korisnika, omogućavajući komponentama da reaguju na promene aktivne organizacije kroz celu aplikaciju.

Observable pattern omogućava primenu operatora kao što su `map`, `filter`, `switchMap`, i `debounceTime` za transformaciju i kombinovanje tokova podataka. Operator `tap` omogućava izvršavanje side effects kao što je čuvanje podataka u localStorage bez uticaja na glavni tok podataka. Operator `switchMap` omogućava prekidanje prethodnih zahteva kada se dese novi, sprečavajući race conditions i optimizujući mrežne zahteve. Operator `debounceTime` omogućava ograničavanje učestalosti HTTP zahteva za search funkcionalnosti, optimizujući mrežne zahteve i poboljšavajući korisničko iskustvo.

#### 4.4.3 Optimistic UI updates i real-time osvežavanje

Real-time osvežavanje podataka implementirano je kroz kombinaciju polling mehanizma i reaktivnog programiranja, gde različiti pristupi su izabrani prema prirodi podataka i zahtevima vremena odgovora. Polling je implementiran za podatke koji zahtevaju periodično osvežavanje kao što su notifikacije, omogućavajući automatsko osvežavanje podataka u određenim intervalima bez korisnikovog uplitanja. Implementacija koristi RxJS `interval` operator za periodično osvežavanje notifikacija svakih 30 sekundi, omogućavajući korisnicima da budu uvek informisani o novim događajima bez potrebe za ručnim osvežavanjem stranice.

Reaktivno programiranje se koristi za podatke koji se menjaju kao rezultat korisničkih akcija, omogućavajući automatsko ažuriranje korisničkog interfejsa bez dodatnih HTTP zahteva. Optimistic UI updates se koriste za brže prividne performanse gde korisnički interfejs se ažurira optimistično prije nego što server potvrdi promenu, omogućavajući odmah odgovor korisniku na njegove akcije. Implementacija kombinuje oba pristupa gde optimistic updates obezbeđuju trenutno visoke performanse, dok polling osigurava da podaci uvek odgovaraju server state.

Polling je preferiran mehanizam za notifikacije jer je jednostavniji za implementaciju i održavanje od WebSocket ili Server-Sent Events veza, i dovoljno dobar za ovu vrstu podataka gde je 30-sekundni delay prihvatljiv. Reaktivno programiranje se koristi za stanje koje zavisi od korisničkih akcija kao što je aktivna organizacija, omogućavajući trenutno ažuriranje svih komponenti kada korisnik promeni aktivnu organizaciju bez potrebe za dodatnim HTTP pozivima. Ova kombinovana implementacija omogućava balans između performansi, jednostavnosti održavanja i real-time funkcionalnosti kroz celu aplikaciju.

### 4.5 Napredne funkcionalnosti

Napredne funkcionalnosti implementirane su kroz integracije sa eksternim servisima, custom vizuelizacije i sisteme za logovanje aktivnosti. Implementacija obuhvata file storage integraciju, eksternu notifikacionu komunikaciju, vizuelnu prezentaciju projektnih podataka, i kompletan audit trail sistem. Svaka funkcionalnost je implementirana sa fokusom na bezbednost, performanse i jednostavnost održavanja.

#### 4.5.1 File upload i storage (Supabase integracija)

File upload funkcionalnost implementirana je kroz Supabase Storage servis koji omogućava sigurno skladištenje i serviranje fajlova. Implementacija koristi Multer middleware za handling file upload zahteva na backend strani, gde fajlovi se prima u memory storage pre upload-a u Supabase. Ova implementacija omogućava validaciju fajlova pre upload-a, osiguravajući da se samo dozvoljeni tipovi i veličine fajlova upload-uju. Multer konfiguracija koristi memory storage za procesiranje malih fajlova i validaciju pre upload-a, dok disk storage bi se mogao koristiti za veće fajlove ako je potrebno.

Supabase Storage integracija omogućava upload fajlova kroz Supabase Storage API, gde svaki fajl dobija jedinstveno ime generisano kombinacijom timestamp-a i originalnog imena fajla, sprečavajući konflikte i omogućavajući organizaciju fajlova u folderima. Upload metoda generiše jedinstveno ime fajla koristeći timestamp i originalno ime fajla, upload-uje buffer u Supabase storage bucket, i vraća public URL koji se dalje skladišti u bazi podataka. Public URL-ovi se automatski generišu Supabase-om, omogućavajući direktan pristup fajlovima bez potrebe za dodatnu autentifikaciju.

Validacija implementirana je kroz `validateImageFile` funkciju koja proverava MIME type i veličinu fajla pre upload-a. Implementacija podržava različite tipove slika uključujući JPEG, PNG, JPG, i GIF, dok maksimalna veličina fajla je postavljena na 5MB. Error handling omogućava graceful degradation gde aplikacija nastavlja da funkcioniše čak i ako Supabase nije konfigurisan, vraćajući greške koji ne utiču na osnovne funkcionalnosti aplikacije.

#### 4.5.2 Notifikacije (Slack integracija, sistemske notifikacije)

Slack notifikacije implementirane su kroz SlackNotificationService koji enkapsulira kompleksnu logiku komunikacije sa Slack platformom. Service implementira Adapter pattern transformišući notifikacije sistema u Slack message format koji Slack očekuje. Implementacija koristi Slack Web API za slanje poruka u konfigurisane kanale, gde svaka poruka je strukturirana kao rich text blocks koji sadrže informacije o task-u, projektima i korisnicima.

Slack integracija omogućava slanje notifikacija za specifične događaje kao što su kreiranje taskova, dodela taskova, i završetak taskova. Service proverava da li je organizacija ima aktivnu Slack integraciju, dobavlja access token, i šalje poruku u default kanal ili prvi konfigurisan kanal. Implementacija takođe čuva referencu na poslate poruke u SlackMessage modelu, omogućavajući praćenje komunikacije sa Slack-om i potencijalno brisanje poruka kada je potrebno.

Sistemske notifikacije implementirane su kroz Notification model koji čuva informacije o notifikacijama u bazi podataka. Notifikacije se generišu automatski za različite događaje kao što su kreiranje taskova, dodela taskova, promene deadline-a, i komentari. Implementacija koristi ActivityLogService za logovanje svih aktivnosti koje mogu da trigger-uju notifikacije, omogućavajući centralizovani pristup upravljanju notifikacijama kroz celu aplikaciju.

#### 4.5.3 Gantt dijagrami i vizuelizacija

Gantt dijagrami implementirani su kroz custom komponentu koja generiše vizuelnu reprezentaciju taskova u vremenskoj liniji. Implementacija koristi CSS positioning i JavaScript logiku za izračunavanje pozicija taskova na osnovu njihovih start i due datuma, omogućavajući vizuelno grupiranje taskova po tipovima i prioritetima. Komponenta implementira kompleksnu logiku za overlap detection i stacking taskova koji se preklapaju vremenski, omogućavajući prikaz više taskova koje se dešavaju istovremeno.

Vizuelizacija koristi kalendarski pristup gde se prikazuju taskovi po mesecima, omogućavajući korisnicima da naviguju između različitih meseci i vidite taskove za konkretne periode. Implementacija automatski izračunava visible range taskova u trenutnom mjesecu, prikazujući samo relevantne taskove i skrivanje onih koji su van trenutnog prikaza. Stacking algoritam omogućava prikaz više taskova koje se preklapaju vertikalno, omogućavajući korisnicima da vide sve taskove bez preklapanja u vizuelizaciji.

Filtering funkcionalnost omogućava filtriranje taskova po projektima i prioritetima, omogućavajući korisnicima da fokusiraju na specifične podskupove taskova. Implementacija koristi Two-Way Data Binding pattern za sinkronizaciju filtera sa vizuelizacijom, omogućavajući real-time ažuriranje prikaza kada se filteri promene. Interaktivnost omogućava navigaciju ka detaljima taskova klikom na task u vizuelizaciji.

Interaktivno pomeranje (prevlačenje) taskova iz kolone u kolonu implementirano je koristeći Angular CDK DragDrop modul koji pruža native drag and drop funkcionalnost. Implementacija omogućava korisnicima da promene status taskova prevlačenjem task kartica između različitih kolona statusa, omogućavajući brzo ažuriranje statusa bez potrebe za otvaranjem forme za editovanje. DragDrop modul pruža visual feedback tokom prevlačenja, uključujući placeholder za pokazivanje pozicije gde će task biti postavljen, i animacije koje poboljšavaju korisničko iskustvo. Implementacija koristi `CdkDragDrop` event handler za handling drop događaja, automatski ažuriranje task statusa u bazi podataka, i osvežavanje prikaza nakon uspešnog drop-a.

#### 4.5.4 Planning Canvas implementacija

Planning Canvas predstavlja custom implementaciju interaktivnog canvas editora koji omogućava korisnicima da kreiraju vizuelne dijagrame i planove projekata. Implementacija koristi native HTML5 Canvas API sa CanvasRenderingContext2D za direktno renderovanje 2D grafike, omogućavajući potpunu kontrolu nad nacrtivanjem i interaktivnošću bez zavisnosti od spoljnih canvas rendering biblioteka. Komponenta implementira kompleksnu interaktivnu logiku uključujući drag and drop, multi-selection, inline editing, connection management, i zoom/pan funkcionalnost potpuno korišćenjem native Canvas API-ja.

Implementacija koristi CanvasRenderingContext2D za custom rendering svih elemenata na canvasu. Blokovi su renderovani kao obojeni pravougaonici ili krugovi sa border radius-om, dok su konekcije crtane kao polylines sa arrow heads na kraju. Selection sistem koristi custom hit detection algoritme za proveravanje da li korisnik klikne na blok, konekciju, resize handle, ili connection dot, omogućavajući precizno rukovanje mouse događajima. Multi-selection je implementiran kroz selection rectangle koji korisnik crta mišem, gde se svi blokovi i konekcije koji se nalaze u selection rectangle-u automatski selektuju.

Drag and drop funkcionalnost implementirana je kroz custom event handling sistem koji beleži početne pozicije blokova i miša tokom drag operacije. Implementacija koristi offset kalkulacije kako bi očuvala relativnu poziciju bloka u odnosu na miša tokom prevlačenja, dok updateConnections metoda automatski ažurira pozicije konekcija kada se blokovi pomere. Resize handles omogućavaju korisnicima da menjaju veličinu blokova pomeranjem corner handles, gde svaki handle ima specifičnu semantiku za promenu width i height dimenzija.

Inline editing omogućava korisnicima da direktno edituju tekst unutar blokova bez otvaranja modal dijaloga. Implementacija koristi text selection algoritme za omogućavanje korisnicima da selektuju delove teksta, pozicioniranje text cursor-a, i handling keyboard events za editovanje teksta. Text wrapping algoritam automatski deli dugačke tekstove na više linija da se uklapaju u širinu bloka, dok text measurement omogućava precizno pozicioniranje teksta i cursor-a.

Connection sistem omogućava povezivanje blokova kroz connection dots koji su pozicionirani na svakoj strani bloka. Implementacija koristi smart line drawing algoritam koji kreira multi-point polylines između blokova, gde algorithm automatski kreira smooth routing konekcija između blokova koji imaju iste X ili Y koordinate. Drag-to-connect funkcionalnost omogućava korisnicima da povuku vezu iz connection dot-a na jedan blok do connection dot-a na drugi blok, automatski kreiranje konekcije sa proper routing logikom. Implementacija takođe podržava brisanje konekcija klikom na konekciju i pritiskanjem Delete tastera.

Zoom i pan funkcionalnost implementirani su kroz canvas transform sistem koji koristi scale i offset vrednosti za transformaciju koordinatnog sistema. Implementacija koristi mouse wheel events za zoom in/out operacije, dok pan je implementiran kroz drag canvas operacije kada korisnik drži Spacebar i prevlači miš. View state se perzistira tokom session-a, omogućavajući korisnicima da se vrate na istu poziciju i zoom level nakon refresh-a.

#### 4.5.5 Activity log i audit trail

Activity log sistem implementiran je kroz ActivityLog model i ActivityLogService koji centralizuje logovanje svih korisničkih aktivnosti. Model čuva detaljne informacije o svakoj aktivnosti uključujući action, entity_type, entity_id, entity_name, user_id, organization_id, changes, i metadata polja. Ova struktura omogućava kompletan audit trail svih aktivnosti u sistemu, omogućavajući praćenje ko je šta uradio, kada, i sa kojim rezultatom.

ActivityLogService implementira statičke metode za logovanje različitih tipova aktivnosti uključujući user authentication, profile updates, task operations, project operations, team operations, i organizacione aktivnosti. Svaka metoda kreira aktivnost log entry sa relevantnim podacima, pozivajući `ActivityLog.logActivity` metodu koja čuva entry u bazi podataka. Implementacija koristi try-catch blokove za graceful handling grešaka, osiguravajući da greške u logovanju ne utiču na osnovne funkcionalnosti aplikacije.

Audit trail omogućava administratorskom korisniku da vidi kompletnu istoriju aktivnosti u sistemu, uključujući ko je radio šta i kada. Implementacija omogu odstupa filtriranje aktivnosti po različitim kriterijumima kao što su organizacija, korisnik, tip aktivnosti, i vremenski period, omogućavajući detaljnu analizu korišćenja sistema. Metadata polje omogućava čuvanje dodatnih informacija specifičnih za svaki tip aktivnosti, omogućavajući fleksibilno proširivanje tipova informacija koji se čuvaju u audit trail-u.

### 4.6 Razvojne prakse i optimizacije

Razvojne prakse i optimizacije su primenjene kroz različite tehnike i alate koji poboljšavaju kvalitet koda, održivost, i performanse aplikacije. Implementacija obuhvata modularni kod za ponovnu upotrebu, robustno rukovanje greškama, različite tehnike za optimizaciju performansi, i automatizovani deployment proces. Svaka praksa je primenjena sa fokusom na poboljšanje developer experience i produkcijskih performansi aplikacije.

#### 4.6.1 Modularnost i ponovno upotrebljiv kod

Modularnost koda implementirana je kroz Angular komponente i servise koji enkapsuliraju specifične funkcionalnosti u reusable module. Svaka komponenta implementira specifičnu funkcionalnost korisničkog interfejsa, omogućavajući kreiranje kompleksnijih interfejsa kombinovanjem jednostavnih komponenti. Modal komponente kao što su ModalCreateTaskComponent, ModalCreateProjectComponent, i ModalInviteUsersComponent su dizajnirane kao reusable komponente koje se mogu koristiti u više konteksta, omogućavajući deljenje funkcionalnosti između različitih delova aplikacije bez dupliranja koda.

Servisi su dizajnirani za maksimalnu ponovnu upotrebu, enkapsulirajući business logic koji nije vezan za specifičnu komponentu. AuthService, ProjectService, TaskService, i drugi servisi pružaju API za komponente, omogućavajući komponentama da koriste iste funkcionalnosti bez nepotrebnog dupliranja koda. Service Layer pattern omogućava održavanje i proširivanje funkcionalnosti bez uticaja na komponente koje koriste servise. Modeli su definisani kao TypeScript interfejsi koji omogućavaju type safety kroz celu aplikaciju, omogućavajući kompajler da detektuje greške u tipovima tokom razvoja.

Dependency Injection omogućava modularnu arhitekturu gde komponente deklarišu svoje zavisnosti, dok Angular DI sistem automatski upravlja instanciranje i injection, omogućavajući lako mock-ovanje zavisnosti za testiranje i fleksibilno zamena implementacija. Shared services kao što su LayoutService i CurrentOrganizationService omogućavaju deljenje stanja između komponenti bez direktne komunikacije, omogućavajući decoupled arhitekturu koja olakšava održavanje i proširivanje.

#### 4.6.2 Error handling i graceful degradation

Error handling je implementiran na više nivoa kako bi se osiguralo robustno rukovanje greškama kroz celu aplikaciju. Backend implementira centralizovani error handling middleware koji hvata sve greške i vraća strukturisane odgovore sa odgovarajućim HTTP status kodovima. Implementacija koristi try-catch blokove u svim async funkcijama, hvatajući greške i vraćajući smislene poruke greške umesto neovirisanih exceptiona. Mongoose validacije omogućavaju proveru integriteta podataka na nivou sheme, osiguravajući da se neispravni podaci ne mogu snimiti u bazi podataka.

Frontend implementira globalni error handling kroz HTTP interceptor koji hvata sve HTTP greške i prikazuje korisniku odgovarajuće poruke. Implementacija koristi try-catch blokove u komponentama za leafovanje specifičnih grešaka, dok operacije koje mogu da ne uspeju su wrapovane u appropriate error handling. Async validacija korišćena je kroz Angular forme koje omogućavaju proveru validnosti podataka na serveru pre submit-a, omogućavajući korisniku da vidi greške u real-time.

Graceful degradation omogućava aplikaciji da nastavi funkcionisanje čak i kada su određene funkcionalnosti nedostupne. Implementacija koristi feature flags za omogućavanje/onemogućavanje funkcionalnosti, omogućavajući aplikaciji da funkcioniše čak i ako neki delovi sistema nisu dostupni. Supabase integracija koristi graceful degradation gde aplikacija nastavlja funkcionisanje čak i ako Supabase nije konfigurisan, logujući upozorenja umesto bacanja grešaka. Polling mehanizam za notifikacije koristi error handling koji automatski vraća praznu listu notifikacija u slučaju greške, omogućavajući aplikaciji da nastavi funkcionisanje bez uticaja na ostale delove sistema.

#### 4.6.3 Performance optimizacije

Performance optimizacije implementirane su kroz različite tehnike uključujući lazy loading, caching, i optimizaciju zahtevima. Angular CLI automatski optimizuje build kroz tree-shaking koje uklanja nekorišćeni kod, minifikacije koje smanjuju veličinu fajlova, i uglification koje transformiše kod u optimizovan format za produkciju. Multi-stage Docker build koristi se za frontend gde se aplikacija prvo build-uje u build stage-u, a zatim se samo built fajlovi kopiraju u production image, smanjujući veličinu finalne slike.

MongoDB indeksiranje značajno poboljšava performanse upita tako što omogućava brzo pronalaženje dokumenata bez potrebe za full collection scan. Implementacija koristi select() metodu za dohvatanje samo potrebnih polja, smanjujući količinu podataka koja se prenosi iz baze podataka. Lean queries koriste se za konverziju Mongoose dokumenta u obične JavaScript objekte, smanjujući overhead povezan sa Mongoose dokumentima kada nisu potrebne dodatne Mongoose funkcionalnosti.

Caching strategija koristi localStorage za čuvanje korisničkih informacija, omogućavajući aplikaciji da se učita brže bez potrebe za dodatnim API pozivima. RxJS operatori `debounceTime` i `distinctUntilChanged` koriste se za ograničavanje učestalosti HTTP zahteva, optimizujući mrežne zahteve i poboljšavajući performanse. Polling interval za notifikacije je postavljen na 30 sekundi, omogućavajući ravnotežu između real-time informacija i performansi.

Nginx konfiguracija uključuje gzip kompresiju koja smanjuje veličinu fajlova za prenos, poboljšavajući brzinu učitavanja aplikacije. Sendfile direkcijom omogućava efikasnije serviranje statičkih fajlova, dok keep-alive konekcije smanjuju overhead povezan sa uspostavljenjem novih konekcija. Nginx takođe deli kao reverse proxy za API zahteve, omogućavajući load balancing i caching na nivou proxy-a.

#### 4.6.4 Deployment i kontejnerizacija (Docker, Nginx)

Deployment je automatizovan kroz Docker kontejnerizaciju koja omogućava konzistentno okruženje kroz različite faze razvoja i produkciju. Backend i frontend su pakovani u zasebne kontejnere koji se mogu nezavisno build-ovati, deploy-ovati, i skalirati. Docker Compose omogućava orkestraciju više kontejnera definisanjem međusobnih zavisnosti i konfiguracije okruženja. Multi-stage build koristi se za frontend gde se aplikacija prvo build-uje koristeći Node.js, a zatim se servi koristeći lightweight Nginx Alpine image.

Backend Dockerfile koristi Alpine Linux za minimizovanje veličine slike i brže pokretanje kontejnera. Non-root korisnik se kreira za bezbednije pokretanje aplikacije, dok healthcheck osigurava proveru statusa aplikacije tokom rada. Environment varijable omogućavaju konfiguraciju aplikacije bez potrebe za rebuild-om slike, omogućavajući lakše upravljanje različitim okruženjima kao što su development, staging, i production.

Nginx konfiguracija omogućava efikasno serviranje Angular SPA aplikacije kroz try_files direkciju koja pokušava da servira statičke fajlove prvo, a zatim vraća index.html za sve rute, omogućavajući Angular routing da funkcioniše ispravno. API proxy konfiguracija rutira API zahteve ka backend kontejneru, omogućavajući frontend kontejneru da komunicira sa backend-om. Gzip kompresija se koristi za smanjivanje veličine fajlova za prenos, poboljšavajući performanse učitavanja.

Docker Compose definiše mrežu za komunikaciju između kontejnera, omogućavajući sigurnu internu komunikaciju bez otvaranja nepotrebnih portova. Volume mounting omogućava razvoj sa hot reload funkcionalnost, dok perzistentni volumeni osiguravaju čuvanje podataka iz baze podataka između restarta kontejnera. Restart policy osigurava automatsko ponovo pokretanje kontejnera u slučaju neočekivanih grešaka.


## 5. FUNKCIONALNOSTI

Funkcionalnosti sistema predstavljaju skup mogućnosti koje aplikacija pruža korisnicima za upravljanje projektima, taskovima, timovima i organizacijama. Svaka funkcionalnost je implementirana sa fokusom na jednostavnost korišćenja i intuitivno korisničko iskustvo, omogućavajući korisnicima da efikasno vode sve aspekte projektnog poslovanja. Funkcionalnosti su organizovane po entitetima i tipovima korisnika, omogućavajući jasno razumevanje mogućnosti sistema.

### 5.1 Upravljanje korisnicima i autentifikacija

Upravljanje korisnicima omogućava kreiranje naloga, prijavljivanje u sistem, i upravljanje korisničkim profilom i postavkama. Funkcionalnosti autentifikacije pružaju bezbedan pristup sistemu, dok upravljanje profilom omogućava korisnicima da prilagode aplikaciju svojim potrebama i preferencama.

#### 5.1.1 Registracija i prijava

Registracija omogućava kreiranje novog korisničkog naloga putem registracione forme koja zahteva unos osnovnih podataka uključujući ime, prezime, username, email adresu, lozinku, datum rođenja i opciono broj telefona, departman i poziciju. Lozinka mora da zadovoljava stroge zahteve bezbednosti uključujući minimalno 8 karaktera, kombinaciju slova i brojeva, minimum 3 slova, bar 1 broj, bar 1 specijalan karakter, i bar 1 veliko slovo. Aplikacija pruža real-time validaciju lozinke gde se prikazuju checkmarks za svaki kriterijum dok korisnik unosi lozinku, omogućavajući mu da vidi koje zahteve treba da ispuni. Dodatna provera potvrđuje da se nova lozinka i potvrda lozinke poklapaju, sprečavajući greške pri unosu.

Nakon uspešne registracije, korisnik se automatski prijavljuje u sistem i preusmerava na dashboard, eliminišući dodatni korak prijave. Aplikacija automatski detektuje da li je korisnik već prijavljen i preusmerava ga na odgovarajući dashboard bez prikazivanja prijavne stranice, poboljšavajući korisničko iskustvo. Tema aplikacije može biti prebačena između light i dark mode čak i na login stranici, omogućavajući korisnicima da prilagode interfejs svojim preferencama pre nego što se prijave.

Prijava omogućava postojećim korisnicima da pristupe sistemu koristeći email adresu i lozinku. Forma za prijavu implementira validaciju koristeći Angular reactive forms gde se sva polja validiraju u real-time prilikom unosa podataka. Implementacija rukuje različitim scenarijima grešaka uključujući neispravne kredencijale, zabranjene korisničke naloge, i greške na serveru, prikazujući odgovarajuće poruke korisniku. Nakon uspešne prijave, korisnik se preusmerava na odgovarajući dashboard koji zavisi od tipa korisnika - administratorski korisnici su preusmereni na admin dashboard dok obični korisnici su preusmereni na user dashboard.

#### 5.1.2 Profil korisnika

Profil korisnika omogućava prikaz i editovanje osnovnih korisničkih informacija uključujući ime, prezime, email adresu, broj telefona, poziciju, i avatar sliku. Korisnik može da edituje svoje podatke kroz modal formu koja omogućava ažuriranje nekih polja dok sprječava promenu drugih polja kao što je email koji se koristi kao jedinstveni identifikator. Avatar upload funkcionalnost omogućava korisnicima da upload-uju svoju sliku profila koja je automatski procesirana, validirana po tipu i veličini fajla, i upload-ovana u Supabase Storage pre nego što se URL čuva u bazi podataka.

Promena lozinke omogućava korisnicima da ažuriraju svoju lozinku zadavanjem trenutne lozinke i nove lozinke koja mora da zadovoljava iste zahteve bezbednosti kao pri registraciji. Implementacija pruža real-time validaciju nove lozinke sa vizuelnim indikatorima koji pokazuju koje zahteve korisnik ispunjava. Pored toga, korisnik može kreirati novu organizaciju direktno iz profil stranice, omogućavajući brzo prebacivanje na novo okruženje za upravljanje projektima. Pregled organizacija prikazuje sve organizacije čiji je korisnik član, informacije o ulozi u svakoj organizaciji, i omogućava prebacivanje između različitih organizacija.

Pregled profila drugih korisnika omogućava administratorskim korisnicima i korisnicima sa odgovarajućim dozvolama da vide profile drugih korisnika u svojim organizacijama. Implementacija omogućava navigaciju ka profilu drugog korisnika klikom na korisnikovo ime kroz aplikaciju, dok administratorski korisnici mogu pristupiti profilu direktno iz admin panel-a za upravljanje korisnicima. Profil stranica automatski detektuje da li je korisnik gleda svoj lični profil ili profil drugog korisnika, prikazujući odgovarajuće opcije za editovanje.

#### 5.1.3 Postavke korisnika

Postavke korisnika omogućavaju prilagođavanje notifikacionih preferencija, tematskih postavki, i ostalih personalizacija. Notifikacione postavke omogućavaju korisnicima da kontrolišu za koje događaje žele da dobijaju notifikacije, podeljeno u kategorije uključujući Task notifikacije (task assigned, task completed, task overdue, task due soon, priority changes, due date changes), Team notifikacije (member added, member removed, role changed, organization invitation), General notifikacije (comment mention, comment added), i System notifikacije (system announcements, maintenance notices).

Svaka notifikaciona postavka može biti individualno uključena ili isključena, omogućavajući korisnicima da fino podešavaju svoje notifikaciono iskustvo prema svojim potrebama. Implementacija omogućava bulk toggle operacije na nivou kategorije gde korisnik može uključiti ili isključiti sve notifikacije iz jedne kategorije jednim klikom. Opcija za reset na default postavke omogućava korisnicima da brzo resetuju sve postavke na predefinisane vrednosti ako žele da pojednostave konfiguraciju. Postavke se automatski čuvaju u bazi podataka nakon svake promene, omogućavajući trenutno primenjivanje novih postavki.

### 5.2 Upravljanje organizacijama

Upravljanje organizacijama omogućava korisnicima da kreiraju i upravljaju svojim organizacijama, konfigurišu postavke, upravljaju članovima, i integrišu eksterne servise za bolju saradnju. Funkcionalnosti organizacionog upravljanja pružaju kontrolu nad svim aspektima rada u okviru jedne organizacije, omogućavajući kreiranje i prilagođavanje radnog okruženja prema specifičnim potrebama tima.

#### 5.2.1 Kreiranje organizacije

Kreiranje organizacije omogućava korisnicima da kreiraju novu organizaciju putem modal forme koja zahteva unos osnovnih podataka uključujući naziv organizacije (obavezno polje), opis, industriju, i veličinu organizacije. Veličina organizacije se bira iz padajuće liste sa opcijama uključujući 1-10, 11-50, 51-200, 201-500, i 500+ zaposlenih. Nakon kreiranja, organizacija se automatski postavlja kao aktivna organizacija korisnika, a korisnik dobija ulogu owner-a u toj organizaciji. Kreirana organizacija zahteva odobrenje od strane system administratora pre nego što postane potpuno funkcionalna, osiguravajući kontrolisani proces registracije novih organizacija.

Korisnik može kreirati organizaciju direktno iz profil stranice ili iz dashboard-a, omogućavajući brz pristup funkciji kreiranja organizacije. Modal forma za kreiranje organizacije implementira validaciju svih polja u real-time, prikazujući odgovarajuće poruke o greškama ako korisnik pokuša da submituje neispravne podatke. Nakon kreiranja, automatski se generiše rezime nove organizacije sa linkom za navigaciju ka dashboard-u organizacije.

#### 5.2.2 Postavke organizacije

Postavke organizacije omogućavaju owner-u organizacije da upravlja svim aspektima organizacije uključujući izmenu osnovnih informacija, upload organizacijskog avatara, konfigurisanje task tipova, pregled članova, i upravljanje integracijama. Mogućnosti postavki organizacije dostupne su samo owner-u organizacije, osiguravajući kontrolu nad kritičnim funkcionalnostima organizacije.

Izmena osnovnih informacija omogućava owner-u da ažurira naziv organizacije, opis, industriju, i veličinu organizacije kroz modal formu. Forma pre-populira postojeće podatke organizacije, omogućavajući lakše kreiranje izmena bez potrebe za ponovnim unosom svih polja. Veličina organizacije se automatski ažurira na osnovu stvarnog broja članova organizacije, omogućavajući tačne statistike o organizaciji.

Upload organizacijskog avatara omogućava owner-u da upload-uje logotip ili avatar sliku organizacije koja će se prikazivati kroz aplikaciju. Avatar je automatski validiran po tipu fajla (samo slike) i veličini (maksimum 5MB), upload-ovan u Supabase Storage, i automatski povezan sa organizacijom. Ako organizacija nema upload-ovan avatar, prikazuju se inicijali organizacije koje se generišu na osnovu naziva organizacije.

Konfigurisanje task tipova omogućava owner-u organizacije da definiše custom tipove taskova specifične za organizaciju, dopunjavajući osnovne tipove (task, bug fix, feature, research). Task tipovi se kreiraju unošenjem naziva i automatski se čuvaju na nivou organizacije, omogućavajući članovima organizacije da koriste te tipove prilikom kreiranja novih taskova. Owner može da ukloni bilo koji task tip koji je dodat, uz mogućnost da se koriste samo task tipovi koji su aktuelno konfigurisani.

#### 5.2.3 Pregled članova organizacije

Pregled članova organizacije omogućava prikaz svih korisnika koji su članovi organizacije, uključujući informacije o imenu, email adresi, poziciji, i avatar-u svakog člana. Organizacija automatski preračunava broj članova na osnovu stvarnog članstva u organizaciji, prikazujući tačan broj aktivnih članova bez obzira na unesenu veličinu organizacije. Klikom na profil člana, korisnik se navigira na profil stranicu tog člana, omogućavajući detaljnije pregledanje informacija.

Implementacija filtrira članove na osnovu njihovih uloga u organizaciji (owner, manager, employee), omogućavajući owner-u i managerima da vide kompletnu strukturu organizacije. Svi članovi koji su deo organizacije imaju pristup listi članova, ali samo owner i manageri imaju mogućnost dodavanja i uklanjanja članova iz organizacije kroz proces pozivanja.

#### 5.2.4 Integracija sa Slack-om

Integracija sa Slack-om omogućava owner-u organizacije da poveže organizaciju sa Slack workspace-om, omogućavajući automatsku sinhronizaciju notifikacija i slanje task-related poruka direktno u Slack kanale. Integracija omogućava bi-directional komunikaciju između aplikacije i Slack-a, omogućavajući članovima tima da dobijaju notifikacije u svojoj preferiranoj komunikacionoj platformi.

Povezivanje sa Slack-om se inicira klikom na "Connect Slack" dugme koje redirect-uje owner-a na Slack OAuth page gde se izvršava autentifikacija i autorizacija pristupa workspace-u. Nakon uspešnog povezivanja, owner može da konfiguriše koje Slack kanale želi da koristi za notifikacije, pri čemu može odabrati više kanala i postaviti jedan kao podrazumevani kanal. Testiranje integracije omogućava owner-u da proveri da li je povezivanje uspešno pre nego što počne da koristi funkcije.

Slanje custom poruka omogućava owner-u da šalje proizvoljne poruke u odabrani Slack kanal, s automatskim dodavanjem @everyone mention-a na početak poruke radi obaveštavanja svih članova kanala. Kreiranje pollova u Slack-om omogućava owner-u da kreira ankete sa custom pitanjem i opcijama, koje se automatski prikazuju kao interaktivni Slack poll sadržaj. Odspajanje Slack integracije omogućava owner-u da prekine povezivanje sa Slack workspace-om bilo kada sa potvrdom akcije radi sprečavanja slučajnog odspajanja.

Kreiranje taskova direktno iz Slack-a omogućava korisnicima da kreiraju taskove bez napuštanja Slack okruženja koristeći interaktivni modal dialog. Modal dialog se otvara kada korisnik pritisne dugme za kreiranje taska koje se može postaviti u bilo kojem Slack kanalu. Forma u modal dialog-u omogućava unos osnovnih informacija o tasku uključujući naziv taska (obavezno polje), opis, prioritet (low, medium, high, urgent), tip taska (task, bug, feature, improvement, epic), datum početka, i datum završetka. Modal implementira validaciju podataka gde se prikazuju poruke o greškama ako korisnik pokuša da submituje formu sa nedostajućim ili neispravnim podacima.

Implementacija automatski mapira Slack korisnika na korisnika u aplikaciji koristeći Slack user ID ili email adresu, omogućavajući sinhronizaciju interakcija između dva sistema. Nakon uspešnog kreiranja taska, korisnik dobija potvrdu u Slack-u sa linkom ka kreiranom tasku, omogućavajući brz pristup zadatku. Kreirani task automatski se sinhronizuje sa aplikacijom i dostupan je svim članovima organizacije putem web interfejsa.

Interaktivne komponente Slack-a pružaju i funkcionalnost "claim task" gde korisnici mogu direktno da preuzmu task klikom na dugme u Slack notifikaciji, automatski se dodajući kao assignee na task. Dugme "claim task" se prikazuje u notifikacijama za nove taskove, omogućavajući brzo preuzimanje zadataka bez otvaranja aplikacije. Nakon što korisnik preuzme task, dugme se automatski uklanja iz poruke u Slack-u, osiguravajući da se samo jedan korisnik dodeli tasku.

### 5.3 Upravljanje projektima

Upravljanje projektima omogućava korisnicima da kreiraju i upravljaju projektima organizacije, prate napredak, i upravljaju taskovima unutar projekata. Funkcionalnosti projekata pružaju centralnu tačku za organizaciju posla, omogućavajući jasno praćenje ciljeva i responsibilnosti tima.

#### 5.3.1 Kreiranje i editovanje

Kreiranje projekta omogućava owner-u i managerima organizacije da kreiraju nove projekte putem modal forme koja zahteva unos naziva projekta (obavezno polje), opcijonalne deskripcije, naziva klijenta, i datuma početka i završetka projekta. Modal forma implementira validaciju svih polja, prikazujući odgovarajuće poruke o greškama ako korisnik pokuša da submituje neispravne podatke. Nakon kreiranja, projekt se automatski postavlja na status "planning" i članovima organizacije postaje dostupan u listi projekata.

Editovanje projekta omogućava owner-u, managerima i kreatoru projekta da ažuriraju osnovne informacije o projektu uključujući naziv, deskripciju, klijenta, status, i datume. Status projekta se može ažurirati na različite vrednosti uključujući planning, active, on-hold, completed, i archived, omogućavajući reprezentaciju različitih faza projekta. Modal forma za editovanje pre-populira postojeće podatke projekta, omogućavajući lakše kreiranje izmena bez potrebe za ponovnim unosom svih polja. Svaka izmena se automatski sinhronizuje sa drugim delovima aplikacije, osiguravajući konzistentnost podataka kroz sistem.

Projekti automatski dobijaju jedinstveni broj projekta (project number) koji se generiše na osnovu rednog broja projekta u sistemu, omogućavajući lakše referenciranje projekata u komunikaciji i dokumentaciji. Kreiranje i izmene projekata se loguju u activity log, omogućavajući audit trail svih promena i pristupa projektima.

#### 5.3.2 Članovi projekta

Članovi projekta se automatski prate na osnovu dodeljenih taskova u projektu, omogućavajući dinamičko ažuriranje listi članova projekta bez eksplicitnog dodavanja. Kada se task dodeli korisniku, taj korisnik automatski postaje član projekta ako već nije, omogućavajući refleksiju stvarne angažovanosti tima na projektu. Lista članova projekta prikazuje sve korisnike koji imaju bar jedan task dodeljen u okviru projekta, sa informacijama o imenu, avatar-u, i poziciji.

Prikaz članova projekta implementiran je kroz avatar mrežu gde se svaki član prikazuje sa svojim avatar-om ili inicijalima ako nema postavljen avatar. Klikom na avatar člana, korisnik se navigira na profil stranicu tog člana, omogućavajući detaljnije pregledanje informacija o članu. Hover nad avatar-om prikazuje tooltip sa imenom i pozicijom člana, omogućavajući brzu identifikaciju članova tima.

Dinamičko ažuriranje listi članova omogućava automatsko dodavanje novih članova kada se kreiranje task dodeli novom korisniku, i automatsko uklanjanje članova kada se svi njihovi taskovi završe ili obrišu. Implementacija osigurava da se lista članova projekta uvek odražava trenutno stanje taskova u projektu, omogućavajući real-time praćenje tima.

#### 5.3.3 Praćenje napretka

Praćenje napretka projekta implementirano je kroz progress bar koji prikazuje procenat završenosti projekta izračunat na osnovu broja completed taskova u odnosu na ukupan broj taskova. Progress bar vizuelno prikazuje progres projekta sa bojama koje reflektuju status (zeleno za completed, žuto za in-progress), omogućavajući brzo razumevanje stanja projekta na prvi pogled. Implementacija automatski preračunava napredak kada se task prebaci u status "done" ili kada se novi task doda projektu, osiguravajući real-time ažuriranje napretka.

Projekti pružaju dva pristupa pregledu taskova: table view i timeline view (Gantt chart). Table view prikazuje sve taskove projekta organizovane u kolone po statusima (todo, in-progress, review, done, blocked), omogućavajući drag-and-drop interakciju za promenu statusa taskova. Timeline view prikazuje taskove kao horizontalne trake u Gantt dijagramu, omogućavajući vizuelno praćenje vremenskog raspona i preklapanja taskova. Switch između dva prikaza omogućava brzu promenu jednim klikom, omogućavajući korisnicima da biraju pristup koji najbolje odgovara njihovim potrebama.

Projekti omogućavaju kreiranje novih taskova direktno iz projekta putem modal forme koja prikazuje samo relevantne opcije za kreiranje taska vezanog za projekt. Forma omogućava unos osnovnih informacija o tasku uključujući naziv, deskripciju, tip, prioritet, datume, i dodelu članovima ili timovima. Kreirani taskovi se automatski povezuju sa projektom, omogućavajući organizovani pristup taskovima i praćenju napretka projekta.

### 5.4 Upravljanje taskovima

Upravljanje taskovima predstavlja centralnu funkcionalnost sistema za organizaciju i praćenje rada. Funkcionalnosti physique taskova omogućavaju detaljnu kontrolu nad svim aspektima zadatka od kreiranja do završetka, uz napredne opcije za dodelu, komunikaciju i time tracking.

#### 5.4.1 Kreiranje i editovanje

Kreiranje taskova omogućava owner-ima, managerima i employee-ima da kreiraju nove taskove putem modal forme koja zahteva unos naziva taska (obavezno polje), opcionog opisa, projekta (general task ako nije vezan za projekt), prioriteta, tipa taska, i datuma početka i završetka. Tip taska se bira iz custom tipova definisanih od strane organizacije ili osnovnih tipova (task, bug, feature, improvement, epic), omogućavajući prilagođavanje klasifikacije taskova prema potrebama organizacije. Datum završetka se validira tako da ne može biti pre datuma početka, osiguravajući logičnu vremensku sekvencu.

Modal forma implementira validaciju svih polja sa real-time prikazom grešaka, omogućavajući korisniku da odmah vidi probleme sa formom. Posle kreiranja, taskovi automatski dobijaju jedinstveni broj taska i display number koji se koristi za referenciranje taskova u komunikaciji. Kreiranje taskova iz aplikacije automatski se sinhronizuje sa Slack-om ako je integracija aktivna, omogućavajući real-time notifikacije članovima tima.

Editovanje taskova omogućava kreiranja taska, dodeljenih korisnika, owner-ima i managerima da ažuriraju sve informacije o tasku. Task detail stranica prikazuje kompletan pregled taska uključujući osnovne informacije, komentare, time entries, assignee progress, i status history. Inline editovanje deskripcije omogućava brzu izmenu opisa taska kroz modal formu, dok kompletnije editovanje omogućava izmenu prioriteta, statusa, datuma završetka, i drugih atributa. Svi korisnici imaju mogućnost da komentarišu task, ali samo dodeljeni korisnici i owner-i mogu da menjaju osnovne informacije o tasku.

#### 5.4.2 Status i prioritet

Status taska definiše trenutnu fazu rada na tasku i može biti podešen na todo, in-progress, review, done, ili blocked. Status se promenjuje kroz Kanban board gde korisnici mogu drag-and-drop da pomeraju taskove između kolona, ili direktno iz task detail stranice putem dropdown menija. Promena statusa automatski se loguje u status history zajedno sa korisnikom koji je izvršio promenu i eventualnim komentarom, omogućavajući kompletan audit trail napretka taska. Pri prelasku u status "done", sistem automatski postavlja completed_at datum na trenutni datum i vreme.

Prioritet taska se postavlja na jednu od četiri vrednosti: low (niski), medium (srednji), high (visoki), ili urgent (hitno). Prioritet se vizuelno označava kroz kanban board i task table koristeći različite boje i ikone, omogućavajući korisnicima da brzo identifikuju hitne taskove. Prioritet taska može biti izmenjen bilo kada kroz dropdown iz task detail stranice, omogućavajući ažuriranje značaja taska kada se promene okolnosti ili prioriteti projekta.

Implementacija kombinuje status i prioritet za filtriranje i sortiranje taskova, omogućavajući korisnicima da fokusiraju na taskove koji su kritični ili zablokirani. Taskovi sa prioritetom "urgent" i statusom "blocked" automatski se prikazuju na vrhu liste taskova u obaveštenjima, osiguravajući da primaju neposrednu pažnju tima.

#### 5.4.3 Dodela i komentari

Dodela taskova omogućava kreatoru taska da dodeli task jednom ili više korisnika, ili cele timove. Kada se task dodeli timu, svi članovi tima automatski dobijaju notifikaciju i mogu preuzeti task putem "claim task" opcije. Search funkcionalnost u modal-u za dodelu omogućava pretragu korisnika po imenu ili email adresi, olakšavajući pronalaženje i dodelu ispravnih članova tima. Dodeljeni korisnici dobijaju immediate notifikaciju o novom tasku putem aplikacije i opciono Slack-a ako je integracija aktivna.

Komentari na taskovima omogućavaju komunikaciju između dodeljenih korisnika i drugih članova organizacije o detaljima taska. Komentari podržavaju mention sistem gde korisnici mogu da mention-uju druge korisnike koristeći @ simbol preko imena korisnika, automatski ih označavajući u obaveštenju. Mention dropdown se prikazuje automatski kada korisnik kuca @ simbol, omogućavajući brz odabir korisnika koji treba da prime notifikaciju. Komentari mogu biti editovani i obrisani od strane autora komentara, sa vizuelnim indikatorom (edited) koji se prikazuje kada je komentar izmenjen.

Dodeljeni korisnici mogu koristiti "Take Task" opciju za eksplicitno preuzimanje taska ako task nema dodeljenog korisnika ili ako žele da budu glavni assignee. "Abandon Task" opcija omogućava dodeljenom korisniku da se ukloni iz taska ako više nema kapaciteta ili znanja za rad na tasku. Napredak dodeljenih korisnika se prati putem assignee_progress koji može biti pending, in_progress, ili completed, omogućavajući transparentni pregled napretka svakog dodeljenog korisnika.

#### 5.4.4 Time tracking

Time tracking omogućava dodeljenim korisnicima da log-uju vreme provedeno na tasku, omogućavajući tačno merenje radnog vremena i analitiku. Korisnici mogu dodati time entry unosom broja sati i opcionalnog opisa rada obavljenog za taj period. Time entry automatski se povezuje sa korisnikom koji log-uje vreme i trenutnim datumom i vremenom, omogućavajući kompletan historiat rada na tasku.

Taskovi mogu imati definisan estimated_hours (procenjeni broj sati) što omogućava poređenje planiranog i stvarnog vremena provedenog na tasku. Sistem automatski preračunava remaining_hours na osnovu total_time_tracked, omogućavajući vremensko planiranje i upravljanje resursima. Time entries se prikazuju u task detail view-u sa svim relevantnim informacijama uključujući korisnika koji je log-ovao vreme, broj sati, opis, i datum entry-ja.

Sve time entries se loguju u activity log, omogućavajući administratorskim korisnicima da prate vremensku evidenciju rada kroz organizaciju. Implementacija podržava filtering time entries po korisniku, datumu, i task-u, omogućavajući detaljnu analitiku vremena provedenog na projektima i taskovima.

### 5.5 Upravljanje timovima

Upravljanje timovima omogućava organizaciji i managerima da kreiraju i upravljaju timovima unutar organizacije, dodeljuju članove, i postavljaju team lead-ove. Funkcionalnosti timova pružaju strukturirani pristup organizaciji rada na nivou tima, omogućavajući jasnu hijerarhiju i responsibilnosti.

#### 5.5.1 Kreiranje timova

Kreiranje timova omogućava owner-u i managerima organizacije da kreiraju nove timove putem modal forme koja zahteva unos naziva tima (obavezno polje), opcionog opisa tima, i tim lead-a. Tim lead se bira iz padajuće liste članova organizacije, i postavljeni tim lead automatski postaje član tima sa rolom "lead". Kreiranje tima automatski dodaje kreatora tima kao manager-a tima, omogućavajući kontrolu nad timom.

Modal forma implementira validaciju svih polja, zahtevajući da se unese naziv tima i da se odabere tim lead pre submitujeva. Nakon kreiranja, tim se automatski aktivira i postaje dostupan članovima organizacije za dodelu taskova i projekata. Kreiranje tima automatski ažurira member count organizacije i loguje aktivnost u activity log.

#### 5.5.2 Članstvo

Upravljanje članstvom u tim-u omogućava managerima i team lead-ovima dodavanje i uklanjanje članova iz tima, i postavljanje team lead-a. Članovi organizacije mogu biti dodati u tim putem modal-a za invitaciju članova gde se prikazuje lista svih članova organizacije koji nisu deo tima. Dodavanje člana u tim automatski dodeljuje tom korisniku notifikaciju o tome što je dodat u tim, omogućavajući promptno obaveštavanje o promeni članstva.

Uklanjanje članova iz tima omogućava managerima i team lead-ovima da uklone neaktivne ili neispravne članove iz tima. Uklanjanje člana automatski loguje aktivnost i šalje notifikaciju uklonjenom članu, omogućavajući transparentnost promena u timu. Lista članova tima se prikazuje sa informacijama o imenu, poziciji, ulozi u timu (lead ili member), i avatar-u, omogućavajući pregled sastava tima.

Prikaz članova tima omogućava filtering po svim članovima organizacije ili samo članovima odabranih timova, olakšavajući pronalaženje i pregledanje informacija o članovima. Search funkcionalnost omogućava pretragu članova po imenu, prezimenu, email-u, ili username-u, pomažući brzo lociranje konkretnih korisnika.

#### 5.5.3 Upravljanje ulogama

Upravljanje ulogama u tim omogućava promenu uloge članova tima i postavljanje novog team lead-a. Team lead ima posebne privilegije uključujući mogućnost dodavanja i uklanjanja članova iz tima, i dodelu taskova članovima tima. Promocija člana na team lead omogućava managerima da delegiraju odgovornost za tim, automatski postavljajući stare team lead-a na član status.

Promocija team lead-a zahteva potvrdu pre izvršavanja operacije, osiguravajući da se promene ne izvršavaju slučajno. Promenom team lead-a, stari team lead gubi svoje privilegije i postaje običan član tima, dok novi team lead dobija sve privilegije upravljanja tim-om. Promena uloga automatski se sinhronizuje kroz aplikaciju, omogućavajući odmah primenu novih privilegija.

Editovanje tima omogućava managerima i team lead-ovima da ažuriraju naziv i opis tima, omogućavajući održavanje tačnih informacija o timu. Sve promene timova se loguju u activity log, omogućavajući kompletan audit trail promena članstva i uloga u organizaciji.

### 5.6 Notifikacije

Notifikacije omogućavaju real-time obaveštavanje korisnika o važnim događajima u sistemu, promenama taskova, i aktivnostima drugih članova tima. Implementacija pruža sistemske notifikacije putem web interfejsa i integraciju sa Slack-om za dodatne kanale komunikacije.

#### 5.6.1 Sistemske notifikacije

Sistemske notifikacije omogućavaju real-time obaveštavanje korisnika o aktivnostima relevantnim za njih u sistemu. Notifikacije se prikazuju u dropdown meniju na navibar-u aplikacije sa indikatorom broja nepročitanih notifikacija, omogućavajući korisnicima da brzo vide novi sadržaj. Notifikacije se kategorizuju po tipu uključujući task assigned, task completed, task overdue, task due soon, member added, member removed, organization invitation, comment mention, i system announcements.

Notifikacije se automatski osvežavaju svakih 20 sekundi putem polling mehanizma, omogućavajući real-time ažuriranje bez potrebe za ručnim osvežavanjem stranice. Unread count se automatski prati i prikazuje badge sa brojem nepročitanih notifikacija, omogućavajući korisnicima da vidi koliko ima novih poruka. Mark all as read funkcionalnost omogućava korisnicima da označe sve notifikacije kao pročitane jednim klikom, omogućavajući brzo čišćenje notifikacionog centra.

Po kliku na notifikaciju, korisnik se navigira na relevantnu stranicu u aplikaciji (task detail, project detail, profil, itd.), omogućavajući direktan pristup sadržaju o kome se radi notifikacija. Implementacija omogućava brisanje pojedinačnih notifikacija ili označavanje kao read/unread, omogućavajući korisnicima da organizuju svoje notifikacije. Notifikacije page prikazuje kompletnu listu notifikacija sa filterima po tipu i statusu (read/unread), omogućavajući pregledanje istorije svih obaveštenja.

#### 5.6.2 Slack integracija

Slack integracija notifikacija omogućava owner-u organizacije da poveže aplikaciju sa Slack workspace-om, omogućavajući slanje task-related notifikacija direktno u Slack kanale. Integracija koristi OAuth protokol za bezbednu autentifikaciju i autorizaciju pristupa Slack workspace-u. Nakon uspešnog povezivanja, owner može da odabere jedan ili više Slack kanala za primanje notifikacija, i postavi podrazumevani kanal za sve task notifikacije.

Implementacija omogućava testiranje integracije pre korišćenja, omogućavajući owner-u da proveri da li su notifikacije uspešno konfigurisane. Notifikacije koje se šalju u Slack uključuju informacije o tasku, dodeljenom korisniku, prioritetu, i link ka tasku u aplikaciji, omogućavajući članovima tima da direktno pristupe tasku iz Slack-a. Interactive components omogućavaju korisnicima da direktno preuzmu task klikom na "Claim Task" dugme u notifikaciji, eliminišući potrebu za otvaranjem web aplikacije.

Slack notifikacije mogu biti povezane sa sistemskim notifikacijama ili postavljene kao alternativa, omogućavajući korisnicima da biraju svoj preferiran kanal za obaveštenja. Konfiguracija kanala omogućava fine-grained kontrolu nad tim koji Slack kanal prima koje tipove notifikacija, omogućavajući organizaciju komunikacije prema potrebama tima.

#### 5.6.3 Podešavanja

Podešavanja notifikacija omogućavaju korisnicima da kontrolišu za koje tipove događaja žele da dobijaju notifikacije, omogućavajući personalizaciju notifikacionog iskustva. Podešavanja su organizovana u kategorije uključujući Task notifikacije, Team notifikacije, General notifikacije, i System notifikacije, omogućavajući logičku grupisanje opcija. Svaka notifikacija može biti individualno uključena ili isključena, omogućavajući finu kontrolu nad tokom informacija.

Bulk toggle operacije omogućavaju korisnicima da uključe ili isključe sve notifikacije iz jedne kategorije jednim klikom, omogućavajući brzu konfiguraciju. Reset na default postavke omogućava brzo vraćanje na predefinisane vrednosti, omogućavajući lakšu konfiguraciju za korisnike koji žele da pojednostave svoje postavke. Postavke se automatski čuvaju nakon svake promene i primenjuju se trenutno na sve buduće notifikacije.

Implementacija osigurava da važne notifikacije kao što su task assigned i task overdue ostaju uključene po defaultu, osiguravajući da korisnici ne izgube neophodna obaveštenja. Notifikacione postavke se sinhronizuju između različitih uređaja i browser-a za istog korisnika, omogućavajući konzistentno iskustvo pristupa iz više platformi.

### 5.7 Vizuelizacija i analitika

Vizuelizacija i analitika pružaju intuitivne načine za pregledanje i analizu projektnog stanja, taskova, i tim sastava. Funkcionalnosti vizuelizacije omogućavaju različite pristupe prezentaciji podataka uključujući Gantt dijagrame, priority chart-ove, planning canvas, i dashboard preglede.

#### 5.7.1 Gantt dijagrami

Gantt dijagrami omogućavaju vizuelno praćenje taskova preko vremenske ose, prikazujući svaki task kao horizontalnu traku sa početnim i završnim datumom. Implementacija automatizuje generisanje Gantt data na osnovu start_date i due_date svakog taska, organizujući taskove po tipu u odvojene redove. Navigation funkcija omogućava korisnicima da pomeraju mesece napred i nazad pomoću navigation dugmića, omogućavajući pregledanje taskova za različite vremenske periode.

Taskovi se prikazuju kao horizontalne trake sa pozicijom izračunatom na osnovu start datuma i width-om izračunatim na osnovu dužine trajanja. Vizuelna reprezentacija prikazuje različitim bojama prioritete taskova (zeleno za low, žuto za medium, narandžasto za high, crveno za urgent), omogućavajući brzo identifikovanje hitnih taskova. Klik na task navigira korisnika na task detail stranicu, omogućavajući pristup svim informacijama o tasku.

Filtering funkcije omogućavaju korisnicima da filtrirati taskove po prioritetu i projektu, omogućavajući fokus na specifične aspekte projekta. Project filter omogućava prikaz taskova za odabrani projekat ili general taskova (taskova bez projekta), dok priority filter omogućava uključivanje ili isključivanje taskova sa određenim prioritetima. Automatski preračunavanje Gantt data kada se taskovi ažuriraju ili dodaju novi taskovi omogućava real-time ažuriranje vizuelizacije.

#### 5.7.2 Priority chart

Priority chart omogućava prikaz distribucije taskova po prioritetu i statusu koristeći Chart.js pie chart implementaciju. Grafik prikazuje procenat i broj taskova za svaku kategoriju prioriteta (low, medium, high, urgent) sa različitim bojama za svaku kategoriju, omogućavajući brzu vizuelizaciju raspodele posla. Implementacija automatski preračunava procenat i broj taskova za svaku kategoriju na osnovu trenutnih taskova, omogućavajući real-time ažuriranje podataka.

Additional statistics prikazuju ukupan broj taskova, procenat završenih taskova, ukupan broj projektova, i broj aktivnih projekata, omogućavajući brz pregled stanja organizacije. Filtering opcije omogućavaju korisnicima da filtrirati taskove po projektu ili dodeljenom korisniku, omogućavajući customizovane vizuelizacije za specifične potrebe. Chart se automatski resize-uje kada se promeni veličina prozora, osiguravajući optimalan prikaz na različitim veličinama ekrana.

Status chart prikazuje distribuciju taskova po statusima (todo, in-progress, review, done, blocked), omogućavajući brzu vizuelizaciju napretka taskova. Implementacija podržava dodatne grafikone kao što su type distribution koji prikazuje raspodelu taskova po tipovima (task, bug, feature, itd.), omogućavajući kompletnu analitiku rada u organizaciji.

#### 5.7.3 Planning canvas

Planning canvas omogućava interaktivno kreiranje i uređivanje vizuelnih blokova koji predstavljaju koncepte, ideje, ili odluke putem custom HTML5 Canvas implementacije. Korisnici mogu kreirati blokove klikom na canvas, editovati ih putem inline editing funkcionalnosti, i povezivati ih koristeći line-ove koji se automatski ažuriraju kada se blok pomera. Drag-and-drop funkcionalnost omogućava korisnicima da pomeraju blokove po canvas-u, dok multi-selection omogućava odabir i pomeranje više blokova odjednom.

Zoom i pan funkcije omogućavaju korisnicima da zumiraju na delove canvas-a ili pomaraju pogled, omogućavajući rad sa velikim canvas-ima bez gubitka preglednosti. Automatski rendering i ocrtavanje blokova i linija osigurava smooth interakciju i brzo iscrtavanje canvas-a pri promeni stanja. Vizuelne prilagođavanje uključuje custom boje blokova, različite tipove linija, i font stilove za tekst unutar blokova, omogućavajući potpuno prilagođavanje izgleda canvas-a.

#### 5.7.4 Dashboard

Dashboard omogućava centralni pregled svih važnih informacija o organizaciji, projektima, i taskovima na jednoj stranici. Statistics card-ovi prikazuju ukupan broj projektova, aktivnih projekata, ukupan broj taskova, completed taskova, overdue taskova, i my tasks (taskova dodeljenih trenutnom korisniku), omogućavajući brzi overview organizacije. Recent tasks prikaz prikazuje poslednje taskove sa filterima po statusu i prioritetu, omogućavajući pristup najnovijim aktivnostima.

Quick actions omogućavaju brz kreiranje novih taskova, projektova, i pozivanje novih članova direktno iz dashboard-a, eliminajući potrebu za navigacijom ka drugim stranicama. Organization information section prikazuje osnovne informacije o organizaciji uključujući naziv, opis, i broj članova, omogućavajući pristup ključnim informacijama o organizaciji. Widget-based design omogućava personalizaciju dashboard-a po potrebama korisnika, omogućavajući dodavanje ili uklanjanje specifičnih widget-a.

### 5.8 Administrativne funkcije

Administrativne funkcije omogućavaju system administratorima potpunu kontrolu nad sistemom, uključujući upravljanje korisnicima, odobravanje organizacija, i monitoring system status. Funkcionalnosti pružaju robustne alate za održavanje sistema i osiguravanje compliance sa sistem requirements.

#### 5.8.1 Admin dashboard

Admin dashboard omogućava system administratorima centralni pregled svih ključnih informacija o sistemu na jednoj stranici. Statistics section prikazuje ukupan broj organizacija, korisnika, pending approvals, i aktivnih projekata, omogućavajući brz overview stanja sistema. Overview tables prikazuju listu organizacija i korisnika sa paginacijom i pretragom, omogućavajući pristup svim entitetima u sistemu.

Pending requests section prikazuje listu zahteva za odobravanje organizacija sa informacijama o owner-u, nazivu organizacije, industriji, i datumu kreiranja, omogućavajući odobravanje ili odbijanje zahteva. System status monitoring omogućava administratorima da prate API health, database health, i druge system metrics, omogućavajući brzu identifikaciju problema u sistemu. Recent activity section prikazuje najnovije aktivnosti u sistemu uključujući kreiranje organizacija, registracije korisnika, i druge važne akcije.

#### 5.8.2 Upravljanje korisnicima

Upravljanje korisnicima omogućava system administratorima da pregledaju i upravljaju korisnicima u sistemu. Korisnici page prikazuje listu svih korisnika sa informacijama o imenu, email-u, tipu korisnika, broju organizacija, i statusu (active/banned), omogućavajući pristup svim korisnicima. Search i filter funkcionalnosti omogućavaju pretragu korisnika po imenu, email-u, ili tipu, olakšavajući pronalaženje specifičnih korisnika.

Ban/unban funkcionalnosti omogućavaju administratorima da zabrani ili dozvoli pristup korisnicima koji krše pravila ili više ne koriste sistem. Klik na korisnika navigira administratora na korisnikov profil gde se mogu videti detalji o korisniku, njegovim organizacijama, i aktivnostima. View profile omogućava direktan pristup korisnikovom profilu sa admin perspektive, omogućavajući administratorskim korisnicima da vide sve informacije o korisniku.

#### 5.8.3 Odobravanje organizacija

Odobravanje organizacija omogućava system administratorima da odobre ili odbiju zahteve za kreiranje organizacija. Pending requests page prikazuje listu svih organizacija koje čekaju odobrenje sa informacijama o nazivu, owner-u, industriji, veličini, i datumu kreiranja. Preview informacije omogućavaju administratorskim korisnicima da vide detaje organizacije pre odobrenja ili odbijanja zahteva.

Approve dugme omogućava odobravanje organizacije, automatski aktivirajući organizaciju i dopuštajući owner-u da počne sa radom u organizaciji odmah. Reject dugme omogućava odbijanje zahteva sa opcionim komentarom o razlozima odbijanja, omogućavajući transparentnost procesa odobrenja. Approval process automatski osigurava da samo validne organizacije budu odobrene, osiguravajući kvalitet korisnika u sistemu.

Pagination i pretraga omogućavaju administratorskim korisnicima da prate sve zahteve čak i sa velikim brojem pending zahteva, omogućavajući efikasno upravljanje odobravanjem procesa. Approval history prikazuje istoriju odobrenja i odbijanja organizacija, omogućavajući administratorskim korisnicima da vide koje organizacije su odobrene ili odbijene i od strane koga.

### 5.9 Uporedba mogućnosti korisnika

Sistem pruža različite nivoe pristupa i funkcionalnosti na osnovu tipa korisnika i njegove uloge u organizaciji. Upravljanje pristupom implementirano je kroz hijerarhijski sistem uloga koja omogućava granulirane kontrole nad akcijama koje korisnici mogu da izvršavaju.

Korisnici bez članstva u bilo kojoj organizaciji imaju ograničen pristup sistemu i mogu da pristupe samo sledećim funkcionalnostima: registracija i prijava, editovanje profila, promena lozinke, upload avatara, kreiranje nove organizacije, pregledanje poslatih pozivnica za organizacije, i pristup notifikacionim postavkama. Ovaj tip korisnika nema pristup dashboard-u, projektima, taskovima, ili timovima jer nisu deo organizacije. Korisnici mogu kreirati novu organizaciju koja čeka odobravanje od strane system administratora, i nakon odobravanja postaju owner nove organizacije.

Korisnici sa ulogom employee (član organizacije) imaju pristup osnovnim funkcionalnostima sistema uključujući dashboard, pregledanje projekata i taskova, kreiranje novih taskova, editovanje dodeljenih taskova, komentarisanje taskova, time tracking, claim task funkcionalnost, i preuzimanje taskova iz Slack-a. Employee-i nemaju mogućnost kreiranja projekata, upravljanja timovima, pozivanja novih članova u organizaciju, ili upravljanja postavkama organizacije. Mogu da prihvate ili odbiju pozivnicu za pridruživanje organizaciji, ali ne mogu da šalju pozivnice drugim korisnicima.

Korisnici sa ulogom manager u organizaciji imaju sve privilegije employee-a plus dodatne funkcije upravljanja. Manager-i mogu da kreiraju i upravljaju projektima, kreiraju timove, pozivaju članove u organizaciju kroz pozivni proces, dodaju i uklanjaju članove iz timova, postavljaju team lead-ove, i pristupaju vizuelizacijama i analiticama. Nisu ograničeni samo na svoje taskove već mogu da vide i upravljaju svim taskovima u organizaciji, dodeljuju taskove drugim članovima, i menjaju prioritete i statuse taskova. Manager-i nemaju pristup Slack integraciji, editovanju osnovnih postavki organizacije, ili upravljanju članovima na nivou organizacije.

Korisnici sa ulogom owner u organizaciji imaju najšire privilegije i potpunu kontrolu nad svim aspektima organizacije. Owner-i mogu da pristupe svim funkcionalnostima sistema uključujući kreiranje i editovanje projekata, upravljanje timovima, pozivanje i uklanjanje članova iz organizacije, povezivanje sa Slack-om, editovanje postavki organizacije, upload organizacijskog avatara, konfigurisanje task tipova, i pregled activity log-a. Imaju pravo da kick-uju članove iz organizacije, povezuju i odspajaju Slack integraciju, konfigurišu Slack kanale, šalju custom poruke i kreiraju pollove u Slack-u. Owner-i mogu da pristupe admin dashboard-u organizacije, upravljaju ulogama članova u organizaciji, i menjaju bilo koje postavke organizacije.

System administratori imaju pristup svim organizacijama i korisnicima u sistemu kroz admin dashboard, omogućavajući im da upravljaju celokupnim sistemom. Mogu da pregledaju sve organizacije i korisnike, odobravaju ili odbiju zahteve za kreiranje organizacija, ban-uju ili unban-uju korisnike, prate system status i health metrics, i pristupaju kompletnom activity log-u. Administratori mogu da vide sve taskove, projekte, i timove u bilo kojoj organizaciji, ali nemaju sposobnost direktnog kreiranja ili editovanja taskova, projekata, ili timova - njihova uloga je fokusirana na upravljanje korisnicima i organizacijama. Odobravaju nove organizacije i kontrolišu kvalitet korisnika u sistemu.

### 5.10 Izazovi naprednih funkcionalnosti

Napredne funkcionalnosti sistema predstavljaju kompleksne implementacije koje zahtevaju detaljnu architektur planiranje i rešavanje specifičnih tehnical challenges. Implementacije su dizajnirane da budu robustne, performantne, i ekstenzibilne, omogućavajući buduće proširenje i integraciju sa dodatnim eksternim sistemima.

#### 5.10.1 Slack integracija

Slack integracija implementirana je kao kompleksan bi-directional komunikacioni sistem koji omogućava seamless interakciju između aplikacije i Slack workspace-a. Implementacija sažet slash komande `/task` omogućava korisnicima da otvori modal za kreiranje task-a direktno iz bilo kog Slack kanala bez napuštanja okruženja. Kada korisnik unese `/task` u Slack, sistem automatski detektuje komandu, vrši autentifikaciju korisnika, mapira Slack user ID na user u aplikaciji, i otvara interaktivni modal dialog sa kompletnom formom za kreiranje taska.

Glavni izazov implementacije bio je handling async operacija za slash komande gde se prvo šalje immediate response Slack-u da se izbegne timeout, a zatim se procesura modal opening asinhrono. Implementacija koristi Slack trigger_id i views.open API za programatic opening modals, omogućavajući smooth flow od komande do otvorenog modala. Mapiranje korisnika zahteva matching Slack user ID-a sa email adresom ili username-om u aplikaciji, omogućavajući seamless identifikaciju korisnika bez ručnog configurisanja.

Interactive components handling implementiran je kroz complex state management gde sistem handluje view submissions, block actions, i button clicks simultano. Error handling omogućava graceful degradation ako Slack integration nije properly configured, prikazujući user-friendly error messages umesto technical stack traces. Security je osiguran kroz Slack signature verification gde se sve incoming requests verifikuju pre obrade, sprečavajući unauthorized access.

#### 5.10.2 Vizuelizacije

Vizuelizacije su implementirane kroz custom-developed kod bez oslanjanja na spoljne kompleksne biblioteke za custom rendering, korišćenjem Chart.js za osnovne grafike dok je custom implementiran Gantt dijagrami za flexibilnost. Main challenge bio je positioning i rendering task bars u Gantt dijagramu gde se pozicija i width bar-ova preračunavaju dinamički na osnovu start_date i due_date svakog taska. Implementacija koristi complex algorithms za calculation absolute pozicije u pikselima na osnovu date range, omogućavajući accurate rendering nezavisno od screen size.

Visual consistency igrava critical role gde boje, izgled, i animacije moraju biti konzistentne kroz različite devices i screen sizes. Implementation koristi CSS custom properties (variables) za centralizovano upravljanje bojama i spacing-om, omogućavajući easy theming i dark mode support. Resize handling zahteva debouncing i throttling za performance optimization, omogućavajući responsive updates bez lag-a.

Integration sa Angular lifecycle hooks zahteva careful management komponenti mounted i unmounted state, osiguravajući da se charts cleanly destroy kada nisu potrebni. Custom tooltips i legends implementirani su kroz complex positioning algorithms gde se tooltip-ovi scroll-anje i auto-position based na available screen space, osiguravajući visibility bez overflow-a. Color schemes su carefully chosen za accessibility, uzimajući u obzir color blindness patterns i contrast ratios za readable content.

#### 5.10.3 Planning Canvas

Planning Canvas predstavlja kompletan custom-developed solution bez korišćenja external library-ja osim native HTML5 Canvas API, implementirajući interaktivni canvas sa drag-and-drop, multi-selection, inline editing, i connection management. Kompleksni deo implementacije je collision detection i hit testing gde sistem mora detektovati kada korisnik klikuje na blok, poveznicu, ili prazan prostor, omogućavajući odgovarajuću akciju. Implementacija koristi matematičke algoritme za izračunavanje preseka i udaljenosti između pozicije miša i canvas elemenata.

Connection line rendering zahteva dinamičko izračunavanje početnih i završnih tačaka kada se blokovi pomere, omogućavajući vizuelnu reprezentaciju relacija. Bezier krive za connection lines implementirane su kroz custom drawing logiku gde se kontrolne tačke preračunavaju na osnovu pozicija blokova i uglova, omogućavajući glatak tok connection line-ova. Zoom funkcionalnost zahteva transformaciju koordinata gde se sve pozicije moraju transformovati na osnovu scale faktor-a, omogućavajući konzistentno vizuelno iskustvo pri različitim nivoima zumiranja.

Optimizacija performansi predstavlja čest izazov za canvas rendering sa velikim brojem elemenata gde se implementira dirty rect tracking za minimizovanje ponovnog crtanja samo izmenjenih regiona. Upravljanje selekcijom zahteva pažljivo praćenje multi-selektovanih blokova sa vizuelnim feedback-om (outlines, handles), omogućavajući usklađen korisnički doživljaj selekcije. Undo/redo funkcionalnost zahteva state snapshot-e gde se čuva istorija stanja, omogućavajući ponovnu akciju bez kompleksnog rekonstruisanja stanja.

Integration architecture aplikacije je dizajnirana modularno gde svaka eksterna integracija ima dedikovani service layer koji enkapsulira API komunikaciju, omogućavajući lako dodavanje novih integracija. Service layer pattern omogućava abstrakciju između business logike i detalja eksternih sistema, omogućavajući zamenu integracija bez uticaja na core funkcionalnost. Config-based integration setup omogućava dodavanje novih integracija kroz configuration fajlove umesto izmena koda, omogućavajući brzo podešavanje integracija.

Base infrastruktura za integracije uključuje generic authentication handler, error handling middleware, retry logic, i logging funkcionalnost koje se mogu iskoristiti za bilo koju novu integraciju. OAuth flow handling centralizovano je implementiran gde se svi OAuth-based integracije koriste istu infrastrukturu, omogućavajući konzistentnu bezbednost i korisničko iskustvo. Webhook handling architecture omogućava lako dodavanje novih webhook endpoint-a za bilo koji eksterni sistem, omogućavajući dvosmernu komunikaciju bez kompleksnog refactoring-a.

Aplikacija je konceptualizovana kao ekstenzibilna platforma koja podržava horizontalno proširenje, omogućavajući organizacijama da objedine sve zahteve za rad u jednu centralizovanu aplikaciju. Integracije sa drugim sistemima kao što su email klijenti, kalendar aplikacije, file storage provajderi, i project management alati mogu biti dodate bez fundamentalnog restrukturisanja core aplikacije. Config-based approach za environmental variables i API ključeve omogućava bezbedno upravljanje kredencijalima bez hardkodiranja, omogućavajući production-ready deployment svih integracija.

## 6. ZAKLJUČAK

## 7. PRILOZI

### 7.1 Primer Observable implementacije

Implementacija automatizovanog osvežavanja notifikacija kroz reactive programming koristeći RxJS:

```typescript
startPolling(intervalMs: number = 10000): void {
  if (this.isPolling) return;
  
  if (!this.authService.isAuthenticated()) {
    return;
  }
  
  this.isPolling = true;
  this.pollingSubscription = interval(intervalMs)
    .pipe(
      startWith(0),
      switchMap(() => this.getNotifications({ limit: 5 }))
    )
    .subscribe({
      next: (response) => {
        if (response.success) {
          const newNotifications = response.data.notifications;
          const currentNotifications = this.notificationsSubject.value;
          
          if (this.hasNewNotifications(currentNotifications, newNotifications)) {
            this.notificationsSubject.next(newNotifications);
            this.updateUnreadCount();
          }
        }
      },
      error: (error) => {
        console.error('Error polling notifications:', error);
      }
    });
}
```

**Opis**: Funkcija `startPolling` implementira polling mehanizam za automatsko osvežavanje notifikacija kroz određene intervale. Koristi RxJS `interval` operator za periodično generisanje vrednosti, `startWith` za odmah pokretanje prve provere, i `switchMap` za transformaciju interval vrednosti u HTTP zahteve. BehaviorSubject osigurava automatsko ažuriranje svih komponenti koje posmatraju promene u notifikacijama, omogućavajući real-time UI update bez ručnog osvežavanja.

### 7.2 Primer HTTP Interceptor-a za autentifikaciju

Implementacija Angular HTTP interceptor-a za automatsko dodavanje autentifikacionih credentials u sve HTTP zahteve:

```typescript
import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Add withCredentials to all requests to ensure cookies are sent
    const authReq = req.clone({
      withCredentials: true
    });
    
    return next.handle(authReq);
  }
}
```

**Opis**: Interceptor `AuthInterceptor` implementira Lanac odgovornosti (Chain of Responsibility) pattern za automatsko dodavanje autentifikacionih informacija u sve HTTP zahteve. Funkcija `intercept` klonira originalni request i dodaje `withCredentials: true` flag, omogućavajući slanje HTTP-only cookies koji sadrže JWT tokene u svakom zahtevu. Ovaj pristup eliminiše potrebu za manuelnim specifikovanjem autentifikacionih informacija u svakoj komponenti, osiguravajući konzistentan i bezbedan mehanizam autentifikacije kroz celu aplikaciju.


### 7.3 Primer JWT autentifikacionog middleware-a

Implementacija server-side verifikacije JWT tokena i ubacivanja korisničkih podataka u request objekat:

```javascript
const authenticateToken = async (req, res, next) => {
  try {
    // Pokušaj da dobiješ token iz cookie-a (preferirani metod)
    let token = req.cookies.authToken;
    
    // Fallback na Authorization header za backward compatibility
    if (!token) {
      const authHeader = req.header('Authorization');
      token = authHeader && authHeader.replace('Bearer ', '');
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    // Verifikacija tokena
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Provera da korisnik postoji i da token još uvek važi
    const user = await User.findById(decoded.user_id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.'
      });
    }

    // Provera da li token postoji u korisnikovom tokens array-u
    const tokenExists = user.tokens.some(t => t.token === token);
    if (!tokenExists) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Token not found in user session.'
      });
    }

    // Dodavanje korisničkih podataka u request
    req.user = {
      user_id: decoded.user_id,
      type: user.type,
      organizations: user.organizations,
      active_organization_id: user.settings?.active_organization_id
    };
    
    next();
  } catch (error) {
    // ... error handling ...
  }
};
```

**Opis**: Middleware `authenticateToken` implementira Lanac odgovornosti (Chain of Responsibility) pattern za verifikaciju JWT tokena. Prvo čita token iz HTTP-only cookie-a ili Authorization header-a, verifikuje ga koristeći `jwt.verify()`, zatim proverava postojanje korisnika u bazi podataka i validnost tokena u korisnikovoj sesiji. Nakon uspešne provere, dodaje korisničke podatke u request objekat za korišćenje u kontrolerima, osiguravajući robustan bezbednosni mehanizam za zaštićene rute.

### 7.4 Primeri REST API ruta za upravljanje organizacijama

```javascript
// Kreiranje nove organizacije - omogućava autentifikovanim korisnicima da kreiraju novu organizaciju
router.post('/create', authenticateToken, createOrganization);

// Pregled svih odobrenih organizacija - javni endpoint bez autentifikacije
router.get('/approved', getApprovedOrganizations);

// Pregled svih organizacija korisnika - vraća organizacije gde je korisnik član
router.get('/my-organizations', authenticateToken, getUserOrganizations);

// Pregled specifične organizacije po ID-u - detalji organizacije sa osnovnim informacijama
router.get('/:organizationId', authenticateToken, getOrganizationById);

// Ažuriranje organizacije - omogućava owner-u da ažurira naziv, opis i druge informacije
router.put('/update', authenticateToken, updateOrganization);

// Izbacivanje korisnika iz organizacije - omogućava owner-u da ukloni člana
router.post('/kick-user', authenticateToken, kickUser);

// Napuštanje organizacije - korisnik može da napusti organizaciju u kojoj je član
router.post('/:organizationId/leave', authenticateToken, leaveOrganization);

// Admin endpoint - odobravanje pending organizacije
router.put('/:organizationId/approve', authenticateToken, approveOrganization);
```

**Opis**: Primeri RESTful API ruta implementirane u Express router-u koje demonstriraju organizaciju endpoint-a oko centralnog resursa organizacija. Rute koriste različite HTTP metode (GET, POST, PUT) i primenjuju middleware za autentifikaciju na većinu ruta.


