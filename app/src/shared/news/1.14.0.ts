// What's new of 1.14.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Le butin des boss.** Cliquez sur un boss sur la carte d’un donjon ou d’un raid, et un panneau montre son butin, ses propres objets d’abord, avec la probabilité quand elle est connue. Dans les raids dont les boss ne sont pas sur la carte, comme le Cœur du Magma, cliquez sur leur nom. La recherche trouve aussi le butin des boss. Celui des boss des profondeurs des Saisons et de certains boss du Sommet d’Hyjal n’est pas encore connu.
- **Les objets que vous voulez des donjons.** Le + à côté d’un objet dans ce panneau l’ajoute à votre Liste de courses, dans le nouveau groupe Dans les donjons, avec son boss et son donjon. Un clic sur le boss y ouvre le donjon. Ce que vous avez déjà passe dans Déjà là.
- **Des boucles de récolte.** Dans Filtres > Ressources, ouvrez la flèche à côté de Gisements ou d’Herbes : au bas de la liste, choisissez 5, 10 ou 15 minutes et cliquez sur Créer la boucle. Twinmap trace une boucle qui passe par les types cochés, dans la zone au milieu de la carte. Vous la suivez comme n’importe quel itinéraire, en jeu aussi, et elle recommence jusqu’à ce que vous cliquiez sur Effacer. Elle passe là où il peut y avoir des gisements et des herbes, pas là où il y en a en ce moment.
- **Les objets que vous n’avez jamais eus.** Leur infobulle ne disait guère plus que leur nom. Elle montre désormais les dégâts, l’armure, les caractéristiques et le niveau requis, calculés à partir des fichiers de votre jeu. Quand le jeu est ouvert, l’addon lui demande sa propre infobulle, qui prend leur place. Personne n’a encore essayé cette dernière partie dans le vrai jeu : si quelque chose vous semble faux, dites-le-nous avec Avis.
- **Masquez la ligne de votre guide.** Filtres > Vous contient désormais Ligne du guide. Décochez-la, et la ligne bleue vers les étapes de votre guide disparaît de la carte. Les étapes numérotées restent.

### Changed

- **Les filtres de l’image du jeu.** Les filtres qui accentuent l’image, comme les filtres de jeu NVIDIA et ReShade, peuvent empêcher Twinmap de lire la bande de l’addon. Dans ce cas, l’addon ajoute désormais à côté une ligne grise fixe, 2 pixels en tout au lieu de 1, et vous le dit une fois. Vous pouvez la retirer en jeu, dans Options > AddOns > Twinmap Forever > Bande. Sous Windows seulement, et essayé uniquement sur des images simulées pour l’instant : si la connexion ne revient pas, désactivez le filtre et dites-le-nous avec Avis.
- **Les Hôtels des ventes chinois.** Une analyse interrompue avant la fin était perdue. Les prix qu’elle a lus comptent désormais, et l’Hôtel des ventes montre quand chacun a été lu.
- **Supprimer un repère.** Laissez le pointeur sur un repère : il vous dit qu’un clic permet de le renommer ou de le supprimer. Le bouton droit ouvre aussi son étiquette.
- **Vos espaces de travail sont mieux protégés.** Supprimer ou réinitialiser un espace de travail, ou rétablir ceux par défaut, vous demande d’abord confirmation dans une fenêtre qui dit ce qui sera perdu.
- **Votre flèche dans les donjons.** Twinmap trouve plus souvent votre position dans les petites salles, où les points de votre groupe couvrent la moitié de ce que montre la minicarte, comme les cabanes du Monastère écarlate et les bâtiments de Stratholme.
- **Pêche et maîtres.** Les joueurs qui partagent leurs données ont trouvé 20 bancs de poissons de plus, dont 18 dans les Rives Claires. Le panneau de Valgar Highforge, maître des paladins à Forgefer, n’est plus vide.
- **Quand la connexion est perdue.** Twinmap vous le dit quand le coin supérieur gauche de la fenêtre du jeu, là où commence la bande de l’addon, est hors de vos écrans, et ce qu’il faut faire. Sous Linux, le journal que vous pouvez envoyer avec Avis dit désormais ce que Twinmap voit du jeu.

