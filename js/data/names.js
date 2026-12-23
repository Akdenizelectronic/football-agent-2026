/* Football Agent 2026 — Ülkelere Göre Geniş Ad & Soyad Havuzları */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});
  FA26.Data = FA26.Data || {};

  FA26.Data.NAMES = {
    TR: {
      first: [
        'Arda', 'Kerem', 'Kenan', 'Semih', 'Barış', 'Ferdi', 'Orkun', 'Hakan', 'İsmail', 'Yunus',
        'Emre', 'Mert', 'Uğurcan', 'Altay', 'Kaan', 'Samet', 'Eren', 'Yusuf', 'Berkan', 'Emirhan',
        'Can', 'Efe', 'Burak', 'Cenk', 'Oğuz', 'Melih', 'Taha', 'Onur', 'Deniz', 'Batuhan',
        'Dorukhan', 'Alperen', 'Yiğit', 'Mustafa', 'Furkan', 'Taylan', 'Salih', 'Serdar', 'Bora', 'Kıvanç',
        'Atakan', 'Göktuğ', 'Bartuğ', 'Metehan', 'Enes', 'Halil', 'İrfan', 'Çağlar', 'Ozan', 'Berkay'
      ],
      last: [
        'Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir',
        'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Şimşek',
        'Polat', 'Korkmaz', 'Çakır', 'Erdoğan', 'Aksoy', 'Güneş', 'Karahan', 'Bozkurt', 'Keskin', 'Ünal',
        'Turan', 'Acar', 'Taş', 'Bulut', 'Tekin', 'Güler', 'Aktürkoğlu', 'Kadıoğlu', 'Söyüncü', 'Kökçü',
        'Bayındır', 'Akgün', 'Yüksek', 'Kılıçsoy', 'Dursun', 'Topçu', 'Karaca', 'Sarı', 'Avcı', 'Kaplan'
      ]
    },
    EN: {
      first: [
        'Jude', 'Phil', 'Bukayo', 'Cole', 'Declan', 'Harry', 'Marcus', 'Trent', 'Jack', 'Mason',
        'Luke', 'Ollie', 'Morgan', 'Kobbie', 'Adam', 'Lewis', 'Callum', 'Harvey', 'Reece', 'Ben',
        'Liam', 'Noah', 'Oliver', 'George', 'Arthur', 'Ethan', 'Jamie', 'Kieran', 'Jordan', 'Aaron',
        'Dominic', 'Jarrod', 'Eberechi', 'Curtis', 'Conor', 'Ezri', 'Marc', 'Sam', 'Alfie', 'Toby'
      ],
      last: [
        'Walker', 'Stones', 'Rice', 'Foden', 'Palmer', 'Bellingham', 'Watkins', 'Bowen', 'Shaw', 'White',
        'Ward', 'Taylor', 'Davies', 'Evans', 'Wilson', 'Brown', 'Smith', 'Jones', 'Wright', 'Roberts',
        'Green', 'Hall', 'Wood', 'Clarke', 'Lewis', 'Scott', 'Cooper', 'King', 'Bennett', 'Hughes',
        'Edwards', 'Collins', 'Morris', 'Cook', 'Rogers', 'Morgan', 'Bell', 'Murphy', 'Bailey', 'Brooks'
      ]
    },
    ES: {
      first: [
        'Lamine', 'Pedri', 'Gavi', 'Rodri', 'Dani', 'Álvaro', 'Nico', 'Fermín', 'Pau', 'Mikel',
        'Alejandro', 'Marc', 'Ferran', 'Martín', 'Unai', 'Álex', 'Iñaki', 'Oihan', 'Carlos', 'Javier',
        'Diego', 'Sergio', 'Hugo', 'Raúl', 'Adrián', 'Pablo', 'Iker', 'Iván', 'Rubén', 'Gonzalo',
        'Mario', 'Víctor', 'Jorge', 'Yeremy', 'Bryan', 'Eric', 'David', 'Miguel', 'César', 'Óscar'
      ],
      last: [
        'García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín',
        'Jiménez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Alonso', 'Gutiérrez',
        'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Serrano', 'Blanco', 'Molina', 'Morales',
        'Ortega', 'Delgado', 'Castro', 'Ortiz', 'Rubio', 'Marín', 'Sanz', 'Iglesias', 'Medina', 'Cortés'
      ]
    },
    IT: {
      first: [
        'Nicolò', 'Alessandro', 'Federico', 'Lorenzo', 'Matteo', 'Davide', 'Gianluca', 'Riccardo', 'Sandro', 'Andrea',
        'Marco', 'Francesco', 'Giacomo', 'Samuele', 'Manuel', 'Pietro', 'Simone', 'Filippo', 'Tommaso', 'Luca',
        'Giorgio', 'Destiny', 'Raoul', 'Leonardo', 'Mattia', 'Edoardo', 'Gabriele', 'Niccolò', 'Alessio', 'Diego',
        'Fabio', 'Cristian', 'Roberto', 'Daniele', 'Emanuele', 'Claudio', 'Valerio', 'Stefano', 'Enrico', 'Michele'
      ],
      last: [
        'Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco',
        'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa', 'Giordano', 'Rizzo', 'Lombardi', 'Moretti',
        'Barbieri', 'Fontana', 'Santoro', 'Mariani', 'Rinaldi', 'Caruso', 'Ferrara', 'Galli', 'Martini', 'Leone',
        'Longo', 'Gentile', 'Martinelli', 'Vitale', 'Lombardo', 'Serra', 'Coppola', 'De Santis', 'Pellegrini', 'Bastoni'
      ]
    },
    DE: {
      first: [
        'Florian', 'Jamal', 'Joshua', 'Kai', 'Nico', 'Aleksandar', 'Maximilian', 'Julian', 'Leon', 'Leroy',
        'Serge', 'Benjamin', 'David', 'Jonathan', 'Robert', 'Pascal', 'Chris', 'Deniz', 'Tim', 'Lukas',
        'Felix', 'Jonas', 'Niklas', 'Tobias', 'Robin', 'Jan', 'Paul', 'Moritz', 'Philipp', 'Sebastian',
        'Kevin', 'Tom', 'Noah', 'Finn', 'Mats', 'Lennart', 'Patrick', 'Marco', 'Stefan', 'Simon'
      ],
      last: [
        'Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann',
        'Schäfer', 'Koch', 'Bauer', 'Richter', 'Klein', 'Wolf', 'Schröder', 'Neumann', 'Schwarz', 'Zimmermann',
        'Braun', 'Krüger', 'Hofmann', 'Hartmann', 'Lange', 'Schmitt', 'Werner', 'Schmitz', 'Krause', 'Meier',
        'Lehmann', 'Schmid', 'Schulze', 'Maier', 'Köhler', 'Herrmann', 'König', 'Walter', 'Mayer', 'Brandt'
      ]
    },
    FR: {
      first: [
        'Kylian', 'Eduardo', 'Aurélien', 'William', 'Bradley', 'Warren', 'Désiré', 'Michael', 'Theo', 'Jules',
        'Ibrahima', 'Dayot', 'Marcus', 'Ousmane', 'Randal', 'Lucas', 'Hugo', 'Théo', 'Antoine', 'Adrien',
        'Matteo', 'Youssouf', 'Khephren', 'Malo', 'Leny', 'Rayane', 'Enzo', 'Mathys', 'Clément', 'Baptiste',
        'Romain', 'Florian', 'Maxime', 'Quentin', 'Corentin', 'Sékou', 'Moussa', 'Amine', 'Nabil', 'Ismaël'
      ],
      last: [
        'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau',
        'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier',
        'Morel', 'Girard', 'André', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'François', 'Martinez', 'Legrand',
        'Diallo', 'Traoré', 'Camara', 'Konaté', 'Fofana', 'Toure', 'Mendy', 'Diop', 'Gueye', 'Kouyaté'
      ]
    },
    BR: {
      first: [
        'Vinícius', 'Rodrygo', 'Endrick', 'Estêvão', 'Savinho', 'Bruno', 'Lucas', 'Gabriel', 'Raphinha', 'Matheus',
        'João', 'Pedro', 'Vitor', 'Igor', 'Danilo', 'André', 'Douglas', 'Éder', 'Marquinhos', 'Murillo',
        'Caio', 'Felipe', 'Gustavo', 'Henrique', 'Kauã', 'Léo', 'Luiz', 'Marcos', 'Rafael', 'Thiago',
        'Yuri', 'Breno', 'Rayan', 'Renan', 'Guilherme', 'Arthur', 'Diego', 'Fábio', 'Luan', 'Eduardo'
      ],
      last: [
        'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira', 'Lima', 'Gomes',
        'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes', 'Soares', 'Fernandes', 'Vieira', 'Barbosa',
        'Rocha', 'Dias', 'Nascimento', 'Andrade', 'Moreira', 'Nunes', 'Marques', 'Machado', 'Mendes', 'Freitas',
        'Teixeira', 'Moura', 'Cavalcanti', 'Cardoso', 'Guimarães', 'Paquetá', 'Magalhães', 'Coutinho', 'Araújo', 'Tavares'
      ]
    },
    AR: {
      first: [
        'Julián', 'Lautaro', 'Enzo', 'Alexis', 'Alejandro', 'Thiago', 'Franco', 'Claudio', 'Valentín', 'Nicolás',
        'Cristian', 'Lisandro', 'Nahuel', 'Rodrigo', 'Exequiel', 'Giovani', 'Matías', 'Facundo', 'Lucas', 'Emiliano',
        'Gonzalo', 'Santiago', 'Tomás', 'Ignacio', 'Benjamín', 'Bautista', 'Joaquín', 'Agustín', 'Federico', 'Ramiro'
      ],
      last: [
        'Fernández', 'Álvarez', 'Martínez', 'Romero', 'Molina', 'González', 'Rodríguez', 'Gómez', 'López', 'Díaz',
        'Pérez', 'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Acosta', 'Medina', 'Herrera', 'Castro',
        'Suárez', 'Rojas', 'Ortiz', 'Vargas', 'Peralta', 'Correa', 'Bustos', 'Paredes', 'Almada', 'Echeverri'
      ]
    },
    PT: {
      first: [
        'Rafael', 'João', 'Vitinha', 'Bruno', 'Bernardo', 'Diogo', 'Gonçalo', 'Pedro', 'Nuno', 'António',
        'Rúben', 'Renato', 'Francisco', 'Rodrigo', 'Tiago', 'Miguel', 'André', 'Fábio', 'Tomás', 'Henrique',
        'Duarte', 'Afonso', 'Martim', 'Simão', 'Vasco', 'Mateus', 'Guilherme', 'Samuel', 'David', 'Eduardo'
      ],
      last: [
        'Silva', 'Santos', 'Ferreira', 'Pereira', 'Oliveira', 'Costa', 'Rodrigues', 'Martins', 'Jesus', 'Sousa',
        'Fernandes', 'Gonçalves', 'Gomes', 'Lopes', 'Marques', 'Alves', 'Almeida', 'Ribeiro', 'Pinto', 'Carvalho',
        'Teixeira', 'Moreira', 'Correia', 'Mendes', 'Nunes', 'Soares', 'Vieira', 'Monteiro', 'Cardoso', 'Neves'
      ]
    },
    NL: {
      first: [
        'Xavi', 'Tijjani', 'Ryan', 'Cody', 'Jurriën', 'Micky', 'Jeremie', 'Jorrel', 'Denzel', 'Frenkie',
        'Matthijs', 'Virgil', 'Nathan', 'Teun', 'Quinten', 'Brian', 'Joshua', 'Bart', 'Donyell', 'Sven',
        'Sem', 'Luuk', 'Wout', 'Jordi', 'Bram', 'Thijs', 'Daan', 'Milan', 'Ruben', 'Stijn'
      ],
      last: [
        'de Jong', 'van Dijk', 'de Vries', 'van den Berg', 'van der Ven', 'Bakker', 'Janssen', 'Visser', 'Smit', 'Meijer',
        'de Boer', 'Mulder', 'de Groot', 'Bos', 'Vos', 'Peters', 'Hendriks', 'van Leeuwen', 'Dekker', 'Brouwer',
        'de Wit', 'Dijkstra', 'Smits', 'de Graaf', 'van der Meer', 'Kok', 'Jacobs', 'Vermeulen', 'Koopman', 'Timber'
      ]
    },
    BE: {
      first: [
        'Jérémy', 'Loïs', 'Amadou', 'Charles', 'Johan', 'Arthur', 'Roméo', 'Zeno', 'Maxim', 'Arne',
        'Youri', 'Leandro', 'Timothy', 'Wout', 'Koen', 'Maarten', 'Dodi', 'Malick', 'Julien', 'Thibaut'
      ],
      last: [
        'Peeters', 'Janssens', 'Maes', 'Jacobs', 'Mertens', 'Willems', 'Claes', 'Goossens', 'Wouters', 'De Smet',
        'Vermeulen', 'Pauwels', 'Dubois', 'Lambert', 'Dupont', 'Bakayoko', 'Onana', 'Tielemans', 'Openda', 'Debast'
      ]
    },
    HR: {
      first: [
        'Joško', 'Luka', 'Mateo', 'Martin', 'Petar', 'Lovro', 'Josip', 'Mario', 'Andrej', 'Dominik',
        'Igor', 'Bruno', 'Borna', 'Marin', 'Nikola', 'Ivan', 'Ante', 'Marko', 'Filip', 'Dario'
      ],
      last: [
        'Horvat', 'Kovačević', 'Babić', 'Marić', 'Jurić', 'Novak', 'Kovačić', 'Knežević', 'Vuković', 'Marković',
        'Petrović', 'Tomić', 'Kovač', 'Pavlović', 'Božić', 'Sučić', 'Baturina', 'Pašalić', 'Šutalo', 'Gvardiol'
      ]
    },
    RS: {
      first: [
        'Dušan', 'Aleksandar', 'Sergej', 'Strahinja', 'Nikola', 'Lazar', 'Andrija', 'Veljko', 'Filip', 'Saša',
        'Marko', 'Stefan', 'Uroš', 'Miloš', 'Nemanja', 'Ivan', 'Đorđe', 'Luka', 'Mihajlo', 'Jovan'
      ],
      last: [
        'Jovanović', 'Petrović', 'Nikolić', 'Marković', 'Đorđević', 'Stojanović', 'Ilić', 'Stanković', 'Pavlović', 'Milošević',
        'Vlahović', 'Mitrović', 'Milenković', 'Živković', 'Samardžić', 'Tadić', 'Lukić', 'Kostić', 'Babić', 'Simić'
      ]
    },
    NO: {
      first: [
        'Erling', 'Martin', 'Antonio', 'Oscar', 'Alexander', 'Sander', 'Julian', 'Morten', 'Kristoffer', 'Andreas',
        'Tobias', 'Kasper', 'Henrik', 'Emil', 'Jonas', 'Magnus', 'Sverre', 'Håkon', 'Markus', 'Filip'
      ],
      last: [
        'Hansen', 'Johansen', 'Olsen', 'Larsen', 'Andersen', 'Pedersen', 'Nilsen', 'Kristiansen', 'Jensen', 'Karlsen',
        'Johnsen', 'Pettersen', 'Eriksen', 'Berg', 'Haugen', 'Hagen', 'Solberg', 'Sørloth', 'Berge', 'Nusa'
      ]
    },
    NG: {
      first: [
        'Victor', 'Ademola', 'Samuel', 'Alex', 'Wilfred', 'Calvin', 'Taiwo', 'Kelechi', 'Frank', 'Raphael',
        'Ola', 'Bright', 'Chidera', 'Nathan', 'Sadiq', 'Tolu', 'Fisayo', 'Emmanuel', 'Chuba', 'Ibrahim'
      ],
      last: [
        'Osimhen', 'Lookman', 'Chukwueze', 'Ndidi', 'Iwobi', 'Bassey', 'Awoniyi', 'Iheanacho', 'Onyeka', 'Aina',
        'Okoye', 'Okafor', 'Balogun', 'Eze', 'Adeyemi', 'Adebayo', 'Onyedika', 'Moffi', 'Boniface', 'Umar'
      ]
    },
    SN: {
      first: [
        'Sadio', 'Nicolas', 'Pape', 'Ismaïla', 'Iliman', 'Lamine', 'Habib', 'Boulaye', 'Krépin', 'Abdou',
        'Moussa', 'Kalidou', 'Édouard', 'Cheikh', 'Formose', 'Pathé', 'El Hadji', 'Assane', 'Mamadou', 'Ousseynou'
      ],
      last: [
        'Mané', 'Sarr', 'Diallo', 'Ndiaye', 'Camara', 'Gueye', 'Koulibaly', 'Mendy', 'Dia', 'Diatta',
        'Niakhaté', 'Ciss', 'Seck', 'Faye', 'Diop', 'Fall', 'Ba', 'Sy', 'Thiam', 'Touré'
      ]
    },
    MA: {
      first: [
        'Achraf', 'Brahim', 'Bilal', 'Sofyan', 'Azzedine', 'Youssef', 'Noussair', 'Nayef', 'Abde', 'Eliesse',
        'Ilias', 'Amine', 'Hakim', 'Ismael', 'Oussama', 'Soufiane', 'Chadi', 'Zakaria', 'Anass', 'Tarik'
      ],
      last: [
        'Hakimi', 'Amrabat', 'Ounahi', 'En-Nesyri', 'Mazraoui', 'Aguerd', 'Ziyech', 'Harit', 'Saibari', 'Rahimi',
        'El Khannouss', 'Ben Seghir', 'Akhomach', 'Ezzalzouli', 'Bounou', 'Dari', 'Riad', 'Aboukhlal', 'Bennacer', 'Cheddira'
      ]
    },
    UY: {
      first: [
        'Federico', 'Darwin', 'Ronald', 'Manuel', 'Rodrigo', 'José', 'Facundo', 'Maximiliano', 'Nahitan', 'Nicolás',
        'Mathías', 'Guillermo', 'Santiago', 'Agustín', 'Luciano', 'Cristian', 'Sebastián', 'Matías', 'Bruno', 'Brian'
      ],
      last: [
        'Valverde', 'Núñez', 'Araújo', 'Ugarte', 'Bentancur', 'Giménez', 'Pellistri', 'Olivera', 'Nández', 'De la Cruz',
        'Rodríguez', 'González', 'Martínez', 'Silva', 'Pereira', 'Suárez', 'Cabrera', 'Varela', 'Viña', 'Torres'
      ]
    },
    CO: {
      first: [
        'Luis', 'Jhon', 'Richard', 'Daniel', 'Yaser', 'Kevin', 'Jefferson', 'Davinson', 'Carlos', 'Jhonatan',
        'Juan', 'Mateo', 'Camilo', 'Rafael', 'Jorge', 'Miguel', 'Andrés', 'Santiago', 'Cristian', 'Óscar'
      ],
      last: [
        'Díaz', 'Durán', 'Ríos', 'Muñoz', 'Asprilla', 'Arias', 'Lerma', 'Sánchez', 'Cuesta', 'Lucumí',
        'Rodríguez', 'Gómez', 'Martínez', 'López', 'García', 'Hernández', 'Ramírez', 'Moreno', 'Vargas', 'Sinisterra'
      ]
    },
    JP: {
      first: [
        'Takefusa', 'Kaoru', 'Ritsu', 'Takumi', 'Wataru', 'Hidemasa', 'Ao', 'Ayase', 'Daizen', 'Kyogo',
        'Ko', 'Hiroki', 'Takehiro', 'Yukinari', 'Keito', 'Daichi', 'Reo', 'Yuito', 'Sota', 'Koki',
        'Shuto', 'Haruto', 'Ren', 'Yuta', 'Kento', 'Shinji', 'Makoto', 'Takashi', 'Ryota', 'Kazuo'
      ],
      last: [
        'Kubo', 'Mitoma', 'Doan', 'Minamino', 'Endo', 'Morita', 'Tanaka', 'Ueda', 'Maeda', 'Furuhashi',
        'Itakura', 'Ito', 'Tomiyasu', 'Sugawara', 'Suzuki', 'Nakamura', 'Kamada', 'Hatate', 'Sato', 'Takahashi',
        'Watanabe', 'Yamamoto', 'Kobayashi', 'Yoshida', 'Sasaki', 'Yamaguchi', 'Matsumoto', 'Inoue', 'Shimizu', 'Hayashi'
      ]
    },
    KR: {
      first: [
        'Heung-Min', 'Kang-In', 'Min-Jae', 'Hee-Chan', 'Jae-Sung', 'In-Beom', 'Gue-Sung', 'Hyun-Gyu', 'Jun-Ho', 'Seung-Ho',
        'Young-Woo', 'Tae-Seok', 'Ji-Soo', 'Min-Hyeok', 'Dong-Gyeong', 'Jin-Su', 'Hyun-Woo', 'Won-Sang', 'Han-Beom', 'Ji-Sung',
        'Seong-Min', 'Do-Hyun', 'Tae-Hwan', 'Jin-Woo', 'Kyung-Won', 'Sang-Ho', 'Woo-Yeong', 'Hyun-Seok', 'Ju-Sung', 'Min-Kyu'
      ],
      last: [
        'Son', 'Lee', 'Kim', 'Hwang', 'Park', 'Cho', 'Oh', 'Bae', 'Paik', 'Seol',
        'Jung', 'Kang', 'Yoon', 'Jang', 'Lim', 'Han', 'Shin', 'Seo', 'Kwon', 'Song',
        'Choe', 'Yoo', 'Ahn', 'Hong', 'Joo', 'Eom', 'Koo', 'Ryu', 'Moon', 'Nam'
      ]
    },
    US: {
      first: [
        'Christian', 'Weston', 'Tyler', 'Gio', 'Folarin', 'Antonee', 'Sergiño', 'Yunus', 'Johnny', 'Malik',
        'Ricardo', 'Brenden', 'Chris', 'Joe', 'Tanner', 'Caleb', 'Paxten', 'Josh', 'Aidan', 'Diego'
      ],
      last: [
        'Pulisic', 'McKennie', 'Adams', 'Reyna', 'Balogun', 'Robinson', 'Dest', 'Musah', 'Cardoso', 'Tillman',
        'Pepi', 'Aaronson', 'Richards', 'Scally', 'Tessmann', 'Wiley', 'Sargent', 'Morris', 'Turner', 'Luna'
      ]
    }
  };
})(window);
