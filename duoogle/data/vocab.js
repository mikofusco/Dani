// Duoogle built-in vocabulary.
// Each entry: [english, category, level(1-3), englishExample, { lang: [word, article, pronunciation, example] }]
// The example sentence always contains the word, so it can be used for fill-in-the-blank.
(function () {
  const V = [
    ["apple", "food", 1, "I eat an apple every day.", {
      es: ["manzana", "la", "mahn-SAH-nah", "Como una manzana cada día."],
      fr: ["pomme", "la", "pum", "Je mange une pomme chaque jour."],
      de: ["Apfel", "der", "AHP-fel", "Ich esse jeden Tag einen Apfel."],
      it: ["mela", "la", "MEH-lah", "Mangio una mela ogni giorno."],
      pt: ["maçã", "a", "mah-SAHN", "Eu como uma maçã todos os dias."] }],
    ["water", "food", 1, "Can I have some water, please?", {
      es: ["agua", "el", "AH-gwah", "¿Me da un poco de agua, por favor?"],
      fr: ["eau", "l'", "OH", "Je voudrais de l'eau, s'il vous plaît."],
      de: ["Wasser", "das", "VAH-ser", "Kann ich bitte etwas Wasser haben?"],
      it: ["acqua", "l'", "AHK-kwah", "Posso avere un po' d'acqua, per favore?"],
      pt: ["água", "a", "AH-gwah", "Posso tomar um pouco de água, por favor?"] }],
    ["bread", "food", 1, "The bread is fresh.", {
      es: ["pan", "el", "pahn", "El pan está fresco."],
      fr: ["pain", "le", "pan", "Le pain est frais."],
      de: ["Brot", "das", "broht", "Das Brot ist frisch."],
      it: ["pane", "il", "PAH-neh", "Il pane è fresco."],
      pt: ["pão", "o", "pown", "O pão está fresco."] }],
    ["coffee", "food", 1, "I drink coffee in the morning.", {
      es: ["café", "el", "kah-FEH", "Tomo café por la mañana."],
      fr: ["café", "le", "ka-FAY", "Je bois du café le matin."],
      de: ["Kaffee", "der", "KAH-fay", "Ich trinke morgens Kaffee."],
      it: ["caffè", "il", "kahf-FEH", "Bevo il caffè la mattina."],
      pt: ["café", "o", "kah-FEH", "Eu bebo café de manhã."] }],
    ["cheese", "food", 2, "This cheese is delicious.", {
      es: ["queso", "el", "KEH-soh", "Este queso es delicioso."],
      fr: ["fromage", "le", "froh-MAHZH", "Ce fromage est délicieux."],
      de: ["Käse", "der", "KAY-zeh", "Dieser Käse ist lecker."],
      it: ["formaggio", "il", "for-MAH-joh", "Questo formaggio è delizioso."],
      pt: ["queijo", "o", "KAY-zhoo", "Este queijo é delicioso."] }],
    ["chicken", "food", 2, "We are cooking chicken for dinner.", {
      es: ["pollo", "el", "POH-yoh", "Cocinamos pollo para la cena."],
      fr: ["poulet", "le", "poo-LAY", "Nous cuisinons du poulet pour le dîner."],
      de: ["Hähnchen", "das", "HAYN-khen", "Wir kochen Hähnchen zum Abendessen."],
      it: ["pollo", "il", "POHL-loh", "Cuciniamo il pollo per cena."],
      pt: ["frango", "o", "FRAHN-goo", "Estamos cozinhando frango para o jantar."] }],
    ["restaurant", "food", 2, "Let's go to a restaurant tonight.", {
      es: ["restaurante", "el", "res-tow-RAHN-teh", "Vamos a un restaurante esta noche."],
      fr: ["restaurant", "le", "res-toh-RAHN", "Allons au restaurant ce soir."],
      de: ["Restaurant", "das", "res-toh-RAHNG", "Lass uns heute Abend in ein Restaurant gehen."],
      it: ["ristorante", "il", "ree-stoh-RAHN-teh", "Andiamo al ristorante stasera."],
      pt: ["restaurante", "o", "hes-tow-RAHN-chee", "Vamos a um restaurante hoje à noite."] }],
    ["recipe", "food", 3, "This recipe is easy.", {
      es: ["receta", "la", "reh-SEH-tah", "Esta receta es fácil."],
      fr: ["recette", "la", "ruh-SET", "Cette recette est facile."],
      de: ["Rezept", "das", "reh-TSEPT", "Dieses Rezept ist einfach."],
      it: ["ricetta", "la", "ree-CHET-tah", "Questa ricetta è facile."],
      pt: ["receita", "a", "heh-SAY-tah", "Esta receita é fácil."] }],

    ["dog", "animals", 1, "The dog is playing in the park.", {
      es: ["perro", "el", "PEH-rroh", "El perro juega en el parque."],
      fr: ["chien", "le", "shyan", "Le chien joue dans le parc."],
      de: ["Hund", "der", "hoont", "Der Hund spielt im Park."],
      it: ["cane", "il", "KAH-neh", "Il cane gioca nel parco."],
      pt: ["cachorro", "o", "kah-SHOH-hoo", "O cachorro está brincando no parque."] }],
    ["cat", "animals", 1, "My cat sleeps all day.", {
      es: ["gato", "el", "GAH-toh", "Mi gato duerme todo el día."],
      fr: ["chat", "le", "shah", "Mon chat dort toute la journée."],
      de: ["Katze", "die", "KAHT-seh", "Meine Katze schläft den ganzen Tag."],
      it: ["gatto", "il", "GAHT-toh", "Il mio gatto dorme tutto il giorno."],
      pt: ["gato", "o", "GAH-too", "Meu gato dorme o dia todo."] }],
    ["bird", "animals", 1, "A bird is singing outside.", {
      es: ["pájaro", "el", "PAH-hah-roh", "Un pájaro canta afuera."],
      fr: ["oiseau", "l'", "wah-ZOH", "Un oiseau chante dehors."],
      de: ["Vogel", "der", "FOH-gel", "Draußen singt ein Vogel."],
      it: ["uccello", "l'", "oo-CHEL-loh", "Un uccello canta fuori."],
      pt: ["pássaro", "o", "PAH-sah-roo", "Um pássaro está cantando lá fora."] }],
    ["horse", "animals", 2, "She rides a horse on weekends.", {
      es: ["caballo", "el", "kah-BAH-yoh", "Ella monta a caballo los fines de semana."],
      fr: ["cheval", "le", "shuh-VAL", "Elle monte à cheval le week-end."],
      de: ["Pferd", "das", "pfehrt", "Sie reitet am Wochenende ein Pferd."],
      it: ["cavallo", "il", "kah-VAHL-loh", "Lei va a cavallo nel fine settimana."],
      pt: ["cavalo", "o", "kah-VAH-loo", "Ela anda a cavalo nos fins de semana."] }],

    ["weather", "weather", 2, "The weather is nice today.", {
      es: ["tiempo", "el", "TYEHM-poh", "Hoy hace buen tiempo."],
      fr: ["temps", "le", "tahn", "Il fait beau temps aujourd'hui."],
      de: ["Wetter", "das", "VET-ter", "Das Wetter ist heute schön."],
      it: ["tempo", "il", "TEM-poh", "Oggi il tempo è bello."],
      pt: ["tempo", "o", "TEHM-poo", "O tempo está bom hoje."] }],
    ["rain", "weather", 1, "I don't like the rain.", {
      es: ["lluvia", "la", "YOO-vyah", "No me gusta la lluvia."],
      fr: ["pluie", "la", "plwee", "Je n'aime pas la pluie."],
      de: ["Regen", "der", "RAY-gen", "Ich mag den Regen nicht."],
      it: ["pioggia", "la", "PYOHD-jah", "Non mi piace la pioggia."],
      pt: ["chuva", "a", "SHOO-vah", "Eu não gosto da chuva."] }],
    ["sun", "weather", 1, "The sun is very bright.", {
      es: ["sol", "el", "sohl", "El sol brilla mucho."],
      fr: ["soleil", "le", "soh-LAY", "Le soleil est très brillant."],
      de: ["Sonne", "die", "ZOH-neh", "Die Sonne ist sehr hell."],
      it: ["sole", "il", "SOH-leh", "Il sole è molto luminoso."],
      pt: ["sol", "o", "sohw", "O sol está muito forte."] }],
    ["snow", "weather", 2, "The mountains are covered in snow.", {
      es: ["nieve", "la", "NYEH-veh", "Las montañas están cubiertas de nieve."],
      fr: ["neige", "la", "nezh", "Les montagnes sont couvertes de neige."],
      de: ["Schnee", "der", "shnay", "Die Berge sind mit Schnee bedeckt."],
      it: ["neve", "la", "NEH-veh", "Le montagne sono coperte di neve."],
      pt: ["neve", "a", "NEH-vee", "As montanhas estão cobertas de neve."] }],

    ["hotel", "travel", 1, "Our hotel is near the beach.", {
      es: ["hotel", "el", "oh-TEL", "Nuestro hotel está cerca de la playa."],
      fr: ["hôtel", "l'", "oh-TEL", "Notre hôtel est près de la plage."],
      de: ["Hotel", "das", "hoh-TEL", "Unser Hotel ist in der Nähe vom Strand."],
      it: ["albergo", "l'", "al-BEHR-goh", "Il nostro albergo è vicino alla spiaggia."],
      pt: ["hotel", "o", "oh-TEW", "Nosso hotel fica perto da praia."] }],
    ["beach", "travel", 1, "We spent the day at the beach.", {
      es: ["playa", "la", "PLAH-yah", "Pasamos el día en la playa."],
      fr: ["plage", "la", "plahzh", "Nous avons passé la journée à la plage."],
      de: ["Strand", "der", "shtrahnt", "Wir haben den Tag am Strand verbracht."],
      it: ["spiaggia", "la", "SPYAHD-jah", "Abbiamo passato la giornata in spiaggia."],
      pt: ["praia", "a", "PRY-ah", "Passamos o dia na praia."] }],
    ["airport", "travel", 2, "The airport is very busy.", {
      es: ["aeropuerto", "el", "ah-eh-roh-PWEHR-toh", "El aeropuerto está muy lleno."],
      fr: ["aéroport", "l'", "ah-ay-roh-POR", "L'aéroport est très animé."],
      de: ["Flughafen", "der", "FLOOK-hah-fen", "Der Flughafen ist sehr voll."],
      it: ["aeroporto", "l'", "ah-eh-roh-POR-toh", "L'aeroporto è molto affollato."],
      pt: ["aeroporto", "o", "ah-eh-roh-POHR-too", "O aeroporto está muito movimentado."] }],
    ["train", "travel", 1, "The train leaves at eight.", {
      es: ["tren", "el", "tren", "El tren sale a las ocho."],
      fr: ["train", "le", "tran", "Le train part à huit heures."],
      de: ["Zug", "der", "tsook", "Der Zug fährt um acht ab."],
      it: ["treno", "il", "TREH-noh", "Il treno parte alle otto."],
      pt: ["trem", "o", "trehn", "O trem sai às oito."] }],
    ["ticket", "travel", 2, "I need a ticket to Madrid.", {
      es: ["billete", "el", "bee-YEH-teh", "Necesito un billete para Madrid."],
      fr: ["billet", "le", "bee-YAY", "J'ai besoin d'un billet pour Madrid."],
      de: ["Fahrkarte", "die", "FAHR-kar-teh", "Ich brauche eine Fahrkarte nach Madrid."],
      it: ["biglietto", "il", "beel-YET-toh", "Ho bisogno di un biglietto per Madrid."],
      pt: ["passagem", "a", "pah-SAH-zhehn", "Preciso de uma passagem para Madri."] }],
    ["map", "travel", 2, "Do you have a map of the city?", {
      es: ["mapa", "el", "MAH-pah", "¿Tienes un mapa de la ciudad?"],
      fr: ["carte", "la", "kart", "As-tu une carte de la ville ?"],
      de: ["Karte", "die", "KAR-teh", "Hast du eine Karte der Stadt?"],
      it: ["mappa", "la", "MAHP-pah", "Hai una mappa della città?"],
      pt: ["mapa", "o", "MAH-pah", "Você tem um mapa da cidade?"] }],
    ["money", "travel", 3, "I don't have much money.", {
      es: ["dinero", "el", "dee-NEH-roh", "No tengo mucho dinero."],
      fr: ["argent", "l'", "ar-ZHAHN", "Je n'ai pas beaucoup d'argent."],
      de: ["Geld", "das", "gelt", "Ich habe nicht viel Geld."],
      it: ["soldi", "i", "SOHL-dee", "Non ho molti soldi."],
      pt: ["dinheiro", "o", "jee-NYAY-roo", "Eu não tenho muito dinheiro."] }],

    ["city", "places", 1, "Paris is a beautiful city.", {
      es: ["ciudad", "la", "syoo-DAHD", "París es una ciudad hermosa."],
      fr: ["ville", "la", "veel", "Paris est une belle ville."],
      de: ["Stadt", "die", "shtaht", "Paris ist eine schöne Stadt."],
      it: ["città", "la", "cheet-TAH", "Parigi è una bella città."],
      pt: ["cidade", "a", "see-DAH-jee", "Paris é uma cidade linda."] }],
    ["school", "places", 1, "The school is closed today.", {
      es: ["escuela", "la", "es-KWEH-lah", "La escuela está cerrada hoy."],
      fr: ["école", "l'", "ay-KOHL", "L'école est fermée aujourd'hui."],
      de: ["Schule", "die", "SHOO-leh", "Die Schule ist heute geschlossen."],
      it: ["scuola", "la", "SKWOH-lah", "La scuola è chiusa oggi."],
      pt: ["escola", "a", "es-KOH-lah", "A escola está fechada hoje."] }],
    ["library", "places", 2, "I study at the library.", {
      es: ["biblioteca", "la", "bee-blyoh-TEH-kah", "Estudio en la biblioteca."],
      fr: ["bibliothèque", "la", "bee-blee-oh-TEK", "J'étudie à la bibliothèque."],
      de: ["Bibliothek", "die", "bib-lee-oh-TAYK", "Ich lerne in der Bibliothek."],
      it: ["biblioteca", "la", "bee-blyoh-TEH-kah", "Studio in biblioteca."],
      pt: ["biblioteca", "a", "bee-blee-oh-TEH-kah", "Eu estudo na biblioteca."] }],
    ["hospital", "places", 2, "The hospital is on the left.", {
      es: ["hospital", "el", "os-pee-TAHL", "El hospital está a la izquierda."],
      fr: ["hôpital", "l'", "oh-pee-TAL", "L'hôpital est à gauche."],
      de: ["Krankenhaus", "das", "KRAHN-ken-hows", "Das Krankenhaus ist links."],
      it: ["ospedale", "l'", "oh-speh-DAH-leh", "L'ospedale è a sinistra."],
      pt: ["hospital", "o", "os-pee-TOW", "O hospital fica à esquerda."] }],
    ["house", "places", 1, "Their house has a red door.", {
      es: ["casa", "la", "KAH-sah", "Su casa tiene una puerta roja."],
      fr: ["maison", "la", "meh-ZOHN", "Leur maison a une porte rouge."],
      de: ["Haus", "das", "hows", "Ihr Haus hat eine rote Tür."],
      it: ["casa", "la", "KAH-sah", "La loro casa ha una porta rossa."],
      pt: ["casa", "a", "KAH-zah", "A casa deles tem uma porta vermelha."] }],

    ["friend", "people", 1, "He is my best friend.", {
      es: ["amigo", "el", "ah-MEE-goh", "Él es mi mejor amigo."],
      fr: ["ami", "l'", "ah-MEE", "C'est mon meilleur ami."],
      de: ["Freund", "der", "froynt", "Er ist mein bester Freund."],
      it: ["amico", "l'", "ah-MEE-koh", "È il mio migliore amico."],
      pt: ["amigo", "o", "ah-MEE-goo", "Ele é meu melhor amigo."] }],
    ["family", "people", 1, "My family lives in Chicago.", {
      es: ["familia", "la", "fah-MEE-lyah", "Mi familia vive en Chicago."],
      fr: ["famille", "la", "fah-MEE-yuh", "Ma famille habite à Chicago."],
      de: ["Familie", "die", "fah-MEE-lee-eh", "Meine Familie wohnt in Chicago."],
      it: ["famiglia", "la", "fah-MEEL-yah", "La mia famiglia vive a Chicago."],
      pt: ["família", "a", "fah-MEE-lyah", "Minha família mora em Chicago."] }],
    ["teacher", "people", 2, "The teacher is very kind.", {
      es: ["profesor", "el", "proh-feh-SOR", "El profesor es muy amable."],
      fr: ["professeur", "le", "proh-feh-SUR", "Le professeur est très gentil."],
      de: ["Lehrer", "der", "LAY-rer", "Der Lehrer ist sehr nett."],
      it: ["insegnante", "l'", "een-sen-YAHN-teh", "L'insegnante è molto gentile."],
      pt: ["professor", "o", "proh-feh-SOR", "O professor é muito simpático."] }],
    ["doctor", "people", 2, "I need to see a doctor.", {
      es: ["médico", "el", "MEH-dee-koh", "Necesito ver a un médico."],
      fr: ["médecin", "le", "mayd-SAN", "Je dois voir un médecin."],
      de: ["Arzt", "der", "ahrtst", "Ich muss zum Arzt gehen."],
      it: ["medico", "il", "MEH-dee-koh", "Devo andare dal medico."],
      pt: ["médico", "o", "MEH-jee-koo", "Preciso ir ao médico."] }],
    ["job", "people", 3, "I'm looking for a new job.", {
      es: ["trabajo", "el", "trah-BAH-hoh", "Busco un trabajo nuevo."],
      fr: ["travail", "le", "trah-VYE", "Je cherche un nouveau travail."],
      de: ["Arbeit", "die", "AR-bite", "Ich suche eine neue Arbeit."],
      it: ["lavoro", "il", "lah-VOH-roh", "Cerco un nuovo lavoro."],
      pt: ["emprego", "o", "em-PREH-goo", "Estou procurando um novo emprego."] }],

    ["computer", "tech", 1, "My computer is very slow.", {
      es: ["computadora", "la", "kom-poo-tah-DOH-rah", "Mi computadora es muy lenta."],
      fr: ["ordinateur", "l'", "or-dee-nah-TUR", "Mon ordinateur est très lent."],
      de: ["Computer", "der", "kom-PYOO-ter", "Mein Computer ist sehr langsam."],
      it: ["computer", "il", "kom-PYOO-ter", "Il mio computer è molto lento."],
      pt: ["computador", "o", "kom-poo-tah-DOR", "Meu computador está muito lento."] }],
    ["phone", "tech", 1, "Where is my phone?", {
      es: ["teléfono", "el", "teh-LEH-foh-noh", "¿Dónde está mi teléfono?"],
      fr: ["téléphone", "le", "tay-lay-FOHN", "Où est mon téléphone ?"],
      de: ["Handy", "das", "HEN-dee", "Wo ist mein Handy?"],
      it: ["telefono", "il", "teh-LEH-foh-noh", "Dov'è il mio telefono?"],
      pt: ["celular", "o", "seh-loo-LAR", "Onde está meu celular?"] }],
    ["news", "tech", 3, "I read the news every morning.", {
      es: ["noticias", "las", "noh-TEE-syahs", "Leo las noticias cada mañana."],
      fr: ["informations", "les", "an-for-mah-SYOHN", "Je lis les informations chaque matin."],
      de: ["Nachrichten", "die", "NAHKH-rikh-ten", "Ich lese jeden Morgen die Nachrichten."],
      it: ["notizie", "le", "noh-TEET-tsyeh", "Leggo le notizie ogni mattina."],
      pt: ["notícias", "as", "noh-CHEE-syahs", "Eu leio as notícias toda manhã."] }],

    ["music", "hobbies", 1, "I listen to music while I work.", {
      es: ["música", "la", "MOO-see-kah", "Escucho música mientras trabajo."],
      fr: ["musique", "la", "mew-ZEEK", "J'écoute de la musique en travaillant."],
      de: ["Musik", "die", "moo-ZEEK", "Ich höre Musik, während ich arbeite."],
      it: ["musica", "la", "MOO-zee-kah", "Ascolto musica mentre lavoro."],
      pt: ["música", "a", "MOO-zee-kah", "Eu ouço música enquanto trabalho."] }],
    ["book", "hobbies", 1, "This book is interesting.", {
      es: ["libro", "el", "LEE-broh", "Este libro es interesante."],
      fr: ["livre", "le", "LEEV-ruh", "Ce livre est intéressant."],
      de: ["Buch", "das", "bookh", "Dieses Buch ist interessant."],
      it: ["libro", "il", "LEE-broh", "Questo libro è interessante."],
      pt: ["livro", "o", "LEE-vroo", "Este livro é interessante."] }],
    ["movie", "hobbies", 2, "Let's watch a movie tonight.", {
      es: ["película", "la", "peh-LEE-koo-lah", "Veamos una película esta noche."],
      fr: ["film", "le", "feelm", "Regardons un film ce soir."],
      de: ["Film", "der", "film", "Lass uns heute Abend einen Film schauen."],
      it: ["film", "il", "feelm", "Guardiamo un film stasera."],
      pt: ["filme", "o", "FEEW-mee", "Vamos assistir a um filme hoje à noite."] }],
    ["soccer", "hobbies", 2, "They play soccer on Saturdays.", {
      es: ["fútbol", "el", "FOOT-bol", "Juegan al fútbol los sábados."],
      fr: ["football", "le", "foot-BOHL", "Ils jouent au football le samedi."],
      de: ["Fußball", "der", "FOOS-bahl", "Sie spielen samstags Fußball."],
      it: ["calcio", "il", "KAHL-choh", "Giocano a calcio il sabato."],
      pt: ["futebol", "o", "foo-chee-BOW", "Eles jogam futebol aos sábados."] }],

    ["today", "time", 1, "Today is Monday.", {
      es: ["hoy", "", "oy", "Hoy es lunes."],
      fr: ["aujourd'hui", "", "oh-zhoor-DWEE", "Aujourd'hui, c'est lundi."],
      de: ["heute", "", "HOY-teh", "Heute ist Montag."],
      it: ["oggi", "", "OHD-jee", "Oggi è lunedì."],
      pt: ["hoje", "", "OH-zhee", "Hoje é segunda-feira."] }],
    ["tomorrow", "time", 1, "See you tomorrow!", {
      es: ["mañana", "", "mah-NYAH-nah", "¡Hasta mañana!"],
      fr: ["demain", "", "duh-MAN", "À demain !"],
      de: ["morgen", "", "MOR-gen", "Bis morgen!"],
      it: ["domani", "", "doh-MAH-nee", "A domani!"],
      pt: ["amanhã", "", "ah-mah-NYAHN", "Até amanhã!"] }],
    ["week", "time", 2, "I work five days a week.", {
      es: ["semana", "la", "seh-MAH-nah", "Trabajo cinco días a la semana."],
      fr: ["semaine", "la", "suh-MEN", "Je travaille cinq jours par semaine."],
      de: ["Woche", "die", "VOH-kheh", "Ich arbeite fünf Tage pro Woche."],
      it: ["settimana", "la", "set-tee-MAH-nah", "Lavoro cinque giorni a settimana."],
      pt: ["semana", "a", "seh-MAH-nah", "Eu trabalho cinco dias por semana."] }],

    ["hello", "basics", 1, "Hello, how are you?", {
      es: ["hola", "", "OH-lah", "Hola, ¿cómo estás?"],
      fr: ["bonjour", "", "bohn-ZHOOR", "Bonjour, comment ça va ?"],
      de: ["hallo", "", "HAH-loh", "Hallo, wie geht's?"],
      it: ["ciao", "", "chow", "Ciao, come stai?"],
      pt: ["olá", "", "oh-LAH", "Olá, tudo bem?"] }],
    ["thank you", "basics", 1, "Thank you for your help.", {
      es: ["gracias", "", "GRAH-syahs", "Gracias por tu ayuda."],
      fr: ["merci", "", "mehr-SEE", "Merci pour ton aide."],
      de: ["danke", "", "DAHN-keh", "Danke für deine Hilfe."],
      it: ["grazie", "", "GRAHT-tsyeh", "Grazie per il tuo aiuto."],
      pt: ["obrigado", "", "oh-bree-GAH-doo", "Obrigado pela ajuda."] }],
    ["language", "basics", 3, "What is your favorite language?", {
      es: ["idioma", "el", "ee-DYOH-mah", "¿Cuál es tu idioma favorito?"],
      fr: ["langue", "la", "lahng", "Quelle est ta langue préférée ?"],
      de: ["Sprache", "die", "SHPRAH-kheh", "Was ist deine Lieblingssprache?"],
      it: ["lingua", "la", "LEEN-gwah", "Qual è la tua lingua preferita?"],
      pt: ["idioma", "o", "ee-jee-OH-mah", "Qual é o seu idioma favorito?"] }],

    ["beautiful", "adjectives", 2, "The garden is beautiful.", {
      es: ["hermoso", "", "ehr-MOH-soh", "El jardín es hermoso."],
      fr: ["beau", "", "boh", "Le jardin est beau."],
      de: ["schön", "", "shurn", "Der Garten ist schön."],
      it: ["bello", "", "BEL-loh", "Il giardino è bello."],
      pt: ["bonito", "", "boh-NEE-too", "O jardim é bonito."] }],
    ["happy", "adjectives", 2, "I am very happy today.", {
      es: ["feliz", "", "feh-LEES", "Estoy muy feliz hoy."],
      fr: ["heureux", "", "uh-RUH", "Je suis très heureux aujourd'hui."],
      de: ["glücklich", "", "GLUEK-likh", "Ich bin heute sehr glücklich."],
      it: ["felice", "", "feh-LEE-cheh", "Sono molto felice oggi."],
      pt: ["feliz", "", "feh-LEES", "Estou muito feliz hoje."] }],
    ["big", "adjectives", 1, "That is a big house.", {
      es: ["grande", "", "GRAHN-deh", "Esa es una casa grande."],
      fr: ["grand", "", "grahn", "C'est une grande maison."],
      de: ["groß", "", "grohs", "Das ist ein großes Haus."],
      it: ["grande", "", "GRAHN-deh", "Quella è una casa grande."],
      pt: ["grande", "", "GRAHN-jee", "Essa é uma casa grande."] }],

    ["eat", "verbs", 1, "I want to eat now.", {
      es: ["comer", "", "koh-MEHR", "Quiero comer ahora."],
      fr: ["manger", "", "mahn-ZHAY", "Je veux manger maintenant."],
      de: ["essen", "", "ES-en", "Ich will jetzt essen."],
      it: ["mangiare", "", "mahn-JAH-reh", "Voglio mangiare adesso."],
      pt: ["comer", "", "koh-MEHR", "Eu quero comer agora."] }],
    ["learn", "verbs", 2, "I want to learn a new language.", {
      es: ["aprender", "", "ah-pren-DEHR", "Quiero aprender un idioma nuevo."],
      fr: ["apprendre", "", "ah-PRAHN-druh", "Je veux apprendre une nouvelle langue."],
      de: ["lernen", "", "LEHR-nen", "Ich möchte eine neue Sprache lernen."],
      it: ["imparare", "", "eem-pah-RAH-reh", "Voglio imparare una nuova lingua."],
      pt: ["aprender", "", "ah-pren-DEHR", "Eu quero aprender um novo idioma."] }],
    ["travel", "verbs", 2, "We love to travel.", {
      es: ["viajar", "", "vyah-HAR", "Nos encanta viajar."],
      fr: ["voyager", "", "vwah-yah-ZHAY", "Nous adorons voyager."],
      de: ["reisen", "", "RY-zen", "Wir reisen gern."],
      it: ["viaggiare", "", "vyahd-JAH-reh", "Ci piace viaggiare."],
      pt: ["viajar", "", "vee-ah-ZHAR", "Nós adoramos viajar."] }],
  ];

  // Extra search terms that point at a vocabulary word.
  const ALIASES = {
    film: "movie", films: "movie", cinema: "movie", football: "soccer",
    cellphone: "phone", mobile: "phone", iphone: "phone", smartphone: "phone",
    laptop: "computer", pc: "computer", hi: "hello", hey: "hello",
    thanks: "thank you", thankyou: "thank you", puppy: "dog", puppies: "dog",
    kitten: "cat", kittens: "cat", town: "city", home: "house",
    work: "job", jobs: "job", career: "job", cafe: "coffee", espresso: "coffee",
    flight: "airport", flights: "airport", plane: "airport",
    forecast: "weather", temperature: "weather", sunny: "sun", rainy: "rain",
    snowing: "snow", pretty: "beautiful", cash: "money", dinner: "restaurant",
    lunch: "restaurant", food: "restaurant", vacation: "beach", holiday: "beach",
    learning: "learn", eating: "eat", traveling: "travel", travelling: "travel",
    languages: "language", recipes: "recipe", hotels: "hotel", tickets: "ticket",
    maps: "map", doctors: "doctor", teachers: "teacher", headlines: "news",
    songs: "music", song: "music", spotify: "music", novel: "book",
  };

  const CATEGORY_LABELS = {
    food: "Food & drink", animals: "Animals", weather: "Weather", travel: "Travel",
    places: "Places", people: "People", tech: "Tech", hobbies: "Hobbies",
    time: "Time", basics: "Basics", adjectives: "Describing words", verbs: "Actions",
  };

  self.DUOOGLE_VOCAB = {
    entries: V.map(([en, cat, level, exampleEn, t]) => ({ en, cat, level, exampleEn, t })),
    aliases: ALIASES,
    categories: CATEGORY_LABELS,
  };
})();