### Fixed

- **La carte revient à votre personnage.** Avec une étiquette, Filtres ou un autre menu ouvert sur la carte, elle ne revenait jamais. Elle revient désormais quand même, et ils restent ouverts.
- **Les panneaux des autres addons.** Si un autre programme tenait un fichier du jeu ouvert juste au démarrage de Twinmap, ils restaient sur « En attente de » jusqu’à ce que vous rouvriez Twinmap. Ce n’est plus le cas.`,
    deDE: `### New

- **Die Beute der Bosse.** Klickt auf der Karte eines Dungeons oder Schlachtzugs auf einen Boss, und ein Panel zeigt seine Beute, die eigenen Gegenstände zuerst, mit der Dropchance, wo sie bekannt ist. In Schlachtzügen, deren Bosse nicht auf der Karte stehen, etwa im Geschmolzenen Kern, klickt auf ihre Namen. Auch die Suche findet die Beute der Bosse. Für die Bosse der Tiefengrabhügel und einige des Hyjalgipfels ist noch keine Beute bekannt.
- **Gegenstände, die Ihr aus Dungeons wollt.** Das + neben einem Gegenstand in diesem Panel setzt ihn auf Eure Einkaufsliste, in die neue Gruppe „Aus Dungeons“, mit seinem Boss und seinem Dungeon. Ein Klick auf den Boss öffnet dort den Dungeon. Was Ihr schon habt, wandert zu „Vorhanden“.
- **Rundwege zum Sammeln.** Öffnet unter Filter > Rohstoffe den Pfeil neben „Erze“ oder „Kräuter“: Wählt am Ende der Liste 5, 10 oder 15 Minuten und klickt auf „Rundweg erstellen“. Twinmap zeichnet einen Rundweg durch die angehakten Arten, in der Zone in der Mitte der Karte. Ihr folgt ihm wie jeder Route, auch im Spiel, und er beginnt immer wieder von vorn, bis Ihr auf „Leeren“ klickt. Er führt dorthin, wo Erze und Kräuter vorkommen können, nicht dorthin, wo gerade welche sind.
- **Gegenstände, die Ihr nie hattet.** Ihr Tooltip sagte kaum mehr als den Namen. Jetzt zeigt er Schaden, Rüstung, Werte und die benötigte Stufe, berechnet aus den Dateien Eures Spiels. Ist das Spiel offen, fragt das Addon es nach seinem eigenen Tooltip, der dann an ihre Stelle tritt. Diesen letzten Teil hat noch niemand im echten Spiel ausprobiert: Wenn etwas falsch aussieht, sagt es uns über „Feedback“.
- **Die Linie Eures Guides ausblenden.** Unter Filter > Ihr gibt es jetzt „Linie des Guides“. Nehmt den Haken weg, und die blaue Linie zu den Schritten Eures Guides verschwindet von der Karte. Die nummerierten Schritte bleiben.

### Changed

