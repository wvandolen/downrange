// Who was on board. Written by hand and checked, name by name, against the astronaut database of Stavnichuk and Corlett (to 2019) and against the agencies' own announcements after that.
/** One line per launch: number in the log | name of the flight | people. A country follows a colon when it is not the usual one for that ship. + research cosmonaut, ^ payload specialist, * visitor, = any other job. */
const LIST = `
vostok-1|Vostok 1|Yuri Gagarin
1961 TAU|Vostok 2|Gherman Titov
friendship-7|Mercury Friendship 7|John Glenn
1962 TAU|Mercury Aurora 7|Scott Carpenter
1962 A MU|Vostok 3|Andriyan Nikolayev
1962 A NU|Vostok 4|Pavel Popovich
1962 B DEL|Mercury Sigma 7|Wally Schirra
1963-015|Mercury Faith 7|Gordon Cooper
1963-020|Vostok 5|Valery Bykovsky
1963-023|Vostok 6|Valentina Tereshkova
1964-065|Voskhod 1|Vladimir Komarov, Konstantin Feoktistov=Engineer, Boris Yegorov=Doctor
1965-022|Voskhod 2|Pavel Belyayev, Alexei Leonov=Pilot
gemini-3|Gemini 3|Gus Grissom, John Young
1965-043|Gemini 4|James McDivitt, Ed White
1965-068|Gemini 5|Gordon Cooper, Pete Conrad
1965-100|Gemini 7|Frank Borman, Jim Lovell
1965-104|Gemini 6A|Wally Schirra, Tom Stafford
1966-020|Gemini 8|Neil Armstrong, David Scott
1966-047|Gemini 9A|Tom Stafford, Gene Cernan
1966-066|Gemini 10|John Young, Michael Collins
1966-081|Gemini 11|Pete Conrad, Dick Gordon
1966-104|Gemini 12|Jim Lovell, Buzz Aldrin
1967-037|Soyuz 1|Vladimir Komarov
1968-089|Apollo 7|Wally Schirra, Donn Eisele, Walter Cunningham
1968-094|Soyuz 3|Georgy Beregovoy
1968-118|Apollo 8|Frank Borman, Jim Lovell, Bill Anders
1969-004|Soyuz 4|Vladimir Shatalov
1969-005|Soyuz 5|Boris Volynov, Aleksei Yeliseyev, Yevgeny Khrunov
1969-018|Apollo 9|James McDivitt, David Scott, Rusty Schweickart
1969-043|Apollo 10|Tom Stafford, John Young, Gene Cernan
apollo-11|Apollo 11|Neil Armstrong, Michael Collins, Buzz Aldrin
1969-085|Soyuz 6|Georgy Shonin, Valeri Kubasov
1969-086|Soyuz 7|Anatoly Filipchenko, Vladislav Volkov, Viktor Gorbatko
1969-087|Soyuz 8|Vladimir Shatalov, Aleksei Yeliseyev
1969-099|Apollo 12|Pete Conrad, Dick Gordon, Alan Bean
1970-029|Apollo 13|Jim Lovell, Jack Swigert, Fred Haise
1970-041|Soyuz 9|Andriyan Nikolayev, Vitaly Sevastyanov
1971-008|Apollo 14|Alan Shepard, Stuart Roosa, Edgar Mitchell
1971-034|Soyuz 10|Vladimir Shatalov, Aleksei Yeliseyev, Nikolai Rukavishnikov
1971-053|Soyuz 11|Georgy Dobrovolsky, Vladislav Volkov, Viktor Patsayev
1971-063|Apollo 15|David Scott, Alfred Worden, James Irwin
1972-031|Apollo 16|John Young, Ken Mattingly, Charlie Duke
1972-096|Apollo 17|Gene Cernan, Ronald Evans, Harrison Schmitt
1973-032|Skylab 2|Pete Conrad, Joseph Kerwin=Science pilot, Paul Weitz=Pilot
1973-050|Skylab 3|Alan Bean, Owen Garriott=Science pilot, Jack Lousma=Pilot
1973-067|Soyuz 12|Vasily Lazarev, Oleg Makarov
1973-090|Skylab 4|Gerald Carr, Edward Gibson=Science pilot, William Pogue=Pilot
1973-103|Soyuz 13|Pyotr Klimuk, Valentin Lebedev
1974-051|Soyuz 14|Pavel Popovich, Yuri Artyukhin
1974-067|Soyuz 15|Gennadi Sarafanov, Lev Dyomin
1974-096|Soyuz 16|Anatoly Filipchenko, Nikolai Rukavishnikov
1975-001|Soyuz 17|Aleksei Gubarev, Georgy Grechko
1975-F02|Soyuz 18a|Vasily Lazarev, Oleg Makarov
1975-044|Soyuz 18|Pyotr Klimuk, Vitaly Sevastyanov
1975-065|Soyuz 19|Alexei Leonov, Valeri Kubasov
1975-066|Apollo-Soyuz|Tom Stafford, Vance Brand, Deke Slayton=Docking module pilot
1976-064|Soyuz 21|Boris Volynov, Vitaly Zholobov
1976-093|Soyuz 22|Valery Bykovsky, Vladimir Aksyonov
1976-100|Soyuz 23|Vyacheslav Zudov, Valery Rozhdestvensky
1977-008|Soyuz 24|Viktor Gorbatko, Yuri Glazkov
1977-099|Soyuz 25|Vladimir Kovalyonok, Valery Ryumin
1977-113|Soyuz 26|Yuri Romanenko, Georgy Grechko
1978-003|Soyuz 27|Vladimir Dzhanibekov, Oleg Makarov
1978-023|Soyuz 28|Aleksei Gubarev, Vladimír Remek:CS+
1978-061|Soyuz 29|Vladimir Kovalyonok, Aleksandr Ivanchenkov
1978-065|Soyuz 30|Pyotr Klimuk, Mirosław Hermaszewski:PL+
1978-081|Soyuz 31|Valery Bykovsky, Sigmund Jähn:DD+
1979-018|Soyuz 32|Vladimir Lyakhov, Valery Ryumin
1979-029|Soyuz 33|Nikolai Rukavishnikov, Georgi Ivanov:BG+
1980-027|Soyuz 35|Leonid Popov, Valery Ryumin
1980-041|Soyuz 36|Valeri Kubasov, Bertalan Farkas:HU+
1980-045|Soyuz T-2|Yuri Malyshev, Vladimir Aksyonov
1980-064|Soyuz 37|Viktor Gorbatko, Phạm Tuân:VN+
1980-075|Soyuz 38|Yuri Romanenko, Arnaldo Tamayo Méndez:CU+
1980-094|Soyuz T-3|Leonid Kizim, Oleg Makarov, Gennady Strekalov+
1981-023|Soyuz T-4|Vladimir Kovalyonok, Viktor Savinykh
1981-029|Soyuz 39|Vladimir Dzhanibekov, Jügderdemidiin Gürragchaa:MN+
sts-1|STS-1 Columbia|John Young, Robert Crippen
1981-042|Soyuz 40|Leonid Popov, Dumitru Prunariu:RO+
1981-111|STS-2 Columbia|Joe Engle, Richard Truly
1982-022|STS-3 Columbia|Jack Lousma, Gordon Fullerton
1982-042|Soyuz T-5|Anatoly Berezovoy, Valentin Lebedev
1982-063|Soyuz T-6|Vladimir Dzhanibekov, Aleksandr Ivanchenkov, Jean-Loup Chrétien:FR+
1982-065|STS-4 Columbia|Ken Mattingly, Henry Hartsfield
1982-080|Soyuz T-7|Leonid Popov, Aleksandr Serebrov, Svetlana Savitskaya+
1982-110|STS-5 Columbia|Vance Brand, Robert Overmyer, Joseph Allen, William Lenoir
1983-026|STS-6 Challenger|Paul Weitz, Karol Bobko, Donald Peterson, Story Musgrave
1983-035|Soyuz T-8|Vladimir Titov, Gennady Strekalov, Aleksandr Serebrov+
1983-059|STS-7 Challenger|Robert Crippen, Frederick Hauck, John Fabian, Sally Ride, Norman Thagard
1983-062|Soyuz T-9|Vladimir Lyakhov, Aleksandr Aleksandrov
1983-089|STS-8 Challenger|Richard Truly, Daniel Brandenstein, Dale Gardner, Guion Bluford, William Thornton
1983-F02|Soyuz T-10-1|Vladimir Titov, Gennady Strekalov
1983-116|STS-9 Columbia|John Young, Brewster Shaw, Owen Garriott, Robert Parker, Byron Lichtenberg^, Ulf Merbold:DE^
1984-011|STS-41-B Challenger|Vance Brand, Robert Gibson, Bruce McCandless, Ronald McNair, Robert Stewart
1984-014|Soyuz T-10|Leonid Kizim, Vladimir Solovyov, Oleg Atkov+
1984-032|Soyuz T-11|Yuri Malyshev, Gennady Strekalov, Rakesh Sharma:IN+
1984-034|STS-41-C Challenger|Robert Crippen, Francis Scobee, Terry Hart, James van Hoften, George Nelson
1984-073|Soyuz T-12|Vladimir Dzhanibekov, Svetlana Savitskaya, Igor Volk+
1984-093|STS-41-D Discovery|Henry Hartsfield, Michael Coats, Mike Mullane, Steven Hawley, Judith Resnik, Charles Walker^
1984-108|STS-41-G Challenger|Robert Crippen, Jon McBride, Kathryn Sullivan, Sally Ride, David Leestma, Marc Garneau:CA^, Paul Scully-Power^
1984-113|STS-51-A Discovery|Frederick Hauck, David Walker, Anna Fisher, Dale Gardner, Joseph Allen
1985-010|STS-51-C Discovery|Ken Mattingly, Loren Shriver, Ellison Onizuka, James Buchli, Gary Payton^
1985-028|STS-51-D Discovery|Karol Bobko, Donald Williams, Rhea Seddon, David Griggs, Jeffrey Hoffman, Charles Walker^, Jake Garn^
1985-034|STS-51-B Challenger|Robert Overmyer, Frederick Gregory, Don Lind, Norman Thagard, William Thornton, Taylor Wang^, Lodewijk van den Berg^
1985-043|Soyuz T-13|Vladimir Dzhanibekov, Viktor Savinykh
1985-048|STS-51-G Discovery|Daniel Brandenstein, John Creighton, Shannon Lucid, John Fabian, Steven Nagel, Patrick Baudry:FR^, Sultan bin Salman Al Saud:SA^
1985-063|STS-51-F Challenger|Gordon Fullerton, Roy Bridges, Story Musgrave, Anthony England, Karl Henize, Loren Acton^, John-David Bartoe^
1985-076|STS-51-I Discovery|Joe Engle, Richard Covey, James van Hoften, Mike Lounge, William Fisher
1985-081|Soyuz T-14|Vladimir Vasyutin, Georgy Grechko, Aleksandr Volkov+
1985-092|STS-51-J Atlantis|Karol Bobko, Ronald Grabe, David Hilmers, Robert Stewart, William Pailes^
1985-104|STS-61-A Challenger|Henry Hartsfield, Steven Nagel, James Buchli, Guion Bluford, Bonnie Dunbar, Reinhard Furrer:DE^, Ernst Messerschmid:DE^, Wubbo Ockels:NL^
1985-109|STS-61-B Atlantis|Brewster Shaw, Bryan O'Connor, Mary Cleave, Sherwood Spring, Jerry Ross, Rodolfo Neri Vela:MX^, Charles Walker^
1986-003|STS-61-C Columbia|Robert Gibson, Charles Bolden, George Nelson, Steven Hawley, Franklin Chang-Díaz, Robert Cenker^, Bill Nelson^
1986-F01|STS-51-L Challenger|Francis Scobee, Michael Smith, Ellison Onizuka, Judith Resnik, Ronald McNair, Gregory Jarvis^, Christa McAuliffe^
1986-022|Soyuz T-15|Leonid Kizim, Vladimir Solovyov
1987-013|Soyuz TM-2|Yuri Romanenko, Aleksandr Laveykin
1987-063|Soyuz TM-3|Aleksandr Viktorenko, Aleksandr Aleksandrov, Muhammed Faris:SY+
1987-104|Soyuz TM-4|Vladimir Titov, Musa Manarov, Anatoly Levchenko+
1988-048|Soyuz TM-5|Anatoly Solovyev, Viktor Savinykh, Aleksandar Aleksandrov:BG+
1988-075|Soyuz TM-6|Vladimir Lyakhov, Valeri Polyakov+, Abdul Ahad Mohmand:AF+
1988-091|STS-26 Discovery|Frederick Hauck, Richard Covey, Mike Lounge, David Hilmers, George Nelson
1988-104|Soyuz TM-7|Aleksandr Volkov, Sergei Krikalev, Jean-Loup Chrétien:FR+
1988-106|STS-27 Atlantis|Robert Gibson, Guy Gardner, Mike Mullane, Jerry Ross, William Shepherd
1989-021|STS-29 Discovery|Michael Coats, John Blaha, James Bagian, James Buchli, Robert Springer
1989-033|STS-30 Atlantis|David Walker, Ronald Grabe, Mark Lee, Norman Thagard, Mary Cleave
1989-061|STS-28 Columbia|Brewster Shaw, Richard Richards, David Leestma, James Adamson, Mark Brown
1989-071|Soyuz TM-8|Aleksandr Viktorenko, Aleksandr Serebrov
1989-084|STS-34 Atlantis|Donald Williams, Michael McCulley, Shannon Lucid, Franklin Chang-Díaz, Ellen Baker
1989-090|STS-33 Discovery|Frederick Gregory, John Blaha, Story Musgrave, Sonny Carter, Kathryn Thornton
1990-002|STS-32 Columbia|Daniel Brandenstein, James Wetherbee, Bonnie Dunbar, Marsha Ivins, David Low
1990-014|Soyuz TM-9|Anatoly Solovyev, Aleksandr Balandin
1990-019|STS-36 Atlantis|John Creighton, John Casper, David Hilmers, Mike Mullane, Pierre Thuot
1990-037|STS-31 Discovery|Loren Shriver, Charles Bolden, Bruce McCandless, Steven Hawley, Kathryn Sullivan
1990-067|Soyuz TM-10|Gennady Manakov, Gennady Strekalov
1990-090|STS-41 Discovery|Richard Richards, Robert Cabana, William Shepherd, Bruce Melnick, Thomas Akers
1990-097|STS-38 Atlantis|Richard Covey, Frank Culbertson, Robert Springer, Carl Meade, Charles Gemar
1990-106|STS-35 Columbia|Vance Brand, Guy Gardner, Jeffrey Hoffman, Mike Lounge, Robert Parker, Samuel Durrance^, Ronald Parise^
1990-107|Soyuz TM-11|Viktor Afanasyev, Musa Manarov, Toyohiro Akiyama:JP*
1991-027|STS-37 Atlantis|Steven Nagel, Kenneth Cameron, Jerry Ross, Jerome Apt, Linda Godwin
1991-031|STS-39 Discovery|Michael Coats, Blaine Hammond, Guion Bluford, Gregory Harbaugh, Richard Hieb, Donald McMonagle, Charles Veach
1991-034|Soyuz TM-12|Anatoly Artsebarsky, Sergei Krikalev, Helen Sharman:GB+
1991-040|STS-40 Columbia|Bryan O'Connor, Sidney Gutierrez, James Bagian, Tamara Jernigan, Rhea Seddon, Drew Gaffney^, Millie Hughes-Fulford^
1991-054|STS-43 Atlantis|John Blaha, Michael Baker, Shannon Lucid, James Adamson, David Low
1991-063|STS-48 Discovery|John Creighton, Kenneth Reightler, Mark Brown, Charles Gemar, James Buchli
1991-069|Soyuz TM-13|Aleksandr Volkov, Toktar Aubakirov:KZ+, Franz Viehböck:AT+
1991-080|STS-44 Atlantis|Frederick Gregory, Terence Henricks, James Voss, Story Musgrave, Mario Runco, Thomas Hennen^
1992-002|STS-42 Discovery|Ronald Grabe, Stephen Oswald, Norman Thagard, David Hilmers, William Readdy, Roberta Bondar:CA^, Ulf Merbold:DE^
1992-014|Soyuz TM-14|Aleksandr Viktorenko, Aleksandr Kaleri, Klaus-Dietrich Flade:DE+
1992-015|STS-45 Atlantis|Charles Bolden, Brian Duffy, Kathryn Sullivan, David Leestma, Michael Foale, Byron Lichtenberg^, Dirk Frimout:BE^
1992-026|STS-49 Endeavour|Daniel Brandenstein, Kevin Chilton, Pierre Thuot, Kathryn Thornton, Richard Hieb, Thomas Akers, Bruce Melnick
1992-034|STS-50 Columbia|Richard Richards, Kenneth Bowersox, Bonnie Dunbar, Ellen Baker, Carl Meade, Lawrence DeLucas^, Eugene Trinh^
1992-046|Soyuz TM-15|Anatoly Solovyev, Sergei Avdeyev, Michel Tognini:FR+
1992-049|STS-46 Atlantis|Loren Shriver, Andrew Allen, Jeffrey Hoffman, Franklin Chang-Díaz, Claude Nicollier:CH, Marsha Ivins, Franco Malerba:IT^
1992-061|STS-47 Endeavour|Robert Gibson, Curtis Brown, Mark Lee, Jan Davis, Jerome Apt, Mae Jemison, Mamoru Mohri:JP^
1992-070|STS-52 Columbia|James Wetherbee, Michael Baker, William Shepherd, Tamara Jernigan, Charles Veach, Steven MacLean:CA^
1992-086|STS-53 Discovery|David Walker, Robert Cabana, Guion Bluford, Michael Clifford, James Voss
1993-003|STS-54 Endeavour|John Casper, Donald McMonagle, Mario Runco, Gregory Harbaugh, Susan Helms
1993-005|Soyuz TM-16|Gennady Manakov, Aleksandr Poleshchuk
1993-023|STS-56 Discovery|Kenneth Cameron, Stephen Oswald, Michael Foale, Kenneth Cockrell, Ellen Ochoa
1993-027|STS-55 Columbia|Steven Nagel, Terence Henricks, Jerry Ross, Charles Precourt, Bernard Harris, Ulrich Walter:DE^, Hans Schlegel:DE^
1993-037|STS-57 Endeavour|Ronald Grabe, Brian Duffy, David Low, Nancy Sherlock, Peter Wisoff, Janice Voss
1993-043|Soyuz TM-17|Vasily Tsibliyev, Aleksandr Serebrov, Jean-Pierre Haigneré:FR+
1993-058|STS-51 Discovery|Frank Culbertson, William Readdy, James Newman, Daniel Bursch, Carl Walz
1993-065|STS-58 Columbia|John Blaha, Richard Searfoss, Rhea Seddon, William McArthur, David Wolf, Shannon Lucid, Martin Fettman^
1993-075|STS-61 Endeavour|Richard Covey, Kenneth Bowersox, Story Musgrave, Kathryn Thornton, Claude Nicollier:CH, Jeffrey Hoffman, Thomas Akers
1994-001|Soyuz TM-18|Viktor Afanasyev, Yuri Usachyov, Valeri Polyakov+
1994-006|STS-60 Discovery|Charles Bolden, Kenneth Reightler, Jan Davis, Ronald Sega, Franklin Chang-Díaz, Sergei Krikalev:RU
1994-015|STS-62 Columbia|John Casper, Andrew Allen, Pierre Thuot, Charles Gemar, Marsha Ivins
1994-020|STS-59 Endeavour|Sidney Gutierrez, Kevin Chilton, Linda Godwin, Jerome Apt, Michael Clifford, Thomas Jones
1994-036|Soyuz TM-19|Yuri Malenchenko, Talgat Musabayev
1994-039|STS-65 Columbia|Robert Cabana, James Halsell, Richard Hieb, Carl Walz, Leroy Chiao, Donald Thomas, Chiaki Mukai:JP^
1994-059|STS-64 Discovery|Richard Richards, Blaine Hammond, Jerry Linenger, Susan Helms, Carl Meade, Mark Lee
1994-062|STS-68 Endeavour|Michael Baker, Terrence Wilcutt, Steven Smith, Daniel Bursch, Peter Wisoff, Thomas Jones
1994-063|Soyuz TM-20|Aleksandr Viktorenko, Yelena Kondakova, Ulf Merbold:DE+
1994-073|STS-66 Atlantis|Donald McMonagle, Curtis Brown, Ellen Ochoa, Joseph Tanner, Jean-François Clervoy:FR, Scott Parazynski
1995-004|STS-63 Discovery|James Wetherbee, Eileen Collins, Bernard Harris, Michael Foale, Janice Voss, Vladimir Titov:RU
1995-007|STS-67 Endeavour|Stephen Oswald, William Gregory, John Grunsfeld, Wendy Lawrence, Tamara Jernigan, Samuel Durrance^, Ronald Parise^
1995-010|Soyuz TM-21|Vladimir Dezhurov, Gennady Strekalov, Norman Thagard:US+
1995-030|STS-71 Atlantis|Robert Gibson, Charles Precourt, Ellen Baker, Gregory Harbaugh, Bonnie Dunbar, Anatoly Solovyev:RU, Nikolai Budarin:RU
1995-035|STS-70 Discovery|Terence Henricks, Kevin Kregel, Donald Thomas, Nancy Currie, Mary Ellen Weber
1995-047|Soyuz TM-22|Yuri Gidzenko, Sergei Avdeyev, Thomas Reiter:DE
1995-048|STS-69 Endeavour|David Walker, Kenneth Cockrell, James Voss, James Newman, Michael Gernhardt
1995-056|STS-73 Columbia|Kenneth Bowersox, Kent Rominger, Catherine Coleman, Michael López-Alegría, Kathryn Thornton, Fred Leslie^, Albert Sacco^
1995-061|STS-74 Atlantis|Kenneth Cameron, James Halsell, Chris Hadfield:CA, Jerry Ross, William McArthur
1996-001|STS-72 Endeavour|Brian Duffy, Brent Jett, Leroy Chiao, Winston Scott, Koichi Wakata:JP, Daniel Barry
1996-011|Soyuz TM-23|Yuri Onufriyenko, Yuri Usachyov
1996-012|STS-75 Columbia|Andrew Allen, Scott Horowitz, Jeffrey Hoffman, Maurizio Cheli:IT, Claude Nicollier:CH, Franklin Chang-Díaz, Umberto Guidoni:IT^
1996-018|STS-76 Atlantis|Kevin Chilton, Richard Searfoss, Ronald Sega, Michael Clifford, Linda Godwin, Shannon Lucid
1996-032|STS-77 Endeavour|John Casper, Curtis Brown, Andrew Thomas, Daniel Bursch, Mario Runco, Marc Garneau:CA
1996-036|STS-78 Columbia|Terence Henricks, Kevin Kregel, Susan Helms, Richard Linnehan, Charles Brady, Jean-Jacques Favier:FR^, Robert Thirsk:CA^
1996-047|Soyuz TM-24|Valery Korzun, Aleksandr Kaleri, Claudie André-Deshays:FR+
1996-057|STS-79 Atlantis|William Readdy, Terrence Wilcutt, Jerome Apt, Thomas Akers, Carl Walz, John Blaha
1996-065|STS-80 Columbia|Kenneth Cockrell, Kent Rominger, Tamara Jernigan, Thomas Jones, Story Musgrave
1997-001|STS-81 Atlantis|Michael Baker, Brent Jett, Peter Wisoff, John Grunsfeld, Marsha Ivins, Jerry Linenger
1997-003|Soyuz TM-25|Vasily Tsibliyev, Aleksandr Lazutkin, Reinhold Ewald:DE+
1997-004|STS-82 Discovery|Kenneth Bowersox, Scott Horowitz, Joseph Tanner, Steven Hawley, Gregory Harbaugh, Mark Lee, Steven Smith
1997-013|STS-83 Columbia|James Halsell, Susan Still, Janice Voss, Donald Thomas, Michael Gernhardt, Roger Crouch^, Gregory Linteris^
1997-023|STS-84 Atlantis|Charles Precourt, Eileen Collins, Jean-François Clervoy:FR, Carlos Noriega, Edward Lu, Yelena Kondakova:RU, Michael Foale
1997-032|STS-94 Columbia|James Halsell, Susan Still, Janice Voss, Donald Thomas, Michael Gernhardt, Roger Crouch^, Gregory Linteris^
1997-038|Soyuz TM-26|Anatoly Solovyev, Pavel Vinogradov
1997-039|STS-85 Discovery|Curtis Brown, Kent Rominger, Jan Davis, Robert Curbeam, Stephen Robinson, Bjarni Tryggvason:CA^
1997-055|STS-86 Atlantis|James Wetherbee, Michael Bloomfield, Vladimir Titov:RU, Scott Parazynski, Jean-Loup Chrétien:FR, Wendy Lawrence, David Wolf
1997-073|STS-87 Columbia|Kevin Kregel, Steven Lindsey, Kalpana Chawla, Winston Scott, Takao Doi:JP, Leonid Kadenyuk:UA^
1998-003|STS-89 Endeavour|Terrence Wilcutt, Joe Edwards, James Reilly, Michael Anderson, Bonnie Dunbar, Salizhan Sharipov:RU, Andrew Thomas
1998-004|Soyuz TM-27|Talgat Musabayev, Nikolai Budarin, Léopold Eyharts:FR+
1998-022|STS-90 Columbia|Richard Searfoss, Scott Altman, Richard Linnehan, Dafydd Williams:CA, Kathryn Hire, Jay Buckey^, James Pawelczyk^
1998-034|STS-91 Discovery|Charles Precourt, Dominic Gorie, Franklin Chang-Díaz, Wendy Lawrence, Janet Kavandi, Valery Ryumin:RU
1998-047|Soyuz TM-28|Gennady Padalka, Sergei Avdeyev, Yuri Baturin+
1998-064|STS-95 Discovery|Curtis Brown, Steven Lindsey, Stephen Robinson, Scott Parazynski, Pedro Duque:ES, Chiaki Mukai:JP^, John Glenn^
1998-069|STS-88 Endeavour|Robert Cabana, Frederick Sturckow, Jerry Ross, Nancy Currie, James Newman, Sergei Krikalev:RU
1999-007|Soyuz TM-29|Viktor Afanasyev, Jean-Pierre Haigneré:FR, Ivan Bella:SK+
1999-030|STS-96 Discovery|Kent Rominger, Rick Husband, Tamara Jernigan, Ellen Ochoa, Daniel Barry, Julie Payette:CA, Valery Tokarev:RU
1999-040|STS-93 Columbia|Eileen Collins, Jeffrey Ashby, Catherine Coleman, Steven Hawley, Michel Tognini:FR
1999-069|STS-103 Discovery|Curtis Brown, Scott Kelly, Steven Smith, Jean-François Clervoy:FR, John Grunsfeld, Michael Foale, Claude Nicollier:CH
2000-010|STS-99 Endeavour|Kevin Kregel, Dominic Gorie, Gerhard Thiele:DE, Janet Kavandi, Janice Voss, Mamoru Mohri:JP
2000-018|Soyuz TM-30|Sergei Zalyotin, Aleksandr Kaleri
2000-027|STS-101 Atlantis|James Halsell, Scott Horowitz, Mary Ellen Weber, Jeffrey Williams, James Voss, Susan Helms, Yuri Usachyov:RU
2000-053|STS-106 Atlantis|Terrence Wilcutt, Scott Altman, Daniel Burbank, Edward Lu, Richard Mastracchio, Yuri Malenchenko:RU, Boris Morukov:RU
2000-062|STS-92 Discovery|Brian Duffy, Pamela Melroy, Koichi Wakata:JP, Leroy Chiao, Peter Wisoff, Michael López-Alegría, William McArthur
2000-070|Soyuz TM-31|Yuri Gidzenko, Sergei Krikalev, William Shepherd:US
2000-078|STS-97 Endeavour|Brent Jett, Michael Bloomfield, Joseph Tanner, Marc Garneau:CA, Carlos Noriega
2001-006|STS-98 Atlantis|Kenneth Cockrell, Mark Polansky, Robert Curbeam, Marsha Ivins, Thomas Jones
2001-010|STS-102 Discovery|James Wetherbee, James Kelly, Andrew Thomas, Paul Richards, James Voss, Susan Helms, Yuri Usachyov:RU
2001-016|STS-100 Endeavour|Kent Rominger, Jeffrey Ashby, Chris Hadfield:CA, John Phillips, Scott Parazynski, Umberto Guidoni:IT, Yuri Lonchakov:RU
2001-017|Soyuz TM-32|Talgat Musabayev, Yuri Baturin, Dennis Tito:US*
2001-028|STS-104 Atlantis|Steven Lindsey, Charles Hobaugh, Michael Gernhardt, Janet Kavandi, James Reilly
2001-035|STS-105 Discovery|Scott Horowitz, Frederick Sturckow, Patrick Forrester, Daniel Barry, Frank Culbertson, Vladimir Dezhurov:RU, Mikhail Tyurin:RU
2001-048|Soyuz TM-33|Viktor Afanasyev, Claudie Haigneré:FR, Konstantin Kozeyev
2001-054|STS-108 Endeavour|Dominic Gorie, Mark Kelly, Linda Godwin, Daniel Tani, Yuri Onufriyenko:RU, Daniel Bursch, Carl Walz
2002-010|STS-109 Columbia|Scott Altman, Duane Carey, John Grunsfeld, Nancy Currie, Richard Linnehan, James Newman, Michael Massimino
2002-018|STS-110 Atlantis|Michael Bloomfield, Stephen Frick, Rex Walheim, Ellen Ochoa, Lee Morin, Jerry Ross, Steven Smith
2002-020|Soyuz TM-34|Yuri Gidzenko, Roberto Vittori:IT, Mark Shuttleworth:ZA*
2002-028|STS-111 Endeavour|Kenneth Cockrell, Paul Lockhart, Franklin Chang-Díaz, Philippe Perrin:FR, Valery Korzun:RU, Peggy Whitson, Sergei Treshchov:RU
2002-047|STS-112 Atlantis|Jeffrey Ashby, Pamela Melroy, David Wolf, Sandra Magnus, Piers Sellers, Fyodor Yurchikhin:RU
2002-050|Soyuz TMA-1|Sergei Zalyotin, Frank De Winne:BE, Yuri Lonchakov
2002-052|STS-113 Endeavour|James Wetherbee, Paul Lockhart, Michael López-Alegría, John Herrington, Kenneth Bowersox, Nikolai Budarin:RU, Donald Pettit
2003-003|STS-107 Columbia|Rick Husband, William McCool, Michael Anderson, Kalpana Chawla, David Brown, Laurel Clark, Ilan Ramon:IL^
2003-016|Soyuz TMA-2|Yuri Malenchenko, Edward Lu:US
shenzhou-5|Shenzhou 5|Yang Liwei
2003-047|Soyuz TMA-3|Aleksandr Kaleri, Michael Foale:US, Pedro Duque:ES
2004-013|Soyuz TMA-4|Gennady Padalka, Michael Fincke:US, André Kuipers:NL
2004-040|Soyuz TMA-5|Salizhan Sharipov, Leroy Chiao:US, Yuri Shargin
2005-013|Soyuz TMA-6|Sergei Krikalev, John Phillips:US, Roberto Vittori:IT
2005-026|STS-114 Discovery|Eileen Collins, James Kelly, Soichi Noguchi:JP, Stephen Robinson, Andrew Thomas, Wendy Lawrence, Charles Camarda
2005-039|Soyuz TMA-7|Valery Tokarev, William McArthur:US, Gregory Olsen:US*
2005-040|Shenzhou 6|Fei Junlong, Nie Haisheng
2006-009|Soyuz TMA-8|Pavel Vinogradov, Jeffrey Williams:US, Marcos Pontes:BR
2006-028|STS-121 Discovery|Steven Lindsey, Mark Kelly, Michael Fossum, Lisa Nowak, Stephanie Wilson, Piers Sellers, Thomas Reiter:DE
2006-036|STS-115 Atlantis|Brent Jett, Christopher Ferguson, Joseph Tanner, Daniel Burbank, Heidemarie Stefanyshyn-Piper, Steven MacLean:CA
2006-040|Soyuz TMA-9|Mikhail Tyurin, Michael López-Alegría:US, Anousheh Ansari:US*
2006-055|STS-116 Discovery|Mark Polansky, William Oefelein, Nicholas Patrick, Robert Curbeam, Christer Fuglesang:SE, Joan Higginbotham, Sunita Williams
2007-008|Soyuz TMA-10|Oleg Kotov, Fyodor Yurchikhin, Charles Simonyi:US*
2007-024|STS-117 Atlantis|Frederick Sturckow, Lee Archambault, Patrick Forrester, Steven Swanson, John Olivas, James Reilly, Clayton Anderson
2007-035|STS-118 Endeavour|Scott Kelly, Charles Hobaugh, Tracy Caldwell, Richard Mastracchio, Dafydd Williams:CA, Barbara Morgan, Alvin Drew
2007-045|Soyuz TMA-11|Yuri Malenchenko, Peggy Whitson:US, Sheikh Muszaphar Shukor:MY*
2007-050|STS-120 Discovery|Pamela Melroy, George Zamka, Scott Parazynski, Stephanie Wilson, Douglas Wheelock, Paolo Nespoli:IT, Daniel Tani
2008-005|STS-122 Atlantis|Stephen Frick, Alan Poindexter, Leland Melvin, Rex Walheim, Hans Schlegel:DE, Stanley Love, Léopold Eyharts:FR
2008-009|STS-123 Endeavour|Dominic Gorie, Gregory H. Johnson, Robert Behnken, Michael Foreman, Takao Doi:JP, Richard Linnehan, Garrett Reisman
2008-015|Soyuz TMA-12|Sergey Volkov, Oleg Kononenko, Yi So-yeon:KR*
2008-027|STS-124 Discovery|Mark Kelly, Kenneth Ham, Karen Nyberg, Ronald Garan, Michael Fossum, Akihiko Hoshide:JP, Gregory Chamitoff
2008-047|Shenzhou 7|Zhai Zhigang, Liu Boming, Jing Haipeng
2008-050|Soyuz TMA-13|Yuri Lonchakov, Michael Fincke:US, Richard Garriott:US*
2008-059|STS-126 Endeavour|Christopher Ferguson, Eric Boe, Donald Pettit, Stephen Bowen, Heidemarie Stefanyshyn-Piper, Shane Kimbrough, Sandra Magnus
2009-012|STS-119 Discovery|Lee Archambault, Tony Antonelli, Joseph Acaba, Steven Swanson, Richard Arnold, John Phillips, Koichi Wakata:JP
2009-015|Soyuz TMA-14|Gennady Padalka, Michael Barratt:US, Charles Simonyi:US*
2009-025|STS-125 Atlantis|Scott Altman, Gregory C. Johnson, Michael Good, Megan McArthur, John Grunsfeld, Michael Massimino, Andrew Feustel
2009-030|Soyuz TMA-15|Roman Romanenko, Frank De Winne:BE, Robert Thirsk:CA
2009-038|STS-127 Endeavour|Mark Polansky, Douglas Hurley, David Wolf, Christopher Cassidy, Julie Payette:CA, Thomas Marshburn, Timothy Kopra
2009-045|STS-128 Discovery|Frederick Sturckow, Kevin Ford, Patrick Forrester, José Hernández, John Olivas, Christer Fuglesang:SE, Nicole Stott
2009-053|Soyuz TMA-16|Maksim Surayev, Jeffrey Williams:US, Guy Laliberté:CA*
2009-062|STS-129 Atlantis|Charles Hobaugh, Barry Wilmore, Leland Melvin, Randolph Bresnik, Michael Foreman, Robert Satcher
2009-074|Soyuz TMA-17|Oleg Kotov, Timothy Creamer:US, Soichi Noguchi:JP
2010-004|STS-130 Endeavour|George Zamka, Terry Virts, Kathryn Hire, Stephen Robinson, Robert Behnken, Nicholas Patrick
2010-011|Soyuz TMA-18|Aleksandr Skvortsov, Mikhail Korniyenko, Tracy Caldwell Dyson:US
2010-012|STS-131 Discovery|Alan Poindexter, James Dutton, Richard Mastracchio, Dorothy Metcalf-Lindenburger, Stephanie Wilson, Naoko Yamazaki:JP, Clayton Anderson
2010-019|STS-132 Atlantis|Kenneth Ham, Tony Antonelli, Garrett Reisman, Michael Good, Stephen Bowen, Piers Sellers
2010-029|Soyuz TMA-19|Fyodor Yurchikhin, Douglas Wheelock:US, Shannon Walker:US
2010-052|Soyuz TMA-01M|Aleksandr Kaleri, Oleg Skripochka, Scott Kelly:US
2010-067|Soyuz TMA-20|Dmitri Kondratyev, Catherine Coleman:US, Paolo Nespoli:IT
2011-008|STS-133 Discovery|Steven Lindsey, Eric Boe, Alvin Drew, Stephen Bowen, Michael Barratt, Nicole Stott
2011-012|Soyuz TMA-21|Aleksandr Samokutyayev, Andrei Borisenko, Ronald Garan:US
2011-020|STS-134 Endeavour|Mark Kelly, Gregory H. Johnson, Michael Fincke, Roberto Vittori:IT, Andrew Feustel, Gregory Chamitoff
2011-023|Soyuz TMA-02M|Sergey Volkov, Michael Fossum:US, Satoshi Furukawa:JP
2011-031|STS-135 Atlantis|Christopher Ferguson, Douglas Hurley, Sandra Magnus, Rex Walheim
2011-067|Soyuz TMA-22|Anton Shkaplerov, Anatoli Ivanishin, Daniel Burbank:US
2011-078|Soyuz TMA-03M|Oleg Kononenko, Donald Pettit:US, André Kuipers:NL
2012-022|Soyuz TMA-04M|Gennady Padalka, Sergei Revin, Joseph Acaba:US
2012-032|Shenzhou 9|Jing Haipeng, Liu Wang, Liu Yang
2012-037|Soyuz TMA-05M|Yuri Malenchenko, Sunita Williams:US, Akihiko Hoshide:JP
2012-058|Soyuz TMA-06M|Oleg Novitskiy, Yevgeny Tarelkin, Kevin Ford:US
2012-074|Soyuz TMA-07M|Roman Romanenko, Chris Hadfield:CA, Thomas Marshburn:US
2013-013|Soyuz TMA-08M|Pavel Vinogradov, Aleksandr Misurkin, Christopher Cassidy:US
2013-025|Soyuz TMA-09M|Fyodor Yurchikhin, Karen Nyberg:US, Luca Parmitano:IT
2013-029|Shenzhou 10|Nie Haisheng, Zhang Xiaoguang, Wang Yaping
2013-054|Soyuz TMA-10M|Oleg Kotov, Sergey Ryazansky, Michael Hopkins:US
2013-061|Soyuz TMA-11M|Mikhail Tyurin, Richard Mastracchio:US, Koichi Wakata:JP
2014-013|Soyuz TMA-12M|Aleksandr Skvortsov, Oleg Artemyev, Steven Swanson:US
2014-031|Soyuz TMA-13M|Maksim Surayev, Reid Wiseman:US, Alexander Gerst:DE
2014-057|Soyuz TMA-14M|Aleksandr Samokutyayev, Yelena Serova, Barry Wilmore:US
2014-074|Soyuz TMA-15M|Anton Shkaplerov, Samantha Cristoforetti:IT, Terry Virts:US
2015-016|Soyuz TMA-16M|Gennady Padalka, Mikhail Korniyenko, Scott Kelly:US
2015-035|Soyuz TMA-17M|Oleg Kononenko, Kimiya Yui:JP, Kjell Lindgren:US
2015-043|Soyuz TMA-18M|Sergey Volkov, Andreas Mogensen:DK, Aidyn Aimbetov:KZ
2015-076|Soyuz TMA-19M|Yuri Malenchenko, Timothy Kopra:US, Timothy Peake:GB
2016-018|Soyuz TMA-20M|Aleksey Ovchinin, Oleg Skripochka, Jeffrey Williams:US
2016-044|Soyuz MS-01|Anatoli Ivanishin, Takuya Onishi:JP, Kathleen Rubins:US
2016-061|Shenzhou 11|Jing Haipeng, Chen Dong
2016-063|Soyuz MS-02|Sergey Ryzhikov, Andrei Borisenko, Shane Kimbrough:US
2016-070|Soyuz MS-03|Oleg Novitskiy, Thomas Pesquet:FR, Peggy Whitson:US
2017-020|Soyuz MS-04|Fyodor Yurchikhin, Jack Fischer:US
2017-043|Soyuz MS-05|Sergey Ryazansky, Randolph Bresnik:US, Paolo Nespoli:IT
2017-054|Soyuz MS-06|Aleksandr Misurkin, Mark Vande Hei:US, Joseph Acaba:US
2017-081|Soyuz MS-07|Anton Shkaplerov, Scott Tingle:US, Norishige Kanai:JP
2018-026|Soyuz MS-08|Oleg Artemyev, Andrew Feustel:US, Richard Arnold:US
2018-051|Soyuz MS-09|Sergey Prokopyev, Alexander Gerst:DE, Serena Auñón-Chancellor:US
2018-F01|Soyuz MS-10|Aleksey Ovchinin, Nick Hague:US
2018-098|Soyuz MS-11|Oleg Kononenko, David Saint-Jacques:CA, Anne McClain:US
2019-013|Soyuz MS-12|Aleksey Ovchinin, Nick Hague:US, Christina Koch:US
2019-041|Soyuz MS-13|Aleksandr Skvortsov, Luca Parmitano:IT, Andrew Morgan:US
2019-064|Soyuz MS-15|Oleg Skripochka, Jessica Meir:US, Hazza Al Mansouri:AE*
2020-023|Soyuz MS-16|Anatoli Ivanishin, Ivan Vagner, Christopher Cassidy:US
demo-2|Crew Dragon Demo-2|Doug Hurley, Bob Behnken=Joint operations commander
2020-072|Soyuz MS-17|Sergey Ryzhikov, Sergey Kud-Sverchkov, Kathleen Rubins:US
2020-084|Crew-1|Michael Hopkins, Victor Glover, Soichi Noguchi:JP, Shannon Walker
2021-029|Soyuz MS-18|Oleg Novitskiy, Pyotr Dubrov, Mark Vande Hei:US
2021-030|Crew-2|Shane Kimbrough, Megan McArthur, Akihiko Hoshide:JP, Thomas Pesquet:FR
2021-053|Shenzhou 12|Nie Haisheng, Liu Boming, Tang Hongbo
2021-084|Inspiration4|Jared Isaacman, Sian Proctor, Hayley Arceneaux=Medical officer, Christopher Sembroski
2021-089|Soyuz MS-19|Anton Shkaplerov, Klim Shipenko*=Film director, Yulia Peresild*=Actress
2021-092|Shenzhou 13|Zhai Zhigang, Wang Yaping, Ye Guangfu
2021-103|Crew-3|Raja Chari, Thomas Marshburn, Kayla Barron, Matthias Maurer:DE
2021-119|Soyuz MS-20|Aleksandr Misurkin, Yusaku Maezawa:JP*, Yozo Hirano:JP*
2022-028|Soyuz MS-21|Oleg Artemyev, Denis Matveev, Sergey Korsakov
2022-037|Axiom 1|Michael López-Alegría, Larry Connor, Eytan Stibbe:IL, Mark Pathy:CA
2022-042|Crew-4|Kjell Lindgren, Robert Hines, Samantha Cristoforetti:IT, Jessica Watkins
2022-060|Shenzhou 14|Chen Dong, Liu Yang, Cai Xuzhe
2022-116|Soyuz MS-22|Sergey Prokopyev, Dmitry Petelin, Francisco Rubio:US
2022-124|Crew-5|Nicole Mann, Josh Cassada, Koichi Wakata:JP, Anna Kikina:RU
2022-162|Shenzhou 15|Fei Junlong, Deng Qingming, Zhang Lu
2023-027|Crew-6|Stephen Bowen, Warren Hoburg, Sultan Al Neyadi:AE, Andrey Fedyaev:RU
2023-070|Axiom 2|Peggy Whitson, John Shoffner, Ali AlQarni:SA, Rayyanah Barnawi:SA
2023-077|Shenzhou 16|Jing Haipeng, Zhu Yangzhu, Gui Haichao^
2023-128|Crew-7|Jasmin Moghbeli, Andreas Mogensen:DK, Satoshi Furukawa:JP, Konstantin Borisov:RU
2023-143|Soyuz MS-24|Oleg Kononenko, Nikolai Chub, Loral O'Hara:US
2023-164|Shenzhou 17|Tang Hongbo, Tang Shengjie, Jiang Xinlin
2024-014|Axiom 3|Michael López-Alegría, Walter Villadei:IT, Alper Gezeravcı:TR, Marcus Wandt:SE
2024-042|Crew-8|Matthew Dominick, Michael Barratt, Jeanette Epps, Alexander Grebenkin:RU
2024-055|Soyuz MS-25|Oleg Novitskiy, Marina Vasilevskaya:BY*, Tracy Caldwell Dyson:US
2024-078|Shenzhou 18|Ye Guangfu, Li Cong, Li Guangsu
2024-109|Starliner Crew Flight Test|Barry Wilmore, Sunita Williams
2024-161|Polaris Dawn|Jared Isaacman, Scott Poteet, Sarah Gillis, Anna Menon=Medical officer
2024-162|Soyuz MS-26|Aleksey Ovchinin, Ivan Vagner, Donald Pettit:US
2024-178|Crew-9|Nick Hague, Aleksandr Gorbunov:RU=Mission specialist
2024-194|Shenzhou 19|Cai Xuzhe, Song Lingdong, Wang Haoze
2025-049|Crew-10|Anne McClain, Nichole Ayers, Takuya Onishi:JP, Kirill Peskov:RU
2025-066|Fram2|Chun Wang:MT, Jannicke Mikkelsen:NO=Vehicle commander, Rabea Rogge:DE=Pilot, Eric Philips:AU=Medical officer
2025-072|Soyuz MS-27|Sergey Ryzhikov, Alexey Zubritsky, Jonny Kim:US
2025-082|Shenzhou 20|Chen Dong, Chen Zhongrui, Wang Jie
2025-136|Axiom 4|Peggy Whitson, Shubhanshu Shukla:IN, Sławosz Uznański-Wiśniewski:PL, Tibor Kapu:HU
2025-166|Crew-11|Zena Cardman, Michael Fincke, Kimiya Yui:JP, Oleg Platonov:RU
2025-246|Shenzhou 21|Zhang Lu, Wu Fei, Zhang Hongzhang^
2025-275|Soyuz MS-28|Sergey Kud-Sverchkov, Sergei Mikayev, Christopher Williams:US
2026-031|Crew-12|Jessica Meir, Jack Hathaway, Sophie Adenot:FR, Andrey Fedyaev:RU
artemis-2|Artemis II|Reid Wiseman, Victor Glover, Christina Koch, Jeremy Hansen:CA
2026-113|Shenzhou 23|Zhu Yangzhu, Zhang Zhiyuan, Lai Ka-ying^
soyuz-ms-29|Soyuz MS-29|Pyotr Dubrov, Anna Kikina, Anil Menon:US
2026-226|Crew-13|Jessica Watkins, Luke Delaney, Joshua Kutryk:CA, Sergey Teteryatnikov:RU
ax-5|Axiom Mission 5|?, ?, ?, ?`;
export interface Person { name: string; job: string; /** two letters */ cc: string; /** written out when it is not the ship's own */ land: string }
export type Ship = 'vostok' | 'voskhod' | 'mercury' | 'gemini' | 'apollo' | 'soyuz' | 'shuttle' | 'shenzhou' | 'dragon' | 'starliner' | 'orion';
export interface Crew { flight: string; ship: Ship; people: Person[]; /** what became of them when it did not go to plan */ fate: string; /** They did not come home. */ lost: boolean }
const LAND: Record<string, string> = { AE: 'United Arab Emirates', AF: 'Afghanistan', AT: 'Austria', AU: 'Australia', BE: 'Belgium', BG: 'Bulgaria', BR: 'Brazil', BY: 'Belarus', CA: 'Canada', CH: 'Switzerland', CS: 'Czechoslovakia', CU: 'Cuba', DD: 'East Germany', DE: 'Germany', DK: 'Denmark', ES: 'Spain', FR: 'France', GB: 'United Kingdom', HU: 'Hungary', IL: 'Israel', IN: 'India', IT: 'Italy', JP: 'Japan', KR: 'South Korea', KZ: 'Kazakhstan', MN: 'Mongolia', MT: 'Malta', MX: 'Mexico', MY: 'Malaysia', NL: 'Netherlands', NO: 'Norway', PL: 'Poland', RO: 'Romania', RU: 'Russia', SA: 'Saudi Arabia', SE: 'Sweden', SK: 'Slovakia', SY: 'Syria', TR: 'Turkey', UA: 'Ukraine', US: 'United States', VN: 'Vietnam', ZA: 'South Africa' };
const JOBS: Record<Ship, string[]> = { vostok: ['Pilot'], voskhod: ['Commander', 'Pilot'], mercury: ['Pilot'], gemini: ['Command pilot', 'Pilot'], apollo: ['Commander', 'Command module pilot', 'Lunar module pilot'], soyuz: ['Commander', 'Flight engineer'], shuttle: ['Commander', 'Pilot', 'Mission specialist'], shenzhou: ['Commander', 'Astronaut'], dragon: ['Commander', 'Pilot', 'Mission specialist'], starliner: ['Commander', 'Pilot'], orion: ['Commander', 'Pilot', 'Mission specialist'] };
const FATE: Record<string, [string, boolean]> = { '1967-037': ['Komarov died when the parachute failed at landing.', true], '1971-053': ['The capsule lost its air on the way home. All three died.', true], '1986-F01': ['The crew was lost 73 seconds after liftoff.', true], '2003-003': ['Columbia broke up on the way home. All seven died.', true], '1975-F02': ['A stage did not let go. The capsule pulled free at 145 km, and both came home.', false], '1983-F02': ['The rocket caught fire on the pad. The escape tower pulled the capsule clear, and both came home.', false], '2018-F01': ['A booster struck the core. The capsule got away, and both came home.', false] };
const shipOf = (n: string): Ship => /^Vostok/.test(n) ? 'vostok' : /^Voskhod/.test(n) ? 'voskhod' : /^Mercury/.test(n) ? 'mercury' : /^Gemini/.test(n) ? 'gemini' : /^(Apollo|Skylab)/.test(n) ? 'apollo' : /^Soyuz/.test(n) ? 'soyuz' : /^STS/.test(n) ? 'shuttle' : /^Shenzhou/.test(n) ? 'shenzhou' : /^Starliner/.test(n) ? 'starliner' : /^Artemis/.test(n) ? 'orion' : 'dragon';
const HOME: Record<Ship, string> = { vostok: 'RU', voskhod: 'RU', mercury: 'US', gemini: 'US', apollo: 'US', soyuz: 'RU', shuttle: 'US', shenzhou: 'CN', dragon: 'US', starliner: 'US', orion: 'US' };
const MARK: Record<string, string> = { '+': 'Research cosmonaut', '^': 'Payload specialist', '*': 'Visitor' };
const book = new Map<string, Crew>();
for (const l of LIST.trim().split('\n')) { const [id, flight, who] = l.split('|'), ship = shipOf(flight), jobs = JOBS[ship]; book.set(id, { flight, ship, fate: FATE[id]?.[0] ?? '', lost: !!FATE[id]?.[1], people: who.split(', ').map((p, i) => { const m = /^([^:+^*=]*)(?::([A-Z]{2}))?([+^*])?(?:=(.+))?$/.exec(p)!, cc = m[2] ?? HOME[ship]; return { name: m[1] === '?' ? '' : m[1], job: m[4] ?? (m[3] ? MARK[m[3]] : jobs[Math.min(i, jobs.length - 1)]), cc, land: cc === HOME[ship] ? '' : LAND[cc] }; }) }); }
/** The crew of a launch, by its number in the log. Null when nobody was on board. */
export const crewOf = (id: string): Crew | null => book.get(id) ?? null;
export const CREWS: ReadonlyMap<string, Crew> = book;
/** A launch still to come that will carry people whose names we do not have. */
export function expectCrew(id: string, name: string) { if (book.has(id)) return; const ship: Ship | '' = /^Soyuz MS-/.test(name) ? 'soyuz' : /^Shenzhou \d/.test(name) ? 'shenzhou' : /^(Crew-\d|Axiom|Ax-\d|Vast-\d)/.test(name) ? 'dragon' : /^Starliner-[2-9]/.test(name) ? 'starliner' : /^Artemis (II|IV|V)/.test(name) ? 'orion' : ''; if (!ship) return; const n = ship === 'soyuz' || ship === 'shenzhou' ? 3 : 4, jobs = JOBS[ship]; book.set(id, { flight: name, ship, fate: '', lost: false, people: Array.from({ length: n }, (_, i) => ({ name: '', job: jobs[Math.min(i, jobs.length - 1)], cc: HOME[ship], land: '' })) }); }
