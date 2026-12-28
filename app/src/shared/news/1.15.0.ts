// What's new of 1.15.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Les PNJ en 3D.** Dans la vue 3D, approchez-vous assez pour voir une ville entière, et les PNJ des quêtes et des services se tiennent à leurs repères comme dans le jeu : habillés, armés et en mouvement. Ils sont deux fois plus grands que dans le jeu, pour que vous les distinguiez d’en haut, et le repère est au-dessus de leur tête. Cliquez sur le repère ou sur le PNJ. Ceux qui sont sous un toit restent un simple repère. Ceux que vous désactivez dans Filtres disparaissent avec leur repère. Dans Options > Graphismes, PNJ les affiche ou les cache, et PNJ animés les laisse bouger ou les fige.
- **Votre personnage en 3D.** D’aussi près que les PNJ, votre propre personnage se tient sur la flèche, avec ce qu’il porte en ce moment. Il marche, court, nage et chevauche la monture sur laquelle vous êtes, et les druides changent de forme. Quand vous êtes un fantôme, on voit à travers lui. Dans Options > Apparence, Vous dans la vue 3D permet de choisir entre la flèche, le personnage ou les deux. De plus loin, en vol et avec quelques montures et formes, vous voyez la flèche. Les montures, les formes et les fantômes n’ont pas encore été essayés dans le vrai jeu : si quelque chose vous semble faux, dites-le-nous avec Avis.
- **Le visage de votre personnage.** Le jeu ne dit pas aux addons quels sont votre visage et votre coiffure, mais Blizzard le dit. Dans Options > Apparence, appuyez sur Le demander à Blizzard : Twinmap vous dit ce qui est envoyé, et ne demande que si vous dites oui. La réponse reste sur votre ordinateur 30 jours au plus. D’ici là, votre personnage a un visage de départ de sa race. Cela marche pour les régions EU et US.
- **Gisements et herbes dans les nouvelles zones.** Les Rives Claires, l’île de Zéphras, Shen’dralas et le mont Hyjal en avaient peu sur la carte, ou aucun. Ils en montrent maintenant bien plus, avec la Sauge démoniaque et le Silphium d’Hyjal, les deux herbes du mont Hyjal. Vous pouvez aussi y créer des boucles de récolte.
- **Les boutons des autres addons.** Les panneaux des autres addons peuvent maintenant montrer lequel de leurs boutons est activé, ou en réunir quelques-uns en un seul choix, comme 2D et 3D sur la carte. Pour les auteurs d’addons : \`docs/api.md\` explique comment.
- **Le butin des boss de deux raids de plus.** Cliquez sur un boss du Sommet d’Hyjal ou des profondeurs des Saisons, ou sur Doom’rel dans les Profondeurs de Rochenoire pour Les Sept, et le panneau montre son butin. Les probabilités ne sont pas encore connues.

### Changed

- **Chaque personnage a son itinéraire et ses repères.** L’itinéraire, la prochaine étape et Mes repères étaient les mêmes pour tous vos personnages : un nouveau trouvait donc ceux d’un autre. Désormais, chaque personnage garde les siens, et ils reviennent quand vous le jouez à nouveau. Ce que vous avez aujourd’hui va au premier personnage que vous jouez après la mise à jour. Votre Liste de courses reste commune à tous.
- **La ligne de votre guide suit le chemin à pied.** Elle allait tout droit jusqu’à l’étape, par-dessus les montagnes et à travers les murs. Là où il n’y a pas de chemin à pied, elle le fait encore. Quand votre itinéraire mène déjà à l’étape, seul l’itinéraire est dessiné.
- **Une vue 3D immobile travaille moins.** Quand la vue ne bouge pas, Twinmap ne redessine plus sans cesse les repères. La différence est grande avec les cartes graphiques intégrées. Avec des PNJ ou votre personnage près de la caméra, elle travaille davantage, sauf si vous désactivez PNJ animés.
- **Quand une fenêtre couvre la bande.** Si la barre d’un overlay couvrait une partie de la bande de l’addon, la flèche bougeait mais Personnage, Sacs et Métiers restaient vides. L’addon envoie maintenant des morceaux plus courts, qui s’arrêtent avant la barre.
- **Shortest Path Forever 1.61.** Twinmap lit les nouveaux fichiers de cet addon. Avec sa version bêta installée, les chemins à pied dans les villes étaient trop longs, ou introuvables.
- **Pêche.** Les joueurs qui partagent leurs données ont trouvé 44 bancs de poissons de plus, dont 24 dans les Rives Claires. Là où il peut y avoir plusieurs sortes de bancs, l’étiquette les nomme désormais toutes.
- **Maîtres et boss.** Dix maîtres de plus ont leur repère, dont Strahad Farsan et Alanndarian Nightsong. Les crânes de Skul, Hearthsinger Forresten et Lordaeron Captain sont maintenant là où les joueurs les tuent le plus.
- **Fichiers du jeu endommagés.** Si des fichiers de votre jeu sont endommagés, la vue 3D ne montre pas ce à quoi ils servent. Options > Graphismes dit maintenant combien il y en a, et comment les réparer depuis Battle.net.
- **Ce qu’envoie Aidez à améliorer Twinmap.** Si l’option est activée, les gisements et les herbes que vous récoltez dans une zone où QuestieDB n’a pas cette sorte sont maintenant envoyés aussi.
- **Votre flèche dans les donjons.** Twinmap trouve désormais votre position dans les plus petites huttes de Zul’Farrak, où la flèche manquait pendant des minutes, et elle est plus sûre dans les profondeurs des Saisons.
- **Dans l’eau.** En 3D, votre flèche est maintenant à la surface quand vous nagez, et non plus au fond.

### Fixed

- **Connexion perdue sur un MacBook.** Sur un MacBook dont l’écran est mis à l’échelle, Twinmap pouvait afficher sans arrêt « Connexion perdue ». Il cherche maintenant la bande à ces tailles aussi. Personne ne l’a encore essayé sur un MacBook avec le jeu : si la connexion est toujours perdue, dites-le-nous avec Avis.
- **La vue 3D ne tremble plus.** De près, une vue qui suivait votre personnage tremblait un peu pendant vos déplacements.
- **La flèche à Forgefer.** En 3D, la flèche était noire dans les salles souterraines.
- **Une fenêtre vide.** Si la page de l’application s’arrêtait deux fois en une minute, la fenêtre restait vide jusqu’à ce que vous rouvriez Twinmap. Elle revient maintenant d’elle-même.
- **La mémoire de la carte graphique.** Après une longue visite en 3D, des objets placés dans des bâtiments souterrains, comme ceux de Forgefer, restaient dans la mémoire de la carte graphique. Twinmap les libère désormais.`,
    deDE: `### New

- **NSC in 3D.** Geht in der 3D-Ansicht so nah heran, dass Ihr eine ganze Stadt seht, und die NSC von Quests und Diensten stehen wie im Spiel an ihren Markierungen: angezogen, bewaffnet und in Bewegung. Sie sind doppelt so groß wie im Spiel, damit Ihr sie von oben erkennt, und die Markierung ist über ihrem Kopf. Klickt auf die Markierung oder auf den NSC. Wer unter einem Dach steht, bleibt eine Markierung. Wen Ihr unter „Filter“ ausschaltet, der verschwindet samt Markierung. Unter Optionen > Grafik blendet „NSC“ sie ein oder aus, und mit „Animierte NSC“ bewegen sie sich oder stehen still.
- **Euer Charakter in 3D.** So nah wie bei den NSC steht Euer eigener Charakter auf dem Pfeil, in dem, was er gerade trägt. Er geht, läuft, schwimmt und reitet auf dem Reittier, auf dem Ihr sitzt, und Druiden wechseln die Gestalt. Als Geist ist er durchsichtig. Unter Optionen > Darstellung wählt Ihr mit „Ihr in der 3D-Ansicht“ zwischen dem Pfeil, dem Charakter oder beidem. Aus größerer Entfernung, auf einem Flug und bei einigen Reittieren und Gestalten seht Ihr den Pfeil. Reittiere, Gestalten und Geister wurden noch nicht im echten Spiel ausprobiert: Wenn etwas falsch aussieht, sagt es uns über „Feedback“.
- **Das Gesicht Eures Charakters.** Das Spiel verrät Addons weder Euer Gesicht noch Eure Frisur, Blizzard aber schon. Drückt unter Optionen > Darstellung auf „Von Blizzard holen“: Twinmap sagt, was gesendet wird, und fragt nur, wenn Ihr Ja sagt. Die Antwort bleibt höchstens 30 Tage auf Eurem Computer. Bis dahin hat Euer Charakter ein Anfangsgesicht seines Volkes. Das geht für die Regionen EU und US.
- **Erze und Kräuter in den neuen Zonen.** Flusslande, die Insel Zephras, Shen'dralas und Hyjal hatten wenige auf der Karte oder gar keine. Jetzt zeigen sie viel mehr, darunter Dämonensalbei und Silphium des Hyjal, die beiden Kräuter von Hyjal. Auch Rundwege zum Sammeln könnt Ihr dort erstellen.
- **Schaltflächen anderer Addons.** Die Panels anderer Addons können jetzt zeigen, welche ihrer Schaltflächen eingeschaltet ist, oder einige zu einer Auswahl verbinden, wie 2D und 3D auf der Karte. Für Addon-Autoren: \`docs/api.md\` erklärt, wie es geht.
- **Die Beute der Bosse zweier weiterer Schlachtzüge.** Klickt auf einen Boss des Hyjalgipfels oder der Tiefengrabhügel, oder in den Blackrocktiefen auf Doom'rel für „Die Sieben“, und das Panel zeigt die Beute. Die Dropchancen sind noch nicht bekannt.

### Changed

- **Jeder Charakter hat seine eigene Route und eigene Markierungen.** Die Route, der nächste Wegpunkt und „Meine Markierungen“ waren für alle Eure Charaktere gleich, ein neuer fand also die eines anderen vor. Jetzt behält jeder Charakter seine eigenen, und sie sind wieder da, wenn Ihr ihn erneut spielt. Was Ihr heute habt, geht an den ersten Charakter, den Ihr nach dem Update spielt. Eure Einkaufsliste gilt weiterhin für alle.
- **Die Linie Eures Guides folgt dem Weg zu Fuß.** Sie ging geradewegs zum Schritt, über Berge und durch Wände. Wo es keinen Weg zu Fuß gibt, tut sie das noch immer. Führt Eure Route schon zum Schritt, wird nur die Route gezeichnet.
- **Eine ruhende 3D-Ansicht arbeitet weniger.** Bewegt sich die Ansicht nicht, zeichnet Twinmap die Markierungen nicht mehr ständig neu. Bei integrierten Grafikkarten ist der Unterschied groß. Sind NSC oder Euer Charakter nah an der Kamera, arbeitet sie mehr, außer Ihr schaltet „Animierte NSC“ aus.
- **Wenn ein Fenster den Streifen verdeckt.** Verdeckte die Leiste eines Overlays einen Teil des Addon-Streifens, bewegte sich zwar der Pfeil, aber „Charakter“, „Taschen“ und „Berufe“ blieben leer. Das Addon sendet jetzt kürzere Stücke, die vor der Leiste enden.
- **Shortest Path Forever 1.61.** Twinmap liest die neuen Dateien dieses Addons. War dessen Beta installiert, wurden Wege zu Fuß in Städten zu lang oder gar nicht gefunden.
- **Angeln.** Spieler, die Daten teilen, haben 44 weitere Fischschwärme gefunden, 24 davon in der Zone Flusslande. Wo mehr als eine Art von Schwarm vorkommen kann, nennt das Schild jetzt alle.
- **Lehrer und Bosse.** Zehn weitere Lehrer haben ihre Markierung, darunter Strahad Farsan und Alanndarian Nightsong. Die Schädel von Skul, Hearthsinger Forresten und Lordaeron Captain sind jetzt dort, wo Spieler sie am häufigsten töten.
- **Beschädigte Spieldateien.** Sind Dateien Eures Spiels beschädigt, lässt die 3D-Ansicht weg, wofür sie da sind. Unter Optionen > Grafik steht jetzt, wie viele es sind und wie Ihr sie über Battle.net repariert.
- **Was „Helft, Twinmap zu verbessern“ sendet.** Ist es an, werden jetzt auch Erze und Kräuter gesendet, die Ihr in einer Zone sammelt, für die QuestieDB diese Art nicht kennt.
- **Euer Pfeil in Dungeons.** Twinmap findet Euren Standort jetzt auch in den kleinsten Hütten von Zul'Farrak, wo der Pfeil minutenlang fehlte, und ist sich in den Tiefengrabhügeln sicherer.
- **Im Wasser.** In 3D ist Euer Pfeil beim Schwimmen jetzt an der Oberfläche und nicht mehr am Grund.

### Fixed

- **„Getrennt“ auf einem MacBook.** Auf einem MacBook mit skalierter Bildschirmanzeige konnte Twinmap ständig „Getrennt“ anzeigen. Jetzt sucht es den Streifen auch in diesen Größen. Auf einem MacBook mit dem Spiel hat es noch niemand ausprobiert: Steht dort weiterhin „Getrennt“, sagt es uns über „Feedback“.
- **Die 3D-Ansicht wackelt nicht mehr.** Aus der Nähe wackelte eine Ansicht, die Eurem Charakter folgte, ein wenig, während Ihr Euch bewegt habt.
- **Der Pfeil in Eisenschmiede.** In 3D war der Pfeil in den Räumen unter der Erde schwarz.
- **Ein leeres Fenster.** Blieb die Seite der App zweimal in einer Minute stehen, war das Fenster leer, bis Ihr Twinmap neu geöffnet habt. Jetzt kommt sie von selbst zurück.
- **Der Grafikspeicher.** Nach einem langen Rundblick in 3D blieben einige Objekte aus Gebäuden unter der Erde, etwa in Eisenschmiede, im Speicher der Grafikkarte. Twinmap gibt sie jetzt frei.`,
    esES: `### New

- **PNJ en 3D.** En la vista 3D, acércate lo bastante para ver una ciudad entera, y los PNJ de misiones y servicios están en sus marcas como en el juego: vestidos, armados y en movimiento. Son el doble de grandes que en el juego, para que los distingas desde arriba, y la marca está sobre su cabeza. Haz clic en la marca o en el PNJ. Los que están bajo un techo siguen siendo solo una marca. Los que desactivas en Filtros desaparecen con su marca. En Opciones > Gráficos, PNJ los muestra o los oculta, y PNJ animados hace que se muevan o se queden quietos.
- **Tu personaje en 3D.** Desde tan cerca como los PNJ, tu propio personaje está sobre la flecha, con lo que lleva puesto ahora. Camina, corre, nada y cabalga en la montura en la que vas, y los druidas cambian de forma. Cuando eres un fantasma, se ve a través de él. En Opciones > Apariencia, Tú en la vista 3D permite elegir entre la flecha, el personaje o ambos. Desde más lejos, durante un vuelo y con algunas monturas y formas, ves la flecha. Las monturas, las formas y los fantasmas aún no se han probado en el juego de verdad: si algo te parece mal, dínoslo con Comentarios.
- **El rostro de tu personaje.** El juego no dice a los addons cómo son tu rostro y tu pelo, pero Blizzard sí. En Opciones > Apariencia, pulsa Pedirlo a Blizzard: Twinmap te dice qué se envía, y solo lo pide si dices que sí. La respuesta se queda en tu ordenador 30 días como máximo. Hasta entonces, tu personaje tiene un rostro inicial de su raza. Funciona en las regiones EU y US.
- **Minerales y hierbas en las zonas nuevas.** Clarofluvial, Isla de Zephras, Shen'dralas y Monte Hyjal tenían pocos en el mapa, o ninguno. Ahora muestran muchos más, con la Salvia demoníaca y el Silfio de Hyjal, las dos hierbas de Monte Hyjal. Allí también puedes crear circuitos de recolección.
- **Botones de otros addons.** Los paneles de otros addons pueden mostrar ahora cuál de sus botones está activado, o unir algunos en una sola elección, como 2D y 3D en el mapa. Para autores de addons: \`docs/api.md\` explica cómo.
- **Lo que sueltan los jefes de dos bandas más.** Haz clic en un jefe de Cima Hyjal o de las Cavernas del Túmulo, o en Doom'rel en Profundidades de Roca Negra para Los Siete, y el panel muestra lo que suelta. Aún no se conocen las probabilidades.

### Changed

- **Cada personaje tiene su ruta y sus marcas.** La ruta, la siguiente parada y Mis marcas eran las mismas para todos tus personajes, así que uno nuevo se encontraba las de otro. Ahora cada personaje conserva las suyas, y vuelven cuando juegas de nuevo con él. Lo que tienes hoy pasa al primer personaje con el que juegues tras la actualización. Tu Lista de la compra sigue siendo una para todos.
- **La línea de tu guía sigue el camino a pie.** Iba en línea recta hasta el paso, por encima de las montañas y a través de los muros. Donde no hay camino a pie, lo sigue haciendo. Cuando tu ruta ya lleva al paso, solo se dibuja la ruta.
- **Una vista 3D quieta trabaja menos.** Con la vista quieta, Twinmap ya no vuelve a dibujar las marcas una y otra vez. La diferencia es grande en las tarjetas gráficas integradas. Con PNJ o tu personaje cerca de la cámara trabaja más, salvo que desactives PNJ animados.
- **Cuando una ventana tapa la franja.** Si la barra de un overlay tapaba parte de la franja del addon, la flecha se movía pero Personaje, Bolsas y Profesiones se quedaban vacíos. Ahora el addon envía trozos más cortos, que terminan antes de la barra.
- **Shortest Path Forever 1.61.** Twinmap lee los archivos nuevos de este addon. Con su beta instalada, los caminos a pie en las ciudades salían más largos o no se encontraban.
- **Pesca.** Los jugadores que comparten datos han encontrado 44 bancos de peces más, 24 de ellos en Clarofluvial. Donde puede haber más de un tipo de banco, la etiqueta los nombra ahora todos.
- **Instructores y jefes.** Diez instructores más tienen su marca, entre ellos Strahad Farsan y Alanndarian Nightsong. Las calaveras de Skul, Hearthsinger Forresten y Lordaeron Captain están ahora donde los jugadores los matan más a menudo.
- **Archivos del juego dañados.** Si hay archivos de tu juego dañados, la vista 3D omite aquello para lo que sirven. Opciones > Gráficos dice ahora cuántos son y cómo repararlos desde Battle.net.
- **Qué envía Ayuda a mejorar Twinmap.** Con la opción activada, ahora también se envían los minerales y las hierbas que recolectas en una zona donde QuestieDB no tiene ese tipo.
- **Tu flecha en las mazmorras.** Twinmap encuentra ahora tu posición en las cabañas más pequeñas de Zul'Farrak, donde la flecha faltaba durante minutos, y acierta con más seguridad en las Cavernas del Túmulo.
- **En el agua.** En 3D, tu flecha está ahora en la superficie cuando nadas, y ya no en el fondo.

### Fixed

- **Conexión perdida en un MacBook.** En un MacBook con la pantalla escalada, Twinmap podía decir todo el tiempo que se había perdido la conexión. Ahora busca la franja también en esos tamaños. Nadie lo ha probado todavía en un MacBook con el juego: si la conexión se sigue perdiendo, dínoslo con Comentarios.
- **La vista 3D ya no tiembla.** De cerca, una vista que seguía a tu personaje temblaba un poco mientras te movías.
- **La flecha en Forjaz.** En 3D, la flecha se veía negra en las salas subterráneas.
- **Una ventana vacía.** Si la página de la aplicación se detenía dos veces en un minuto, la ventana se quedaba vacía hasta que volvías a abrir Twinmap. Ahora vuelve por sí sola.
- **La memoria de la tarjeta gráfica.** Tras un largo recorrido en 3D, algunos objetos de los edificios subterráneos, como los de Forjaz, se quedaban en la memoria de la tarjeta gráfica. Ahora Twinmap los libera.`,
    esMX: `### New

- **PNJ en 3D.** En la vista 3D, acércate lo suficiente para ver una ciudad entera, y los PNJ de misiones y servicios están en sus marcadores como en el juego: vestidos, armados y en movimiento. Son el doble de grandes que en el juego, para que los distingas desde arriba, y el marcador está sobre su cabeza. Haz clic en el marcador o en el PNJ. Los que están bajo un techo siguen siendo solo un marcador. Los que desactivas en Filtros desaparecen con su marcador. En Opciones > Gráficos, PNJ los muestra o los oculta, y PNJ animados hace que se muevan o se queden quietos.
- **Tu personaje en 3D.** Desde tan cerca como los PNJ, tu propio personaje está sobre la flecha, con lo que trae puesto ahora. Camina, corre, nada y cabalga en la montura en la que vas, y los druidas cambian de forma. Cuando eres un fantasma, se ve a través de él. En Opciones > Apariencia, Tú en la vista 3D permite elegir entre la flecha, el personaje o los dos. Desde más lejos, durante un vuelo y con algunas monturas y formas, ves la flecha. Las monturas, las formas y los fantasmas todavía no se probaron en el juego real: si algo se ve mal, avísanos con Comentarios.
- **El rostro de tu personaje.** El juego no les dice a los addons cómo son tu rostro y tu cabello, pero Blizzard sí. En Opciones > Apariencia, presiona Pedirlo a Blizzard: Twinmap te dice qué se envía, y solo lo pide si dices que sí. La respuesta se queda en tu computadora 30 días como máximo. Hasta entonces, tu personaje tiene un rostro inicial de su raza. Funciona en las regiones EU y US.
- **Minerales y hierbas en las zonas nuevas.** Claros del Río, Isla Zephras, Shen'dralas y Monte Hyjal tenían pocos en el mapa, o ninguno. Ahora muestran muchos más, con la Salvia demoníaca y el Silfio de Hyjal, las dos hierbas de Monte Hyjal. Ahí también puedes crear circuitos de recolección.
- **Botones de otros addons.** Los paneles de otros addons ahora pueden mostrar cuál de sus botones está activado, o unir algunos en una sola elección, como 2D y 3D en el mapa. Para autores de addons: \`docs/api.md\` explica cómo.
- **Lo que sueltan los jefes de dos bandas más.** Haz clic en un jefe de La Cima Hyjal o de Las Cavernas del Túmulo, o en Doom'rel en Profundidades de Roca Negra para Los siete, y el panel muestra lo que suelta. Todavía no se conocen las probabilidades.

### Changed

- **Cada personaje tiene su ruta y sus marcadores.** La ruta, la próxima parada y Mis marcadores eran los mismos para todos tus personajes, así que uno nuevo se encontraba con los de otro. Ahora cada personaje conserva los suyos, y regresan cuando vuelves a jugar con él. Lo que tienes hoy pasa al primer personaje con el que juegues después de la actualización. Tu Lista de compras sigue siendo una para todos.
- **La línea de tu guía sigue el camino a pie.** Iba en línea recta hasta el paso, por encima de las montañas y a través de las paredes. Donde no hay camino a pie, todavía lo hace. Cuando tu ruta ya lleva al paso, solo se dibuja la ruta.
- **Una vista 3D quieta trabaja menos.** Con la vista quieta, Twinmap ya no vuelve a dibujar los marcadores una y otra vez. La diferencia es grande en las tarjetas gráficas integradas. Con PNJ o tu personaje cerca de la cámara trabaja más, a menos que desactives PNJ animados.
- **Cuando una ventana cubre la franja.** Si la barra de un overlay cubría parte de la franja del addon, la flecha se movía pero Personaje, Bolsas y Profesiones se quedaban vacíos. Ahora el addon envía pedazos más cortos, que terminan antes de la barra.
- **Shortest Path Forever 1.61.** Twinmap lee los archivos nuevos de este addon. Con su beta instalada, los caminos a pie en las ciudades salían más largos o no se encontraban.
- **Pesca.** Los jugadores que comparten datos encontraron 44 bancos de peces más, 24 de ellos en Claros del Río. Donde puede haber más de un tipo de banco, la etiqueta ahora los nombra todos.
- **Instructores y jefes.** Diez instructores más tienen su marcador, entre ellos Strahad Farsan y Alanndarian Nightsong. Las calaveras de Skul, Hearthsinger Forresten y Lordaeron Captain ahora están donde los jugadores los matan más seguido.
- **Archivos del juego dañados.** Si hay archivos de tu juego dañados, la vista 3D omite aquello para lo que sirven. Opciones > Gráficos ahora dice cuántos son y cómo repararlos desde Battle.net.
- **Qué envía Ayuda a mejorar Twinmap.** Con la opción activada, ahora también se envían los minerales y las hierbas que recolectas en una zona donde QuestieDB no tiene ese tipo.
- **Tu flecha en los calabozos.** Twinmap ahora encuentra tu posición en las chozas más pequeñas de Zul'Farrak, donde la flecha faltaba durante minutos, y acierta con más seguridad en Las Cavernas del Túmulo.
- **En el agua.** En 3D, tu flecha ahora está en la superficie cuando nadas, y ya no en el fondo.

### Fixed

- **Conexión perdida en una MacBook.** En una MacBook con la pantalla escalada, Twinmap podía decir todo el tiempo que se perdió la conexión. Ahora busca la franja también en esos tamaños. Todavía nadie lo probó en una MacBook con el juego: si la conexión se sigue perdiendo, avísanos con Comentarios.
- **La vista 3D ya no tiembla.** De cerca, una vista que seguía a tu personaje temblaba un poco mientras te movías.
- **La flecha en Forjaz.** En 3D, la flecha se veía negra en las salas subterráneas.
- **Una ventana vacía.** Si la página de la aplicación se detenía dos veces en un minuto, la ventana se quedaba vacía hasta que volvías a abrir Twinmap. Ahora regresa sola.
- **La memoria de la tarjeta gráfica.** Después de un largo recorrido en 3D, algunos objetos de los edificios subterráneos, como los de Forjaz, se quedaban en la memoria de la tarjeta gráfica. Ahora Twinmap los libera.`,
    ruRU: `### New

- **NPC в 3D.** Приблизьте 3D-вид так, чтобы был виден целый город, и NPC, связанные с заданиями и услугами, встанут у своих меток, как в игре: одетые, вооруженные и в движении. Они вдвое больше, чем в игре, чтобы их можно было различить сверху, а метка находится над головой. Щелкните метку или самого NPC. Те, кто стоит под крышей, остаются просто меткой. Те, кого вы отключили в «Фильтрах», исчезают вместе с меткой. В разделе Параметры > Графика переключатель «NPC» показывает или скрывает их, а с «Анимацией NPC» они двигаются или стоят неподвижно.
- **Ваш персонаж в 3D.** На том же расстоянии, что и NPC, на стрелке стоит ваш собственный персонаж в том, что на нем сейчас надето. Он ходит, бегает, плавает и ездит на том же транспорте, что и вы, а друиды меняют облик. Когда вы призрак, он полупрозрачный. В разделе Параметры > Внешний вид пункт «Вы в 3D-виде» позволяет выбрать стрелку, персонажа или и то и другое. Издалека, в полете, а также с некоторыми видами транспорта и обликами видна стрелка. Транспорт, облики и призраков в настоящей игре еще не проверяли: если что-то выглядит неверно, напишите нам через «Отзыв».
- **Лицо вашего персонажа.** Игра не сообщает аддонам ваше лицо и прическу, а Blizzard сообщает. В разделе Параметры > Внешний вид нажмите «Запросить у Blizzard»: Twinmap скажет, что будет отправлено, и сделает запрос, только если вы согласитесь. Ответ хранится на вашем компьютере не дольше 30 дней. До этого у вашего персонажа начальное лицо его расы. Это работает для регионов EU и US.
- **Руда и травы в новых зонах.** В зонах Лесоречье, Остров Зефрис, Шен'дралас и Гора Хиджал их на карте было мало или не было совсем. Теперь их намного больше, в том числе Демоническая полынь и Хиджальский сильфий, две травы Горы Хиджал. Там тоже можно прокладывать круги для сбора.
- **Кнопки других аддонов.** Панели других аддонов теперь могут показывать, какая из их кнопок включена, или объединять несколько кнопок в один выбор, как 2D и 3D на карте. Авторам аддонов: как это сделать, написано в \`docs/api.md\`.
- **Добыча боссов еще двух рейдов.** Щелкните босса Вершины Хиджала или Обители, а в Глубинах Черной горы щелкните Doom'rel, чтобы увидеть добычу боя «Семеро», и панель покажет, что с него падает. Шансы пока неизвестны.

### Changed

- **У каждого персонажа свой маршрут и свои точки.** Маршрут, следующая остановка и «Мои точки» были общими для всех ваших персонажей, поэтому новый видел чужие. Теперь каждый персонаж хранит свои, и они возвращаются, когда вы снова за него играете. То, что у вас есть сегодня, достанется первому персонажу, за которого вы сыграете после обновления. «Список покупок» по-прежнему один на всех.
- **Линия вашего гайда следует пешему пути.** Раньше она шла к шагу напрямик, через горы и сквозь стены. Там, где пешего пути нет, так остается и теперь. Если к шагу уже ведет ваш маршрут, рисуется только маршрут.
- **Неподвижный 3D-вид меньше нагружает компьютер.** Когда вид не движется, Twinmap больше не рисует метки снова и снова. На встроенных видеокартах разница велика. Если рядом с камерой есть NPC или ваш персонаж, нагрузка больше, если только вы не отключите «Анимацию NPC».
- **Когда окно закрывает полосу.** Если панель оверлея закрывала часть полосы аддона, стрелка двигалась, но «Персонаж», «Сумки» и «Профессии» оставались пустыми. Теперь аддон отправляет данные частями покороче, которые заканчиваются до этой панели.
- **Shortest Path Forever 1.61.** Twinmap читает новые файлы этого аддона. С его установленной бета-версией пешие пути в городах получались длиннее или не находились.
- **Рыбная ловля.** Игроки, которые делятся данными, нашли еще 44 косяка рыбы, 24 из них в зоне Лесоречье. Там, где могут быть косяки разных видов, подпись теперь называет их все.
- **Учителя и боссы.** Еще у десяти учителей появилась метка, среди них Strahad Farsan и Alanndarian Nightsong. Черепа Skul, Hearthsinger Forresten и Lordaeron Captain теперь там, где игроки убивают их чаще всего.
- **Поврежденные файлы игры.** Если часть файлов вашей игры повреждена, 3D-вид не показывает то, для чего они нужны. В разделе Параметры > Графика теперь сказано, сколько их и как восстановить их через Battle.net.
- **Что отправляет «Помогите улучшить Twinmap».** Если эта функция включена, теперь отправляются также руда и травы, собранные вами в зоне, где в QuestieDB нет такого вида.
- **Ваша стрелка в подземельях.** Twinmap теперь находит ваше место в самых маленьких хижинах Зул'Фаррака, где стрелка пропадала на несколько минут, и увереннее определяет его в Обители.
- **В воде.** В 3D ваша стрелка теперь на поверхности, когда вы плывете, а не на дне.

### Fixed

- **Потеря связи на MacBook.** На MacBook с масштабированным экраном Twinmap могла постоянно сообщать, что связь потеряна. Теперь она ищет полосу и при таких размерах. На MacBook с игрой это еще никто не проверял: если связь все равно теряется, напишите нам через «Отзыв».
- **3D-вид больше не дрожит.** Вблизи вид, следующий за вашим персонажем, немного дрожал, пока вы двигались.
- **Стрелка в Стальгорне.** В 3D стрелка была черной в подземных помещениях.
- **Пустое окно.** Если страница приложения останавливалась дважды за минуту, окно оставалось пустым, пока вы не открывали Twinmap заново. Теперь она возвращается сама.
- **Память видеокарты.** После долгого осмотра мира в 3D часть объектов из подземных зданий, например в Стальгорне, оставалась в памяти видеокарты. Теперь Twinmap освобождает ее.`,
    koKR: `### New

- **3D로 보는 NPC.** 3D 보기에서 도시 전체가 보일 만큼 가까이 가면 퀘스트와 서비스 NPC가 게임에서처럼 자기 핀 위치에 서 있습니다. 옷을 입고 무기를 들고 움직입니다. 위에서도 알아볼 수 있도록 크기는 게임의 두 배이며, 핀은 머리 위에 있습니다. 핀이나 NPC를 클릭하십시오. 지붕 아래에 있는 NPC는 핀으로만 표시됩니다. 필터에서 끈 NPC는 핀과 함께 사라집니다. 설정 > 그래픽에서 NPC로 표시하거나 숨기고, NPC 애니메이션으로 움직이거나 멈추게 할 수 있습니다.
- **3D로 보는 내 캐릭터.** NPC가 보이는 거리에서는 내 캐릭터도 지금 착용한 장비 그대로 화살표 위에 서 있습니다. 걷고, 달리고, 헤엄치고, 타고 있는 탈것을 타며, 드루이드는 변신합니다. 유령일 때는 비쳐 보입니다. 설정 > 모양의 3D 보기의 내 캐릭터에서 화살표, 캐릭터 또는 둘 다를 고를 수 있습니다. 더 멀리서 볼 때, 비행 중일 때, 그리고 일부 탈것과 변신 상태에서는 화살표가 보입니다. 탈것, 변신, 유령은 실제 게임에서 아직 시험해 보지 못했습니다. 이상한 점이 있으면 의견 보내기로 알려 주십시오.
- **내 캐릭터의 얼굴.** 게임은 애드온에 얼굴과 머리 모양을 알려 주지 않지만 Blizzard는 알려 줍니다. 설정 > 모양에서 Blizzard에서 가져오기를 누르면 Twinmap이 무엇을 보내는지 알려 주고, 동의할 때만 요청합니다. 응답은 이 컴퓨터에 최대 30일 동안 보관됩니다. 그 전까지 캐릭터는 종족의 기본 얼굴로 표시됩니다. EU와 US 지역에서 사용할 수 있습니다.
- **새 지역의 광물과 약초.** 강물터, 제프라스 섬, 셴드랄라스, 하이잘 산은 지도에 광물과 약초가 적거나 없었습니다. 이제 훨씬 많이 표시되며, 하이잘 산의 두 약초인 악마현자와 하이잘 실피움도 있습니다. 이곳에서도 채집 순환 경로를 만들 수 있습니다.
- **다른 애드온의 버튼.** 이제 다른 애드온의 패널에서 어떤 버튼이 켜져 있는지 표시하거나, 지도의 2D와 3D처럼 버튼 몇 개를 하나의 선택으로 묶을 수 있습니다. 애드온 제작자는 \`docs/api.md\`에서 방법을 볼 수 있습니다.
- **공격대 두 곳의 우두머리 전리품 추가.** 하이잘 정상이나 지하굴의 우두머리를 클릭하거나, 검은바위 나락에서 Doom'rel을 클릭하면(일곱 현자) 떨어뜨리는 아이템이 패널에 표시됩니다. 획득 확률은 아직 알려지지 않았습니다.

### Changed

- **캐릭터마다 따로 저장되는 경로와 핀.** 경로, 다음 경유지, 내 핀은 모든 캐릭터가 함께 써서 새 캐릭터에 다른 캐릭터의 것이 보였습니다. 이제 캐릭터마다 자기 것을 보관하며, 그 캐릭터로 다시 플레이하면 돌아옵니다. 지금 있는 것은 업데이트 후 처음 플레이하는 캐릭터의 것이 됩니다. 구매 목록은 여전히 모든 캐릭터가 함께 씁니다.
- **도보 경로를 따라가는 가이드 선.** 전에는 산을 넘고 벽을 지나 단계까지 곧장 이어졌습니다. 도보 경로가 없는 곳에서는 지금도 그렇습니다. 경로가 이미 그 단계로 이어지면 경로만 그립니다.
- **작업량이 줄어든 정지된 3D 보기.** 화면이 멈춰 있으면 Twinmap이 핀을 계속 다시 그리지 않습니다. 내장 그래픽에서는 차이가 큽니다. NPC나 내 캐릭터가 카메라 가까이에 있으면 작업량이 그보다 늘어나며, NPC 애니메이션을 끄면 늘어나지 않습니다.
- **창이 띠를 가릴 때.** 오버레이의 막대가 애드온의 띠 일부를 가리면 화살표는 움직여도 캐릭터, 가방, 전문 기술은 비어 있었습니다. 이제 애드온이 막대 앞에서 끝나는 더 짧은 조각으로 보냅니다.
- **Shortest Path Forever 1.61.** Twinmap이 이 애드온의 새 파일을 읽습니다. 이 애드온의 베타 버전을 설치하면 도시의 도보 경로가 더 길게 나오거나 찾아지지 않았습니다.
- **낚시.** 데이터를 공유하는 플레이어들이 물고기 떼를 44곳 더 찾았고, 그중 24곳이 강물터에 있습니다. 한 곳에 여러 종류의 물고기 떼가 나타날 수 있으면 이제 이름표에 모두 표시됩니다.
- **상급자와 우두머리.** Strahad Farsan과 Alanndarian Nightsong을 포함해 상급자 10명의 핀이 추가되었습니다. Skul, Hearthsinger Forresten, Lordaeron Captain의 해골은 이제 플레이어들이 가장 많이 처치하는 곳에 있습니다.
- **손상된 게임 파일.** 게임 파일 일부가 손상되면 3D 보기에서 그 파일이 쓰이는 부분이 빠집니다. 이제 설정 > 그래픽에서 손상된 파일이 몇 개인지, Battle.net에서 어떻게 복구하는지 알려 줍니다.
- **Twinmap 개선에 참여가 보내는 정보.** 켜 두면, QuestieDB에 해당 종류가 없는 지역에서 채집한 광물과 약초도 이제 보냅니다.
- **던전에서의 화살표.** 화살표가 몇 분씩 사라지던 줄파락의 가장 작은 오두막에서도 이제 위치를 찾으며, 지하굴에서는 위치를 더 확실하게 찾습니다.
- **물속에서.** 3D에서 헤엄칠 때 화살표가 이제 바닥이 아니라 수면에 있습니다.

### Fixed

- **MacBook에서 끊기는 연결.** 화면 배율이 조정된 MacBook에서 Twinmap에 "연결 끊김"이 계속 표시될 수 있었습니다. 이제 그런 크기에서도 띠를 찾습니다. 게임이 있는 MacBook에서는 아직 아무도 시험해 보지 못했습니다. 그래도 연결이 끊기면 의견 보내기로 알려 주십시오.
- **더 이상 흔들리지 않는 3D 보기.** 가까이에서 캐릭터를 따라가는 화면이 이동 중에 조금 흔들렸습니다.
- **아이언포지의 화살표.** 3D에서 지하에 있는 방에 들어가면 화살표가 검게 보였습니다.
- **빈 창.** 앱의 페이지가 1분 안에 두 번 멈추면 Twinmap을 다시 열 때까지 창이 비어 있었습니다. 이제 저절로 돌아옵니다.
- **그래픽 카드 메모리.** 3D로 오래 둘러보면 아이언포지처럼 지하에 있는 건물 안의 사물 일부가 그래픽 카드 메모리에 남아 있었습니다. 이제 Twinmap이 그 메모리를 비웁니다.`,
    zhCN: `### New

- **3D视图中的NPC。**在3D视图中拉近到能看见整座城镇时，任务和服务相关的NPC会像游戏中一样站在各自的标记处：穿着衣服，带着武器，还会活动。他们的大小是游戏中的两倍，方便你从上方辨认，标记则位于他们头顶。点击标记或NPC均可。屋顶下的NPC仍然只显示标记。你在“筛选”中关闭的NPC会连同标记一起消失。在“设置”>“图形”中，“NPC”可以显示或隐藏他们，“NPC动画”可以让他们活动或静止。
- **3D视图中的你。**在能看见NPC的距离内，你自己的角色会站在箭头上，穿着当前的装备。他会行走、奔跑、游泳，也会骑着你正在骑的坐骑，德鲁伊还会变形。你是幽灵时，角色会变得透明。在“设置”>“外观”的“3D视图中的你”中，可以选择箭头、角色或两者都显示。距离较远时、飞行途中，以及使用少数坐骑和形态时，你看到的是箭头。坐骑、形态和幽灵还没有在真正的游戏中试过：如果有什么不对，请通过“反馈”告诉我们。
- **你角色的面部。**游戏不会把你的面部和发型告诉插件，但Blizzard会。在“设置”>“外观”中按下“向Blizzard获取”：Twinmap会说明要发送什么，只有在你同意后才会查询。查询结果保存在你的电脑上，最多30天。在此之前，你的角色显示的是其种族的初始面部。适用于EU和US地区。
- **新区域的矿脉和草药。**河林、泽风岛、辛德拉和海加尔山以前在地图上只有很少的矿脉和草药，甚至没有。现在显示的多了很多，包括海加尔山的两种草药：恶魔贤者和海加尔罗盘草。你也可以在那里生成采集环形路线。
- **其他插件的按钮。**其他插件的面板现在可以显示哪个按钮处于开启状态，也可以把几个按钮合并为一个选项，就像地图上的2D和3D。插件作者请看\`docs/api.md\`中的说明。
- **又有两个团队副本的首领掉落。**点击海加尔峰或深穴的首领，或者在黑石深渊点击Doom'rel查看黑铁七贤，面板就会列出掉落。几率目前还不清楚。

### Changed

- **每个角色都有自己的路线和标记。**以前，路线、下一个途经点和“我的标记”由你的所有角色共用，所以新角色会看到其他角色的内容。现在每个角色各自保存，你再次玩这个角色时它们就会回来。你现在已有的内容，会归更新后你玩的第一个角色所有。“购物清单”仍由所有角色共用。
- **指南连线沿步行路线走。**以前它会翻山穿墙，直接连到步骤所在的位置。没有步行路线的地方仍然如此。如果你的路线已经通往该步骤，就只画出路线。
- **静止的3D视图负担更小。**视图静止时，Twinmap不再反复重绘标记。在集成显卡上差别很大。镜头附近有NPC或你的角色时，负担会比这更大，除非你关闭“NPC动画”。
- **窗口遮住信号条时。**以前，如果悬浮窗的横条遮住了插件信号条的一部分，箭头仍会移动，但“角色”、“背包”和“专业”一直是空的。现在插件会发送更短的数据段，在横条之前就结束。
- **Shortest Path Forever 1.61。**Twinmap可以读取这个插件的新文件。以前安装它的测试版后，城市中的步行路线会变长，或者找不到。
- **钓鱼。**分享数据的玩家又发现了44个鱼群，其中24个在河林。如果一个地点可能出现多种鱼群，标签现在会全部列出。
- **训练师和首领。**又有10位训练师有了标记，其中包括Strahad Farsan和Alanndarian Nightsong。Skul、Hearthsinger Forresten和Lordaeron Captain的骷髅标记现在位于玩家最常击杀它们的地方。
- **损坏的游戏文件。**如果你的部分游戏文件已损坏，3D视图会缺少这些文件对应的内容。“设置”>“图形”现在会告诉你有多少个文件损坏，以及如何通过战网修复。
- **“帮助改进Twinmap”发送的内容。**开启后，如果你在某个区域采集到QuestieDB在当地没有收录的矿脉或草药种类，现在也会发送。
- **你在地下城中的箭头。**在祖尔法拉克最小的小屋里，箭头以前会消失好几分钟，现在Twinmap能找到你的位置；在深穴中，定位也更可靠了。
- **在水中。**在3D视图中，你游泳时箭头现在位于水面，不再沉在水底。

### Fixed

- **MacBook上连接中断。**在屏幕经过缩放的MacBook上，Twinmap可能一直显示“连接中断”。现在它也会按这些尺寸寻找信号条。还没有人在装有游戏的MacBook上试过：如果连接仍然中断，请通过“反馈”告诉我们。
- **3D视图不再抖动。**在近处，跟随你角色的视图会在你移动时轻微抖动。
- **铁炉堡的箭头。**在3D视图中，箭头在地下的房间里会变成黑色。
- **空白窗口。**以前，如果应用的页面在一分钟内停止两次，窗口会一直空白，直到你重新打开Twinmap。现在它会自行恢复。
- **显卡内存。**在3D视图中长时间浏览后，地下建筑（例如铁炉堡）里的一些物件会一直留在显卡内存中。现在Twinmap会释放它们。`,
  },
  go: {
    'NPCs in 3D.': 'settings',
    'Your character in 3D.': 'settings',
    "Your character's face.": 'settings',
    'Ore and herbs in the new zones.': 'layers',
    'Each character has its own route and pins.': 'now',
    'Damaged game files.': 'settings',
  },
} satisfies News