- **Filter auf dem Spielbild.** Filter, die das Bild schärfen, etwa NVIDIA-Spielfilter und ReShade, können Twinmap daran hindern, den Streifen des Addons zu lesen. In diesem Fall fügt das Addon jetzt daneben eine ruhende graue Linie hinzu, insgesamt 2 Pixel statt 1, und sagt es Euch einmal. Entfernen könnt Ihr sie im Spiel unter Optionen > Addons > Twinmap Forever > Streifen. Nur unter Windows, und bisher nur an simulierten Bildern ausprobiert: Besteht weiterhin keine Verbindung, schaltet den Filter aus und sagt es uns über „Feedback“.
- **Chinesische Auktionshäuser.** Ein vor dem Ende abgebrochener Scan ging verloren. Jetzt zählen die Preise, die er gelesen hat, und das Auktionshaus zeigt, wann jeder davon gelesen wurde.
- **Eine Markierung entfernen.** Lasst den Mauszeiger auf einer Markierung ruhen, und sie sagt Euch, dass Ihr sie mit einem Klick umbenennen oder entfernen könnt. Auch die rechte Maustaste öffnet ihr Schild.
- **Eure Arbeitsbereiche sind sicherer.** Wenn Ihr einen Arbeitsbereich löscht oder zurücksetzt oder die Standard-Arbeitsbereiche wiederherstellt, fragt Twinmap zuerst in einem Fenster nach, das sagt, was verloren geht.
- **Euer Pfeil in Dungeons.** Twinmap findet Euren Standort öfter in kleinen Räumen, in denen die Punkte Eurer Gruppe die Hälfte dessen verdecken, was die Minikarte zeigt, etwa in den Hütten des Scharlachroten Klosters und den Gebäuden von Stratholme.
- **Angeln und Lehrer.** Spieler, die Daten teilen, haben 20 weitere Fischschwärme gefunden, 18 davon in der Zone Flusslande. Das Panel von Valgar Highforge, Paladinlehrer in Eisenschmiede, ist nicht mehr leer.
- **Wenn die Verbindung weg ist.** Twinmap sagt es Euch, wenn die linke obere Ecke des Spielfensters, in der der Streifen des Addons beginnt, außerhalb Eurer Bildschirme liegt, und was Ihr tun könnt. Unter Linux sagt das Protokoll, das Ihr mit „Feedback“ senden könnt, jetzt auch, was Twinmap vom Spiel sieht.

### Fixed

- **Die Karte kehrt zu Eurem Charakter zurück.** Waren ein Schild, „Filter“ oder ein anderes Menü auf der Karte offen, tat sie es nie. Jetzt kehrt sie trotzdem zurück, und sie bleiben offen.
- **Panels anderer Addons.** Hielt ein anderes Programm genau beim Start von Twinmap eine Datei des Spiels offen, blieben sie bei „Warten auf“ stehen, bis Ihr Twinmap neu geöffnet habt. Das passiert nicht mehr.`,
    esES: `### New

- **El botín de los jefes.** Haz clic en un jefe en el mapa de una mazmorra o de una banda, y un panel muestra lo que suelta, primero sus propios objetos, con la probabilidad donde se conoce. En las bandas cuyos jefes no están en el mapa, como Núcleo de Magma, haz clic en su nombre. La búsqueda también encuentra lo que sueltan los jefes. Aún no se conoce el botín de los jefes de las Cavernas del Túmulo ni el de algunos de Cima Hyjal.
- **Objetos que quieres de las mazmorras.** El + junto a un objeto en ese panel lo añade a tu Lista de la compra, en el nuevo grupo De las mazmorras, con su jefe y su mazmorra. Un clic en el jefe abre allí la mazmorra. Lo que ya tienes pasa a Ya lo tienes.
- **Circuitos de recolección.** En Filtros > Recursos, abre la flecha junto a Minerales o Hierbas: al final de la lista, elige 5, 10 o 15 minutos y haz clic en Crear el circuito. Twinmap traza un circuito por los tipos que has marcado, en la zona del centro del mapa. Lo sigues como cualquier ruta, también en el juego, y vuelve a empezar hasta que pulses Borrar. Pasa por donde puede haber minerales y hierbas, no por donde los hay ahora mismo.
- **Objetos que nunca has tenido.** Su mensaje de ayuda decía poco más que el nombre. Ahora muestra el daño, la armadura, las estadísticas y el nivel necesario, calculados a partir de los archivos de tu juego. Con el juego abierto, el addon le pide su propio mensaje de ayuda, que ocupa su lugar. Nadie ha probado todavía esta última parte en el juego de verdad: si algo te parece mal, dínoslo con Comentarios.
- **Oculta la línea de tu guía.** Filtros > Tú tiene ahora Línea de la guía. Desmárcala y la línea azul hacia los pasos de tu guía desaparece del mapa. Los pasos numerados se quedan.

### Changed

- **Filtros en la imagen del juego.** Los filtros que enfocan la imagen, como los filtros de juego de NVIDIA y ReShade, pueden impedir que Twinmap lea la franja del addon. Cuando ocurre, el addon añade ahora al lado una línea gris fija, 2 píxeles en total en lugar de 1, y te lo dice una vez. Puedes quitarla en el juego, en Opciones > Addons > Twinmap Forever > Franja. Solo en Windows, y por ahora probado únicamente con imágenes simuladas: si sigue sin haber conexión, desactiva el filtro y dínoslo con Comentarios.
- **Casas de subastas chinas.** Un escaneo interrumpido antes de terminar se perdía. Ahora cuentan los precios que ha leído, y la casa de subastas muestra cuándo se leyó cada uno.
- **Quitar un marcador.** Deja el puntero sobre un marcador y te dirá que con un clic puedes cambiarle el nombre o quitarlo. El botón derecho también abre su etiqueta.
- **Tus espacios de trabajo, más seguros.** Eliminar o restablecer un espacio de trabajo, o restaurar los predeterminados, pide antes confirmación en una ventana que dice lo que se pierde.
- **Tu flecha en las mazmorras.** Twinmap encuentra tu posición más a menudo en salas pequeñas, donde los puntos de tu grupo tapan la mitad de lo que muestra el minimapa, como las cabañas del Monasterio Escarlata y los edificios de Stratholme.
- **Pesca e instructores.** Los jugadores que comparten datos han encontrado 20 bancos de peces más, 18 de ellos en Clarofluvial. El panel de Valgar Highforge, instructor de paladines en Forjaz, ya no está vacío.
- **Cuando se pierde la conexión.** Twinmap te avisa cuando la esquina superior izquierda de la ventana del juego, donde empieza la franja del addon, está fuera de tus pantallas, y te dice qué hacer. En Linux, el registro que puedes enviar con Comentarios dice ahora lo que Twinmap ve del juego.

### Fixed

- **El mapa vuelve a tu personaje.** Con una etiqueta, Filtros u otro menú abierto en el mapa, no volvía nunca. Ahora vuelve igualmente, y siguen abiertos.
- **Paneles de otros addons.** Si otro programa tenía abierto un archivo del juego justo cuando arrancaba Twinmap, se quedaban en «Esperando a» hasta que volvías a abrir Twinmap. Ya no ocurre.`,
    esMX: `### New

- **El botín de los jefes.** Haz clic en un jefe en el mapa de un calabozo o de una banda, y un panel muestra lo que suelta, primero sus propios objetos, con la probabilidad cuando se conoce. En las bandas cuyos jefes no están en el mapa, como Núcleo de Magma, haz clic en su nombre. La búsqueda también encuentra lo que sueltan los jefes. Todavía no se conoce el botín de los jefes de Las Cavernas del Túmulo ni el de algunos de La Cima Hyjal.
- **Objetos que quieres de los calabozos.** El + junto a un objeto en ese panel lo agrega a tu Lista de compras, en el nuevo grupo De los calabozos, con su jefe y su calabozo. Un clic en el jefe abre ahí el calabozo. Lo que ya tienes pasa a Ya lo tienes.
- **Circuitos de recolección.** En Filtros > Recursos, abre la flecha junto a Minerales o Hierbas: al final de la lista, elige 5, 10 o 15 minutos y haz clic en Crear el circuito. Twinmap traza un circuito por los tipos que marcaste, en la zona del centro del mapa. Lo sigues como cualquier ruta, también en el juego, y vuelve a empezar hasta que presiones Borrar. Pasa por donde puede haber minerales y hierbas, no por donde los hay en este momento.
- **Objetos que nunca tuviste.** Su descripción emergente decía poco más que el nombre. Ahora muestra el daño, la armadura, las estadísticas y el nivel necesario, calculados a partir de los archivos de tu juego. Con el juego abierto, el addon le pide su propia descripción emergente, que ocupa su lugar. Todavía nadie probó esta última parte en el juego real: si algo se ve mal, avísanos con Comentarios.
- **Oculta la línea de tu guía.** Filtros > Tú ahora tiene Línea de la guía. Desmárcala y la línea azul hacia los pasos de tu guía desaparece del mapa. Los pasos numerados se quedan.

### Changed

- **Filtros en la imagen del juego.** Los filtros que enfocan la imagen, como los filtros de juego de NVIDIA y ReShade, pueden impedir que Twinmap lea la franja del addon. Cuando pasa, el addon ahora agrega al lado una línea gris fija, 2 píxeles en total en lugar de 1, y te lo dice una vez. Puedes quitarla en el juego, en Opciones > AddOns > Twinmap Forever > Franja. Solo en Windows, y por ahora probado únicamente con imágenes simuladas: si sigue sin conectarse, desactiva el filtro y avísanos con Comentarios.
- **Casas de subastas chinas.** Un escaneo interrumpido antes de terminar se perdía. Ahora cuentan los precios que alcanzó a leer, y la casa de subastas muestra cuándo se leyó cada uno.
- **Quitar un marcador.** Deja el puntero sobre un marcador y te dirá que con un clic puedes cambiarle el nombre o quitarlo. El botón derecho también abre su etiqueta.
- **Tus espacios de trabajo, más seguros.** Eliminar o restablecer un espacio de trabajo, o restaurar los predeterminados, ahora pide confirmación en una ventana que dice lo que se pierde.
- **Tu flecha en los calabozos.** Twinmap encuentra tu posición más seguido en salas pequeñas, donde los puntos de tu grupo cubren la mitad de lo que muestra el minimapa, como las cabañas del Monasterio Escarlata y los edificios de Stratholme.
- **Pesca e instructores.** Los jugadores que comparten datos encontraron 20 bancos de peces más, 18 de ellos en Claros del Río. El panel de Valgar Highforge, instructor de paladines en Forjaz, ya no está vacío.
- **Cuando se pierde la conexión.** Twinmap te avisa cuando la esquina superior izquierda de la ventana del juego, donde empieza la franja del addon, está fuera de tus pantallas, y te dice qué hacer. En Linux, el registro que puedes enviar con Comentarios ahora dice lo que Twinmap ve del juego.

### Fixed

- **El mapa regresa a tu personaje.** Con una etiqueta, Filtros u otro menú abierto en el mapa, no regresaba nunca. Ahora regresa de todos modos, y siguen abiertos.
- **Paneles de otros addons.** Si otro programa tenía abierto un archivo del juego justo cuando iniciaba Twinmap, se quedaban en «Esperando a» hasta que volvías a abrir Twinmap. Ya no pasa.`,
    ruRU: `### New

- **Добыча боссов.** Щелкните босса на карте подземелья или рейда, и панель покажет, что с него падает: сначала его собственные предметы, с шансом там, где он известен. В рейдах, где боссов нет на карте, например в Огненных Недрах, щелкните их имя. Поиск тоже находит добычу боссов. Добыча боссов Обители и некоторых боссов Вершины Хиджала пока неизвестна.
- **Предметы, которые вам нужны из подземелий.** Знак + рядом с предметом на этой панели добавляет его в «Список покупок», в новую группу «Из подземелий», с его боссом и подземельем. Щелчок по боссу открывает там карту подземелья. То, что у вас уже есть, переходит в «Уже есть».
- **Круги для сбора.** В «Фильтрах», в разделе «Ресурсы», откройте стрелку рядом с «Руда» или «Травы»: внизу списка выберите 5, 10 или 15 минут и нажмите «Проложить круг». Twinmap проложит круг через отмеченные виды в зоне, которая в центре карты. Вы следуете ему как любому маршруту, в игре тоже, и он начинается заново, пока вы не нажмете «Очистить». Он проходит там, где руда и травы могут быть, а не там, где они есть прямо сейчас.
- **Предметы, которых у вас не было.** Их подсказка говорила немногим больше названия. Теперь в ней есть урон, броня, характеристики и нужный уровень, рассчитанные по файлам вашей игры. Если игра открыта, аддон запрашивает у нее ее собственную подсказку, и та занимает их место. Эту последнюю часть в настоящей игре еще никто не проверял: если что-то выглядит неверно, напишите нам через «Отзыв».
- **Линию гайда можно убрать.** В «Фильтрах», в разделе «Вы», появилась «Линия гайда». Снимите отметку, и синяя линия к шагам вашего гайда исчезнет с карты. Пронумерованные шаги останутся.

### Changed

- **Фильтры изображения игры.** Фильтры, повышающие резкость, например игровые фильтры NVIDIA и ReShade, могут мешать Twinmap читать полосу аддона. В таком случае аддон теперь добавляет рядом неподвижную серую линию, всего 2 пикселя вместо 1, и один раз сообщает вам об этом. Убрать ее можно в игре: Параметры > Модификации > Twinmap Forever > Полоса. Только в Windows, и пока это проверено лишь на смоделированных изображениях: если связи по-прежнему нет, отключите фильтр и напишите нам через «Отзыв».
- **Китайские аукционные дома.** Сканирование, прерванное до конца, пропадало. Теперь прочитанные им цены учитываются, а аукцион показывает, когда прочитана каждая из них.
- **Как удалить метку.** Наведите курсор на метку, и она подскажет, что щелчком ее можно переименовать или удалить. Правая кнопка тоже открывает ее подпись.
- **Рабочие области под защитой.** Перед удалением или сбросом рабочей области и перед восстановлением областей по умолчанию Twinmap спрашивает вас в окне, где сказано, что будет потеряно.
- **Ваша стрелка в подземельях.** Twinmap чаще находит ваше место в маленьких помещениях, где точки вашей группы закрывают половину того, что показывает миникарта: например, в хижинах Монастыря Алого ордена и в зданиях Стратхольма.
- **Рыбная ловля и учителя.** Игроки, которые делятся данными, нашли еще 20 косяков рыбы, 18 из них в зоне Лесоречье. Панель Valgar Highforge, учителя паладинов в Стальгорне, больше не пустая.
- **Когда связь потеряна.** Twinmap говорит, если левый верхний угол окна игры, где начинается полоса аддона, находится за пределами ваших экранов, и что с этим делать. В Linux журнал, который можно отправить через «Отзыв», теперь говорит, что Twinmap видит от игры.

### Fixed

- **Карта возвращается к вашему персонажу.** Если на карте была открыта подпись, «Фильтры» или другое меню, она не возвращалась никогда. Теперь она возвращается все равно, а они остаются открытыми.
- **Панели других аддонов.** Если другая программа держала файл игры открытым в момент запуска Twinmap, они оставались на «Ожидание данных от», пока вы не открывали Twinmap заново. Больше такого нет.`,
    koKR: `### New

- **우두머리의 전리품.** 던전이나 공격대 지도에서 우두머리를 클릭하면 떨어뜨리는 아이템이 패널에 표시됩니다. 그 우두머리만의 아이템이 먼저 나오고, 획득 확률은 알려진 경우에 표시됩니다. 화산 심장부처럼 우두머리가 지도에 없는 공격대에서는 이름을 클릭하십시오. 검색에서도 우두머리의 전리품을 찾을 수 있습니다. 지하굴의 우두머리와 하이잘 정상의 일부 우두머리는 전리품이 아직 알려지지 않았습니다.
- **던전에서 얻고 싶은 아이템.** 그 패널에서 아이템 옆의 +를 누르면 구매 목록의 새 그룹인 던전에서에 우두머리와 던전 이름이 함께 추가됩니다. 우두머리를 클릭하면 그 위치에서 던전 지도가 열립니다. 이미 가지고 있는 것은 준비됨으로 옮겨집니다.
- **채집 순환 경로.** 필터 > 채집에서 광물이나 약초 옆의 화살표를 여십시오. 목록 맨 아래에서 5분, 10분, 15분 중 하나를 고르고 순환 경로 만들기를 누르면, 지도 가운데에 있는 지역에서 선택한 종류를 지나는 순환 경로를 그립니다. 다른 경로처럼 게임에서도 따라갈 수 있고, 초기화를 누를 때까지 처음부터 다시 시작합니다. 광물과 약초가 나타날 수 있는 곳을 지나며, 지금 있는 곳을 뜻하지는 않습니다.
- **가져 본 적 없는 아이템.** 툴팁에 이름 말고는 정보가 거의 없었습니다. 이제 게임 파일로 계산한 공격력, 방어도, 능력치, 요구 레벨이 표시됩니다. 게임이 켜져 있으면 애드온이 게임의 툴팁을 요청하고, 그 툴팁이 대신 표시됩니다. 이 마지막 부분은 실제 게임에서 아직 아무도 시험해 보지 못했습니다. 이상한 점이 있으면 의견 보내기로 알려 주십시오.
- **가이드 선 끄기.** 필터 > 캐릭터에 가이드 선이 생겼습니다. 선택을 해제하면 가이드의 단계로 이어지는 파란 선이 지도에서 사라집니다. 번호가 붙은 단계는 그대로 남습니다.

### Changed

- **게임 화면에 적용된 필터.** NVIDIA 게임 필터나 ReShade처럼 화면을 선명하게 하는 필터 때문에 Twinmap이 애드온의 띠를 읽지 못할 수 있습니다. 이런 경우 이제 애드온이 띠 옆에 움직이지 않는 회색 선을 추가해 1픽셀이 아니라 모두 2픽셀이 되며, 이를 한 번 알려 줍니다. 게임의 설정 > 애드온 > Twinmap Forever > 띠에서 없앨 수 있습니다. Windows에서만 작동하며, 아직 가상 화면으로만 시험했습니다. 그래도 연결되지 않으면 필터를 끄고 의견 보내기로 알려 주십시오.
- **중국 경매장.** 끝나기 전에 중단된 스캔은 버려졌습니다. 이제 그때까지 읽은 가격도 반영되며, 경매장에서 각 가격을 언제 읽었는지 볼 수 있습니다.
- **핀 삭제.** 핀 위에 마우스를 올리면 클릭해서 이름을 바꾸거나 삭제할 수 있다고 알려 줍니다. 오른쪽 버튼으로도 이름표를 열 수 있습니다.
- **더 안전해진 작업 공간.** 작업 공간을 삭제하거나 초기화할 때, 또는 기본 작업 공간을 복원할 때 무엇이 사라지는지 알려 주는 창에서 먼저 확인합니다.
- **던전에서의 화살표.** 붉은십자군 수도원의 오두막이나 스트라솔름의 건물처럼, 파티원의 점이 미니맵에 보이는 부분의 절반을 가리는 작은 방에서도 위치를 더 자주 찾습니다.
- **낚시와 상급자.** 데이터를 공유하는 플레이어들이 물고기 떼를 20곳 더 찾았고, 그중 18곳이 강물터에 있습니다. 아이언포지의 성기사 상급자 Valgar Highforge의 패널이 더 이상 비어 있지 않습니다.
- **연결이 끊겼을 때.** 애드온의 띠가 시작되는 게임 창의 왼쪽 위 모서리가 화면 밖에 있으면 Twinmap이 그 사실과 해결 방법을 알려 줍니다. Linux에서는 의견 보내기로 보낼 수 있는 기록에 Twinmap이 게임에서 무엇을 보는지도 들어갑니다.

### Fixed

- **캐릭터로 돌아가는 지도.** 지도에 이름표나 필터 또는 다른 메뉴가 열려 있으면 지도가 돌아가지 않았습니다. 이제 열린 채로 두어도 지도가 돌아갑니다.
- **다른 애드온의 패널.** Twinmap이 시작되는 순간 다른 프로그램이 게임 파일을 열고 있으면, Twinmap을 다시 열 때까지 패널이 "대기 중"에 머물렀습니다. 이제 그런 일이 없습니다.`,
    zhCN: `### New

- **首领的掉落。**在地下城或团队副本的地图上点击一个首领，面板会列出它的掉落，先显示它独有的物品，已知几率时也会显示。有些团队副本的首领不在地图上，例如熔火之心，点击它们的名字即可。搜索也能找到首领的掉落。深穴的首领和海加尔峰的部分首领目前还没有已知的掉落。
- **你想从地下城获得的物品。**点击该面板中物品旁的+，它就会加入“购物清单”的新分组“来自地下城”，并注明首领和地下城。点击首领会在那里打开地下城地图。你已经拥有的会移到“已备齐”。
- **采集环形路线。**在“筛选”>“采集”中，打开“矿脉”或“草药”旁的箭头：在列表底部选择5、10或15分钟，然后点击“生成环形路线”。Twinmap会在地图中央所在的区域，画出一条经过你勾选种类的环形路线。你可以像其他路线一样跟着它走，在游戏中也可以，它会不断重新开始，直到你点击“清除”。它经过的是矿脉和草药可能出现的地方，而不是现在就有的地方。
- **你从未拥有过的物品。**它们的提示以前几乎只有名称。现在会显示伤害、护甲、属性和需要的等级，都是根据你自己的游戏文件计算的。游戏开启时，插件会向游戏索取它自己的提示，并用它来代替。最后这一部分还没有人在真正的游戏中试过：如果有什么不对，请通过“反馈”告诉我们。
- **关闭指南的连线。**“筛选”>“角色”中新增了“指南连线”。取消勾选后，通往指南各步骤的蓝线就会从地图上消失。带编号的步骤仍会保留。

### Changed

- **作用于游戏画面的滤镜。**锐化画面的滤镜，例如NVIDIA游戏滤镜和ReShade，可能使Twinmap无法读取插件的信号条。遇到这种情况，插件现在会在旁边添加一条静止的灰线，由1像素变为总共2像素，并提醒你一次。你可以在游戏的设置选项 > 插件 > Twinmap Forever > 信号条中去掉它。仅限Windows，而且目前只在模拟画面上试过：如果仍然没有连接，请关闭滤镜，并通过“反馈”告诉我们。
- **中国的拍卖行。**以前，没有完成就中断的扫描会被丢弃。现在它已读取的价格也会计入，拍卖行会显示每个价格的读取时间。
- **移除标记。**把鼠标停在标记上，它会告诉你点击即可重命名或移除。点击右键也能打开它的标签。
- **你的工作区更安全了。**删除或重置工作区，或者恢复默认工作区时，会先弹出窗口询问，并说明会丢失什么。
- **你在地下城中的箭头。**在小房间里，队友的圆点会遮住小地图所显示内容的一半，例如血色修道院的小屋和斯坦索姆的建筑，Twinmap现在能更常找到你的位置。
- **钓鱼和训练师。**分享数据的玩家又发现了20个鱼群，其中18个在河林。铁炉堡的圣骑士训练师Valgar Highforge的面板不再是空的。
- **连接断开时。**插件的信号条从游戏窗口的左上角开始，如果这个角在屏幕之外，Twinmap会告诉你，并说明该怎么做。在Linux上，可以随“反馈”发送的日志现在会说明Twinmap看到的游戏画面。

### Fixed

- **地图会回到你的角色。**以前，只要地图上打开着标签、“筛选”或其他菜单，地图就不会回去。现在它照样会回去，它们也会保持打开。
- **其他插件的面板。**如果Twinmap启动时恰好有其他程序占用了游戏的某个文件，这些面板会一直停在“正在等待”，直到你重新打开Twinmap。现在不会了。`,
  },
  go: {
    'Items you want from dungeons.': 'items',
    'Gathering loops.': 'layers',
    'Turn off the line of your guide.': 'layers',
    'Chinese auction houses.': 'ah',
    'The map goes back to your character.': 'settings',
  },
} satisfies News
